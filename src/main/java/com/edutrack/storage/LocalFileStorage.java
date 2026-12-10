package com.edutrack.storage;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

/** Fayllarni server diskida saqlaydi (app.storage.location papkasi ichida). */
@Slf4j
@Component
public class LocalFileStorage implements FileStorage {

    /** Barcha fayllar saqlanadigan asosiy papka (mutlaq va normallashtirilgan yo'l) */
    private final Path root;

    /** Asosiy papka yo'lini sozlamadan oladi */
    public LocalFileStorage(@Value("${app.storage.location}") String location) {
        this.root = Path.of(location).toAbsolutePath().normalize();
    }

    /** Faylni UUID nomi bilan saqlaydi va kalitni qaytaradi */
    @Override
    public String store(String directory, String extension, InputStream content) {
        String key = directory + "/" + UUID.randomUUID() + (extension.isEmpty() ? "" : "." + extension);
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.copy(content, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            log.error("Faylni saqlab bo'lmadi: {}", key, e);
            throw new AppException(ErrorCode.INTERNAL_ERROR, "Faylni saqlab bo'lmadi");
        }
        return key;
    }

    /** Kalit bo'yicha faylni qaytaradi */
    @Override
    public Resource load(String key) {
        Path path = resolve(key);
        if (!Files.exists(path)) {
            throw new ResourceNotFoundException("Fayl", key);
        }
        return new FileSystemResource(path);
    }

    /** Faylni o'chiradi; xato bo'lsa faqat logga yozadi (asosiy amalni buzmaydi) */
    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            log.warn("Faylni o'chirib bo'lmadi: {}", key, e);
        }
    }

    /** Kalitni mutlaq yo'lga aylantiradi va asosiy papkadan tashqariga chiqib ketmasligini tekshiradi */
    private Path resolve(String key) {
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root)) {
            throw new AppException(ErrorCode.INTERNAL_ERROR, "Fayl yo'li noto'g'ri");
        }
        return path;
    }
}