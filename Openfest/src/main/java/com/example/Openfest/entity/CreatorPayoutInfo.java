package com.example.Openfest.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "creator_payout_info")
public class CreatorPayoutInfo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User creator;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false)
    private String interacEmail;

    private String phoneNumber;

    protected CreatorPayoutInfo() {
    }

    public CreatorPayoutInfo(
            User creator,
            String fullName,
            String interacEmail,
            String phoneNumber) {

        this.creator = creator;
        this.fullName = fullName;
        this.interacEmail = interacEmail;
        this.phoneNumber = phoneNumber;
    }

    public Long getId() {
        return id;
    }

    public User getCreator() {
        return creator;
    }

    public String getFullName() {
        return fullName;
    }

    public String getInteracEmail() {
        return interacEmail;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void updateInformation(
            String fullName,
            String interacEmail,
            String phoneNumber) {

        this.fullName = fullName;
        this.interacEmail = interacEmail;
        this.phoneNumber = phoneNumber;
    }
}