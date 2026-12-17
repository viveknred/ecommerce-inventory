package com.example.ecommerce.dto;

import com.example.ecommerce.entity.Role;

public class LoginResponse {

    private String token;
    private String email;
    private Role role;
    private Long userId;

    public LoginResponse() {
    }

    public LoginResponse(String token, String email, Role role, Long userId) {
        this.token = token;
        this.email = email;
        this.role = role;
        this.userId = userId;
    }

    public String getToken() {
        return token;
    }

    public String getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }

    /** Needed by clients to place an order. */
    public Long getUserId() {
        return userId;
    }
}
