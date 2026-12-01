package com.example.Openfest.controller;

import com.example.Openfest.service.ImageStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
public class ImageUploadController {

    private final ImageStorageService imageStorageService;

    public ImageUploadController(ImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }

    @PostMapping("/api/events/upload-image")
    public ResponseEntity<Map<String, String>> uploadEventImage(
            @RequestParam("file") MultipartFile file) {
        String imageUrl = imageStorageService.storeEventImage(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("imageUrl", imageUrl));
    }

    @GetMapping("/api/uploads/events/{filename}")
    public ResponseEntity<Resource> getEventImage(@PathVariable String filename) {
        ImageStorageService.LoadedImage loaded = imageStorageService.loadEventImage(filename);
        return ResponseEntity.ok()
                .contentType(loaded.mediaType())
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .body(loaded.resource());
    }
}
