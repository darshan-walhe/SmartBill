package com.BCSTech.SmartBill.common.messaging;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.from:}")
    private String mailFrom;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public boolean isConfigured() {
        return mailSenderProvider.getIfAvailable() != null && StringUtils.hasText(mailUsername);
    }

    public boolean sendTeamInviteEmail(String toEmail, String inviteeName, String mobile,
                                       String companyName, String role,
                                       String temporaryPassword, String invitedByName) {
        String loginUrl = (frontendUrl != null ? frontendUrl.replaceAll("/+$", "") : "http://localhost:5173") + "/login";
        String subject = "Welcome to " + companyName + " on SmartBill — Your Login Credentials";

        String plainText = String.format(
                "Hello %s,\n\n"
                        + "%s has added you to %s on SmartBill.\n\n"
                        + "Your Account Details:\n"
                        + "- Company: %s\n"
                        + "- Role: %s\n"
                        + "- Login Email: %s\n"
                        + "- Mobile: %s\n"
                        + "- Temporary Password: %s\n\n"
                        + "Sign in here: %s\n\n"
                        + "For your security, you will be asked to set a new password when you first sign in.\n\n"
                        + "— SmartBill Team",
                inviteeName, invitedByName, companyName, companyName, role,
                toEmail, mobile, temporaryPassword, loginUrl
        );

        String html = buildInviteHtml(inviteeName, invitedByName, companyName, role,
                toEmail, mobile, temporaryPassword, loginUrl);

        return sendHtml(toEmail, subject, plainText, html);
    }

    public boolean sendPasswordResetEmail(String toEmail, String code, int expiryMinutes) {
        String subject = "SmartBill Password Reset Code";
        String body = String.format(
                "Hello,\n\n"
                        + "Use this 6-digit code to reset your SmartBill password: %s\n\n"
                        + "This code expires in %d minutes. If you did not request a reset, you can ignore this email.\n\n"
                        + "— SmartBill Team",
                code, expiryMinutes
        );
        return sendPlainText(toEmail, subject, body);
    }

    private String buildInviteHtml(String inviteeName, String invitedByName, String companyName,
                                   String role, String toEmail, String mobile,
                                   String temporaryPassword, String loginUrl) {
        String eName = HtmlUtils.htmlEscape(inviteeName);
        String eInviter = HtmlUtils.htmlEscape(invitedByName);
        String eCompany = HtmlUtils.htmlEscape(companyName);
        String eRole = HtmlUtils.htmlEscape(role);
        String eEmail = HtmlUtils.htmlEscape(toEmail);
        String eMobile = HtmlUtils.htmlEscape(mobile != null ? mobile : "—");
        String ePass = HtmlUtils.htmlEscape(temporaryPassword);
        String eUrl = HtmlUtils.htmlEscape(loginUrl);

        return """
                <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px;color:#1b1b24;">
                  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #c7c4d8;border-radius:12px;overflow:hidden;">
                    <div style="background:#3525cd;color:#ffffff;padding:20px 24px;">
                      <h2 style="margin:0;font-size:20px;">Welcome to %s</h2>
                      <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">SmartBill GST Billing &amp; Accounting</p>
                    </div>
                    <div style="padding:24px;">
                      <p style="margin:0 0 14px;font-size:14px;">Hello <strong>%s</strong>,</p>
                      <p style="margin:0 0 18px;font-size:14px;line-height:1.5;">
                        <strong>%s</strong> has added you as a team member on <strong>%s</strong>. Here are your account details and temporary sign-in credentials:
                      </p>
                      <table style="width:100%%;border-collapse:collapse;background:#f5f2ff;border-radius:8px;margin-bottom:20px;">
                        <tr><td style="padding:10px 14px;font-size:12px;color:#464555;">Company</td><td style="padding:10px 14px;font-size:14px;font-weight:600;">%s</td></tr>
                        <tr><td style="padding:10px 14px;font-size:12px;color:#464555;">Role</td><td style="padding:10px 14px;font-size:14px;font-weight:600;">%s</td></tr>
                        <tr><td style="padding:10px 14px;font-size:12px;color:#464555;">Login Email</td><td style="padding:10px 14px;font-size:14px;font-weight:600;">%s</td></tr>
                        <tr><td style="padding:10px 14px;font-size:12px;color:#464555;">Mobile</td><td style="padding:10px 14px;font-size:14px;font-weight:600;">%s</td></tr>
                        <tr><td style="padding:10px 14px;font-size:12px;color:#464555;">Temporary Password</td><td style="padding:10px 14px;font-size:14px;font-family:monospace;font-weight:700;color:#3525cd;">%s</td></tr>
                      </table>
                      <a href="%s" style="display:inline-block;background:#3525cd;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:8px;">
                        Sign In to SmartBill
                      </a>
                      <p style="margin:18px 0 0;font-size:12px;color:#464555;">
                        For your security, you will be prompted to set a new password on your first sign-in.
                      </p>
                    </div>
                  </div>
                </div>
                """.formatted(eCompany, eName, eInviter, eCompany, eCompany, eRole, eEmail, eMobile, ePass, eUrl);
    }

    private boolean sendPlainText(String to, String subject, String body) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || !StringUtils.hasText(mailUsername)) {
            log.debug("Email delivery skipped (MAIL_USERNAME/JavaMailSender not configured) for {}", to);
            return false;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(StringUtils.hasText(mailFrom) ? mailFrom : mailUsername);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            sender.send(message);
            log.info("Email sent to {} ({})", to, subject);
            return true;
        } catch (Exception e) {
            log.warn("Failed to send email to {}: {}", to, e.getMessage());
            return false;
        }
    }

    private boolean sendHtml(String to, String subject, String plainText, String html) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || !StringUtils.hasText(mailUsername)) {
            log.debug("Email delivery skipped (MAIL_USERNAME/JavaMailSender not configured) for {}", to);
            return false;
        }
        try {
            MimeMessage mimeMessage = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            helper.setFrom(StringUtils.hasText(mailFrom) ? mailFrom : mailUsername);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plainText, html);
            sender.send(mimeMessage);
            log.info("HTML email sent to {} ({})", to, subject);
            return true;
        } catch (Exception e) {
            log.warn("Failed to send HTML email to {}: {}", to, e.getMessage());
            return false;
        }
    }
}
