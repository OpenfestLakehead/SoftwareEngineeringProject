package com.example.Openfest.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class EventGuardRequest {

    @NotBlank(message = "Guard email is required")
    @Email(message = "Please provide a valid email address")
    private String email;

    public EventGuardRequest() {
    }

    public EventGuardRequest(String email) {
        this.email = email;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}
