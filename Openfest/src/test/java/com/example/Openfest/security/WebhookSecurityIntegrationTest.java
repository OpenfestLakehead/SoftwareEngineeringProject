package com.example.Openfest.security;

import com.example.Openfest.config.SecurityConfig;
import com.example.Openfest.controller.CheckoutController;
import com.example.Openfest.controller.StripeWebhookController;
import com.example.Openfest.dto.CheckoutSessionResponse;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.repository.UserRepository;
import com.example.Openfest.service.CheckoutService;
import com.example.Openfest.service.CustomUserDetailsService;
import com.example.Openfest.service.StripeWebhookService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {StripeWebhookController.class, CheckoutController.class})
@Import({SecurityConfig.class, CustomUserDetailsService.class})
class WebhookSecurityIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private StripeWebhookService stripeWebhookService;

    @MockitoBean
    private CheckoutService checkoutService;

    @Test
    void stripeWebhook_PermitsUnauthenticatedWithoutCsrf() throws Exception {
        String rawPayload = "{\"id\":\"evt_1\",\"type\":\"checkout.session.completed\"}";

        mvc.perform(
                        post("/api/webhooks/stripe")
                                .header("Stripe-Signature", "t=123,v1=abc")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(rawPayload)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.received").value(true));

        verify(stripeWebhookService).handleWebhook(rawPayload, "t=123,v1=abc");
    }

    @Test
    void stripeWebhook_InvalidSignatureReturns400Not401Or403() throws Exception {
        doThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Stripe signature"))
                .when(stripeWebhookService)
                .handleWebhook(any(), any());

        mvc.perform(
                        post("/api/webhooks/stripe")
                                .header("Stripe-Signature", "t=123,v1=bad")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"id\":\"evt_bad\"}")
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void checkoutSessions_RequiresCsrfAndAuthentication() throws Exception {
        // Missing CSRF -> 403 Forbidden
        mvc.perform(
                        post("/api/checkout/sessions")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"eventId\":1,\"quantity\":1}")
                )
                .andExpect(status().isForbidden());

        // Valid CSRF but unauthenticated -> 401 Unauthorized
        mvc.perform(
                        post("/api/checkout/sessions")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"eventId\":1,\"quantity\":1}")
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "buyer@openfest.com")
    void checkoutSessions_AuthenticatedWithCsrf_Succeeds() throws Exception {
        CheckoutSessionResponse mockResponse = new CheckoutSessionResponse(
                10L, 1L, 2, 2500L, 5000L, 175L, "cad",
                OrderStatus.PENDING, false, "https://checkout.stripe.com/pay/cs_123",
                "cs_123", Instant.now().plusSeconds(1800), List.of()
        );
        when(checkoutService.createCheckoutSession(any(), eq("buyer@openfest.com")))
                .thenReturn(mockResponse);

        mvc.perform(
                        post("/api/checkout/sessions")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"eventId\":1,\"quantity\":2}")
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderId").value(10))
                .andExpect(jsonPath("$.checkoutUrl").value("https://checkout.stripe.com/pay/cs_123"));
    }
}
