package com.BCSTech.SmartBill.company.controller;

import com.BCSTech.SmartBill.auth.dto.AuthDTOs.AuthResponse;
import com.BCSTech.SmartBill.common.dto.ApiResponse;
import com.BCSTech.SmartBill.common.security.CurrentUser;
import com.BCSTech.SmartBill.company.dto.CompanyDTOs.*;
import com.BCSTech.SmartBill.company.service.CompanyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/company")
@RequiredArgsConstructor
public class CompanyController {

    private final CompanyService companyService;

    // GET /api/company
    // Any authenticated user can fetch their company profile
    @GetMapping
    public ResponseEntity<ApiResponse<CompanyResponse>> getCompany(
            @CurrentUser CurrentUser.AuthUser authUser) {

        CompanyResponse response = companyService.getByCompanyId(authUser.getCompanyId());
        return ResponseEntity.ok(ApiResponse.success("Company fetched successfully", response));
    }

    // POST /api/company/onboard
    // Self-serve company creation for OTP / Google users who signed up without a company
    @PostMapping("/onboard")
    public ResponseEntity<ApiResponse<AuthResponse>> onboardCompany(
            @Valid @RequestBody CreateRequest request,
            @CurrentUser CurrentUser.AuthUser authUser) {

        AuthResponse response = companyService.onboardCompany(authUser.getUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Company workspace created successfully", response));
    }

    // PUT /api/company
    // Only ADMIN can update their own company's profile. SUPER_ADMIN is
    // deliberately excluded here: a real SUPER_ADMIN has no companyId (they
    // aren't scoped to any single tenant), so authUser.getCompanyId() is
    // always null for them and this endpoint would just 404. Platform-level
    // company management (deactivate/reactivate/subscription plan) lives at
    // PATCH /api/admin/companies/{id}/... in AdminController instead.
    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CompanyResponse>> updateCompany(
            @Valid @RequestBody UpdateRequest request,
            @CurrentUser CurrentUser.AuthUser authUser) {

        CompanyResponse response = companyService.update(authUser.getCompanyId(), request);
        return ResponseEntity.ok(ApiResponse.success("Company updated successfully", response));
    }
}