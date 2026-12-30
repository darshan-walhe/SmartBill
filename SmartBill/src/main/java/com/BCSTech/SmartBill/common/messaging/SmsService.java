package com.BCSTech.SmartBill.common.messaging;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

@Slf4j
@Service
public class SmsService {

    @Value("${app.sms.provider:log}")
    private String provider;

    @Value("${app.sms.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${app.sms.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${app.sms.twilio.from-number:}")
    private String twilioFromNumber;

    @Value("${app.sms.msg91.auth-key:}")
    private String msg91AuthKey;

    @Value("${app.sms.msg91.template-id:}")
    private String msg91TemplateId;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public boolean sendOtp(String mobile, String otp, int expiryMinutes) {
        String normalizedProvider = provider == null ? "log" : provider.trim().toLowerCase();
        return switch (normalizedProvider) {
            case "twilio" -> sendViaTwilio(mobile, otp, expiryMinutes);
            case "msg91" -> sendViaMsg91(mobile, otp);
            default -> {
                log.debug("SMS provider is '{}'; skipping external SMS dispatch for {}", normalizedProvider, mobile);
                yield false;
            }
        };
    }

    private boolean sendViaTwilio(String mobile, String otp, int expiryMinutes) {
        if (!StringUtils.hasText(twilioAccountSid)
                || !StringUtils.hasText(twilioAuthToken)
                || !StringUtils.hasText(twilioFromNumber)) {
            log.warn("Twilio SMS provider selected, but TWILIO_ACCOUNT_SID/AUTH_TOKEN/FROM_NUMBER are not configured.");
            return false;
        }
        try {
            String to = mobile.startsWith("+") ? mobile : "+91" + mobile;
            String bodyText = "Your SmartBill verification code is " + otp
                    + ". Valid for " + expiryMinutes + " minutes.";
            String form = "To=" + urlEncode(to)
                    + "&From=" + urlEncode(twilioFromNumber)
                    + "&Body=" + urlEncode(bodyText);

            String basicAuth = Base64.getEncoder().encodeToString(
                    (twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.twilio.com/2010-04-01/Accounts/"
                            + twilioAccountSid + "/Messages.json"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("OTP SMS sent via Twilio to {}", mobile);
                return true;
            }
            log.warn("Twilio SMS failed (status={}): {}", response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("Twilio SMS error for {}: {}", mobile, e.getMessage());
            return false;
        }
    }

    private boolean sendViaMsg91(String mobile, String otp) {
        if (!StringUtils.hasText(msg91AuthKey) || !StringUtils.hasText(msg91TemplateId)) {
            log.warn("MSG91 SMS provider selected, but MSG91_AUTH_KEY/TEMPLATE_ID are not configured.");
            return false;
        }
        try {
            String to = mobile.startsWith("91") ? mobile : "91" + mobile;
            String payload = String.format(
                    "{\"template_id\":\"%s\",\"mobile\":\"%s\",\"otp\":\"%s\"}",
                    msg91TemplateId, to, otp);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://control.msg91.com/api/v5/otp"))
                    .timeout(Duration.ofSeconds(15))
                    .header("authkey", msg91AuthKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("OTP SMS sent via MSG91 to {}", mobile);
                return true;
            }
            log.warn("MSG91 SMS failed (status={}): {}", response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("MSG91 SMS error for {}: {}", mobile, e.getMessage());
            return false;
        }
    }

    private static String urlEncode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
