package com.example.Openfest.repository;

import com.example.Openfest.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByStripeAccountId(String stripeAccountId);

    boolean existsByEmail(String email);
}