package com.example.Openfest.service;

import com.example.Openfest.entity.CreatorPayoutInfo;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.CreatorPayoutInfoRepository;
import com.example.Openfest.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CreatorPayoutService {

    private final CreatorPayoutInfoRepository payoutRepository;
    private final UserRepository userRepository;

    public CreatorPayoutService(
            CreatorPayoutInfoRepository payoutRepository,
            UserRepository userRepository) {

        this.payoutRepository = payoutRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CreatorPayoutInfo saveInformation(
            String email,
            String fullName,
            String interacEmail,
            String phoneNumber) {

        User creator = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (fullName == null || fullName.isBlank()
                || fullName.length() > 255) {
            throw new IllegalArgumentException(
                    "A valid full name is required");
        }

        if (interacEmail == null
                || interacEmail.length() > 255
                || !interacEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException(
                    "A valid Interac email is required");
        }

        if (phoneNumber != null && phoneNumber.length() > 30) {
            throw new IllegalArgumentException(
                    "Invalid phone number");
        }

        CreatorPayoutInfo information = payoutRepository
                .findByCreatorId(creator.getId())
                .orElseGet(() -> new CreatorPayoutInfo(
                        creator, fullName, interacEmail, phoneNumber));

        information.updateInformation(
                fullName.trim(),
                interacEmail.trim(),
                phoneNumber == null ? null : phoneNumber.trim());

        return payoutRepository.save(information);
    }

    @Transactional(readOnly = true)
    public boolean hasPayoutInformation(Long creatorId) {
        return payoutRepository.existsByCreatorId(creatorId);
    }

    @Transactional(readOnly = true)
    public CreatorPayoutInfo getInformation(String email) {

        User creator = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return payoutRepository.findByCreatorId(creator.getId())
                .orElse(null);
    }
}