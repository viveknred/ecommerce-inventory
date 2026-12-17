package com.example.ecommerce.service;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.ecommerce.dto.LoginRequest;
import com.example.ecommerce.dto.LoginResponse;
import com.example.ecommerce.dto.RegisterRequest;
import com.example.ecommerce.entity.Role;
import com.example.ecommerce.entity.User;
import com.example.ecommerce.entity.Vendor;
import com.example.ecommerce.repository.UserRepository;
import com.example.ecommerce.repository.VendorRepository;
import com.example.ecommerce.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            VendorRepository vendorRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.vendorRepository = vendorRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.findByEmail(email).isPresent()) {
            throw new IllegalArgumentException("Email already exists");
        }

        Role requestedRole = request.getRole() == null ? Role.CUSTOMER : request.getRole();
        if (requestedRole != Role.CUSTOMER && requestedRole != Role.VENDOR) {
            throw new IllegalArgumentException("Only CUSTOMER and VENDOR accounts can register publicly");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(requestedRole);

        if (requestedRole == Role.VENDOR) {
            String businessName = request.getBusinessName() == null
                    ? ""
                    : request.getBusinessName().trim();

            if (businessName.isBlank()) {
                throw new IllegalArgumentException("Business name is required for Vendor registration");
            }

            if (vendorRepository.existsByBusinessName(businessName)) {
                throw new IllegalArgumentException("A vendor with business name '" + businessName + "' already exists");
            }

            Vendor vendor = new Vendor();
            vendor.setBusinessName(businessName);
            vendor.setSupportEmail(email);
            vendor.setRatingAverage(0.0);
            vendor.setIsVerified(false);

            Vendor savedVendor = vendorRepository.save(vendor);
            user.setVendor(savedVendor);
        }

        User savedUser = userRepository.save(user);
        String token = jwtService.generateToken(savedUser);

        return new LoginResponse(token, savedUser.getEmail(), savedUser.getRole(), savedUser.getId());
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, user.getEmail(), user.getRole(), user.getId());
    }
}
