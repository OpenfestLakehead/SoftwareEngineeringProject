package com.example.Openfest.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class PaymentEmailService {

    private final ObjectProvider<JavaMailSender> mailSender;

    @Value("${app.mail.from:no-reply@openfest.example}")
    private String fromEmail;

    public PaymentEmailService(
            ObjectProvider<JavaMailSender> mailSender) {
        this.mailSender = mailSender;
    }

    public void sendPaymentConfirmation(
            String attendeeEmail,
            String eventTitle,
            String amount,
            String ticketReference) {

        JavaMailSender sender = mailSender.getIfAvailable();

        if (sender == null) {
            throw new IllegalStateException(
                    "Email service is not configured");
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(attendeeEmail);
        message.setSubject("OpenFest - Payment Confirmation");

        message.setText(
                "Hello,\n\n"
                + "Your payment was successful!\n\n"
                + "Event: " + eventTitle + "\n"
                + "Amount Paid: $" + amount + " CAD\n"
                + "Ticket Reference: " + ticketReference + "\n\n"
                + "You can view your entry pass in My Tickets.\n\n"
                + "Thank you for using OpenFest!\n"
                + "OpenFest Team"
        );

        sender.send(message);
    }
}