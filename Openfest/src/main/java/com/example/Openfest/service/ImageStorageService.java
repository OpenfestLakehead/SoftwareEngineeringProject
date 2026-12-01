package com.example.Openfest.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class ImageStorageService {

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    public static final int MAX_DIMENSION = 4096;
    private static final String EVENT_UPLOAD_PREFIX = "/api/uploads/events/";
    private static final Pattern SAFE_FILENAME_PATTERN =
            Pattern.compile("^[0-9a-fA-F-]{36}\\.(jpg|png|webp)$");
    private static final Pattern SAFE_IMAGE_URL_PATTERN =
            Pattern.compile("^/api/uploads/events/[0-9a-fA-F-]{36}\\.(jpg|png|webp)$");

    private final Path eventsDir;

    public ImageStorageService(@Value("${app.uploads.dir:uploads}") String uploadsDir) {
        this.eventsDir = Paths.get(uploadsDir)
                .toAbsolutePath()
                .normalize()
                .resolve("events")
                .normalize();
    }

    public static boolean isValidImageUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return true;
        }
        return SAFE_IMAGE_URL_PATTERN.matcher(imageUrl.trim()).matches();
    }

    public String storeEventImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image size must not exceed 5 MB");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to read uploaded file");
        }

        if (bytes.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is empty");
        }
        if (bytes.length > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image size must not exceed 5 MB");
        }

        DetectedImage detected = detectAndValidateFormat(bytes);

        String filename = UUID.randomUUID() + "." + detected.extension();
        try {
            Files.createDirectories(eventsDir);
            Path target = eventsDir.resolve(filename).normalize();
            if (!target.startsWith(eventsDir)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid storage path");
            }
            Files.write(target, bytes);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save image");
        }

        return EVENT_UPLOAD_PREFIX + filename;
    }

    public LoadedImage loadEventImage(String filename) {
        if (filename == null || !SAFE_FILENAME_PATTERN.matcher(filename).matches()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }

        Path target = eventsDir.resolve(filename).normalize();
        if (!target.startsWith(eventsDir) || !Files.isRegularFile(target)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }

        try {
            Resource resource = new UrlResource(target.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
            }
            return new LoadedImage(resource, resolveMediaType(filename));
        } catch (MalformedURLException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }
    }

    public void deleteEventImageByUrl(String imageUrl) {
        if (imageUrl == null || !SAFE_IMAGE_URL_PATTERN.matcher(imageUrl.trim()).matches()) {
            return;
        }
        String trimmed = imageUrl.trim();
        String filename = trimmed.substring(trimmed.lastIndexOf('/') + 1);
        if (!SAFE_FILENAME_PATTERN.matcher(filename).matches()) {
            return;
        }
        Path target = eventsDir.resolve(filename).normalize();
        if (!target.startsWith(eventsDir)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // Cleanup best-effort
        }
    }

    private DetectedImage detectAndValidateFormat(byte[] bytes) {
        if (isJpeg(bytes)) {
            validateImageDimensions(bytes);
            return new DetectedImage("jpg", MediaType.IMAGE_JPEG);
        }
        if (isPng(bytes)) {
            validateImageDimensions(bytes);
            return new DetectedImage("png", MediaType.IMAGE_PNG);
        }
        if (isWebp(bytes)) {
            return new DetectedImage("webp", MediaType.parseMediaType("image/webp"));
        }
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only JPEG, PNG, and WebP images are supported"
        );
    }

    private void validateImageDimensions(byte[] bytes) {
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(bytes));
            if (image == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Corrupted or invalid image file");
            }
            if (image.getWidth() <= 0 || image.getHeight() <= 0
                    || image.getWidth() > MAX_DIMENSION || image.getHeight() > MAX_DIMENSION) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Image dimensions must be between 1x1 and 4096x4096 pixels"
                );
            }
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to decode image file");
        }
    }

    private static boolean isJpeg(byte[] bytes) {
        return bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
    }

    private static boolean isPng(byte[] bytes) {
        if (bytes.length < 8) {
            return false;
        }
        int[] sig = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        for (int i = 0; i < sig.length; i++) {
            if ((bytes[i] & 0xFF) != sig[i]) {
                return false;
            }
        }
        return true;
    }

    private static boolean isWebp(byte[] bytes) {
        return bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
    }

    private static MediaType resolveMediaType(String filename) {
        if (filename.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (filename.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    private record DetectedImage(String extension, MediaType mediaType) {
    }

    public record LoadedImage(Resource resource, MediaType mediaType) {
    }
}
