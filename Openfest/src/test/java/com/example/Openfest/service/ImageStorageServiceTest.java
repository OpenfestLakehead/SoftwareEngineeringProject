package com.example.Openfest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class ImageStorageServiceTest {

    @TempDir
    Path tempDir;

    private ImageStorageService imageStorageService;

    @BeforeEach
    void setUp() {
        imageStorageService = new ImageStorageService(tempDir.toString());
    }

    private byte[] createImageBytes(String formatName, int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, formatName, baos));
        return baos.toByteArray();
    }

    @Test
    void storeAndLoadAndDeleteValidPng_Success() throws IOException {
        byte[] pngBytes = createImageBytes("png", 120, 80);
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "../../evil-name.png",
                "image/png",
                pngBytes
        );

        String imageUrl = imageStorageService.storeEventImage(file);

        assertTrue(imageUrl.matches("^/api/uploads/events/[0-9a-fA-F-]+\\.png$"));
        assertTrue(ImageStorageService.isValidImageUrl(imageUrl));

        String filename = imageUrl.substring(imageUrl.lastIndexOf('/') + 1);
        ImageStorageService.LoadedImage loaded = imageStorageService.loadEventImage(filename);
        assertEquals("image/png", loaded.mediaType().toString());
        assertTrue(loaded.resource().exists());

        imageStorageService.deleteEventImageByUrl(imageUrl);
        assertFalse(Files.exists(tempDir.resolve("events").resolve(filename)));
    }

    @Test
    void storeValidJpeg_Success() throws IOException {
        byte[] jpgBytes = createImageBytes("jpg", 100, 100);
        MockMultipartFile file = new MockMultipartFile("file", "cover.jpg", "image/jpeg", jpgBytes);

        String imageUrl = imageStorageService.storeEventImage(file);
        assertTrue(imageUrl.endsWith(".jpg"));
    }

    @Test
    void storeValidWebpHeader_Success() {
        byte[] webpBytes = new byte[]{
                'R', 'I', 'F', 'F', 0x24, 0x00, 0x00, 0x00,
                'W', 'E', 'B', 'P', 'V', 'P', '8', ' '
        };
        MockMultipartFile file = new MockMultipartFile("file", "banner.webp", "image/webp", webpBytes);

        String imageUrl = imageStorageService.storeEventImage(file);
        assertTrue(imageUrl.endsWith(".webp"));
    }

    @Test
    void storeSvgOrDisguisedHtml_Rejected() {
        byte[] svgPayload = "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
                .getBytes(StandardCharsets.UTF_8);
        MockMultipartFile svgFile = new MockMultipartFile("file", "fake.png", "image/png", svgPayload);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> imageStorageService.storeEventImage(svgFile)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void storeOversizedFile_Rejected() {
        byte[] oversized = new byte[(int) ImageStorageService.MAX_FILE_SIZE_BYTES + 1];
        oversized[0] = (byte) 0x89;
        oversized[1] = 0x50;
        oversized[2] = 0x4E;
        oversized[3] = 0x47;
        MockMultipartFile file = new MockMultipartFile("file", "big.png", "image/png", oversized);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> imageStorageService.storeEventImage(file)
        );
        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, ex.getStatusCode());
    }

    @Test
    void loadPathTraversalFilename_Rejected() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> imageStorageService.loadEventImage("../application.properties")
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void isValidImageUrl_RejectsExternalAndJavascriptUrls() {
        assertTrue(ImageStorageService.isValidImageUrl(null));
        assertTrue(ImageStorageService.isValidImageUrl(""));
        assertTrue(ImageStorageService.isValidImageUrl("/api/uploads/events/123e4567-e89b-12d3-a456-426614174000.webp"));
        assertFalse(ImageStorageService.isValidImageUrl("javascript:alert(1)"));
        assertFalse(ImageStorageService.isValidImageUrl("https://evil.example.com/payload.svg"));
        assertFalse(ImageStorageService.isValidImageUrl("/api/uploads/events/../secret.png"));
    }
}
