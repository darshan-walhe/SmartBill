package com.BCSTech.SmartBill.company.service;

import com.BCSTech.SmartBill.auth.dto.AuthDTOs.AuthResponse;
import com.BCSTech.SmartBill.auth.service.RefreshTokenService;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.common.security.JwtUtil;
import com.BCSTech.SmartBill.company.dto.CompanyDTOs.*;
import com.BCSTech.SmartBill.company.model.Company;
import com.BCSTech.SmartBill.company.model.SubscriptionPlan;
import com.BCSTech.SmartBill.company.repository.CompanyRepository;
import com.BCSTech.SmartBill.user.model.Role;
import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final RefreshTokenService refreshTokenService;

    // ── Called from AuthService.register() ───────────────────────────────────
    // Creates company document and links it to the registering user
    public Company createForUser(String companyName, String userId) {

        Company company = Company.builder()
                .name(companyName)
                .defaultCurrency("INR")
                .invoicePrefix("INV-")
                .invoiceSequence(1)
                .purchaseSequence(1)
                .financialYearStartMonth(4)   // April — Indian financial year
                .subscriptionPlan(SubscriptionPlan.FREE)
                .createdByUserId(userId)
                .active(true)
                .build();

        company = companyRepository.save(company);

        // Link company back to user
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.notFound("User not found"));
        user.setCompanyId(company.getId());
        userRepository.save(user);

        log.info("Company created: {} for user: {}", company.getId(), userId);
        return company;
    }

    // ── POST /api/company/onboard — self-serve onboarding for OTP / Google users ──
    public AuthResponse onboardCompany(String userId, CreateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.notFound("User not found"));

        if (user.getRole() == Role.SUPER_ADMIN) {
            throw AppException.forbidden("Super Admin accounts cannot be linked to a tenant company.");
        }
        if (user.getCompanyId() != null && !user.getCompanyId().isBlank()) {
            throw AppException.conflict("Your account is already linked to a company.");
        }

        String normalizedGst = (request.getGstNumber() != null && !request.getGstNumber().isBlank())
                ? request.getGstNumber().trim().toUpperCase()
                : null;
        if (normalizedGst != null && companyRepository.existsByGstNumber(normalizedGst)) {
            throw AppException.conflict("A company with this GST number already exists.");
        }

        String normalizedPan = (request.getPanNumber() != null && !request.getPanNumber().isBlank())
                ? request.getPanNumber().trim().toUpperCase()
                : null;

        Company company = Company.builder()
                .name(request.getName().trim())
                .gstNumber(normalizedGst)
                .panNumber(normalizedPan)
                .address(request.getAddress())
                .city(request.getCity())
                .state(request.getState())
                .pincode(request.getPincode())
                .country(request.getCountry() != null && !request.getCountry().isBlank()
                        ? request.getCountry() : "India")
                .email(request.getEmail() != null && !request.getEmail().isBlank()
                        ? request.getEmail() : user.getEmail())
                .mobile(request.getMobile() != null && !request.getMobile().isBlank()
                        ? request.getMobile() : user.getMobile())
                .defaultCurrency(request.getDefaultCurrency() != null && !request.getDefaultCurrency().isBlank()
                        ? request.getDefaultCurrency() : "INR")
                .invoicePrefix(request.getInvoicePrefix() != null && !request.getInvoicePrefix().isBlank()
                        ? request.getInvoicePrefix() : "INV-")
                .invoiceSequence(1)
                .purchaseSequence(1)
                .financialYearStartMonth(4)
                .subscriptionPlan(SubscriptionPlan.FREE)
                .createdByUserId(userId)
                .active(true)
                .build();

        company = companyRepository.save(company);

        // Creator becomes the tenant ADMIN
        user.setCompanyId(company.getId());
        user.setRole(Role.ADMIN);
        user = userRepository.save(user);

        log.info("Onboarded company {} for user {} (role={})", company.getId(), userId, user.getRole());

        String token = jwtUtil.generateToken(user.getId(), company.getId(), user.getRole().name());
        String refreshToken = refreshTokenService.createRefreshToken(user.getId());
        return new AuthResponse(
                token,
                refreshToken,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getMobile(),
                user.getRole().name(),
                company.getId(),
                user.isMustChangePassword()
        );
    }

    // ── GET /api/company — fetch logged-in user's company ────────────────────
    public CompanyResponse getByCompanyId(String companyId) {
        if (companyId == null || companyId.isBlank()) {
            throw AppException.badRequest("No company is associated with this account.");
        }
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> AppException.notFound("Company not found"));
        return toResponse(company);
    }

    // ── PUT /api/company — update company profile ─────────────────────────────
    public CompanyResponse update(String companyId, UpdateRequest request) {
        if (companyId == null || companyId.isBlank()) {
            throw AppException.badRequest("No company is associated with this account.");
        }
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> AppException.notFound("Company not found"));

        String normalizedGst = (request.getGstNumber() != null && !request.getGstNumber().isBlank())
                ? request.getGstNumber().trim()
                : null;

        // Check GST uniqueness if changed
        if (normalizedGst != null
                && !normalizedGst.equals(company.getGstNumber())
                && companyRepository.existsByGstNumber(normalizedGst)) {
            throw AppException.conflict("A company with this GST number already exists.");
        }

        // Apply updates (only overwrite optional fields when provided; normalize blank GST to null)
        if (request.getName() != null) company.setName(request.getName());
        if (request.getGstNumber() != null) company.setGstNumber(normalizedGst);
        if (request.getPanNumber() != null) company.setPanNumber(request.getPanNumber().isBlank() ? null : request.getPanNumber());
        if (request.getAddress() != null) company.setAddress(request.getAddress());
        if (request.getCity() != null) company.setCity(request.getCity());
        if (request.getState() != null) company.setState(request.getState());
        if (request.getPincode() != null) company.setPincode(request.getPincode());
        if (request.getCountry() != null) company.setCountry(request.getCountry());
        if (request.getEmail() != null) company.setEmail(request.getEmail());
        if (request.getMobile() != null) company.setMobile(request.getMobile());
        if (request.getLogoUrl() != null) company.setLogoUrl(request.getLogoUrl());
        if (request.getSignatureUrl() != null) company.setSignatureUrl(request.getSignatureUrl());

        if (request.getDefaultCurrency() != null) {
            company.setDefaultCurrency(request.getDefaultCurrency());
        }
        if (request.getInvoicePrefix() != null) {
            company.setInvoicePrefix(request.getInvoicePrefix());
        }
        if (request.getFinancialYearStartMonth() != null) {
            company.setFinancialYearStartMonth(request.getFinancialYearStartMonth());
        }

        company = companyRepository.save(company);
        return toResponse(company);
    }

    // ── Map Company → CompanyResponse ─────────────────────────────────────────
    public CompanyResponse toResponse(Company company) {
        return CompanyResponse.builder()
                .id(company.getId())
                .name(company.getName())
                .gstNumber(company.getGstNumber())
                .panNumber(company.getPanNumber())
                .address(company.getAddress())
                .city(company.getCity())
                .state(company.getState())
                .pincode(company.getPincode())
                .country(company.getCountry())
                .email(company.getEmail())
                .mobile(company.getMobile())
                .logoUrl(company.getLogoUrl())
                .signatureUrl(company.getSignatureUrl())
                .defaultCurrency(company.getDefaultCurrency())
                .invoicePrefix(company.getInvoicePrefix())
                .invoiceSequence(company.getInvoiceSequence())
                .financialYearStartMonth(company.getFinancialYearStartMonth())
                .subscriptionPlan(company.getSubscriptionPlan())
                .build();
    }
}