package com.edutrack.storage;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.Set;

/** Yuklangan faylni tekshirib saqlaydi va tranzaksiya natijasiga qarab ortiqcha fayllarni tozalaydi. */
@Service
@RequiredArgsConstructor
public class FileUploadService {

    /** Asl nomning bazada saqlanadigan eng katta uzunligi */
    private static final int MAX_NAME_LENGTH = 200;

    /** Fayl saqlash qatlami (Port) */
    private final FileStorage fileStorage;

    /** Faylni hajmi va turi bo'yicha tekshirib, saqlaydi */
    public StoredFile save(MultipartFile file, String directory, Set<String> allowedExtensions, long maxBytes) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Fayl bo'sh");
        }
        if (file.getSize() > maxBytes) {
            throw new AppException(ErrorCode.FILE_TOO_LARGE,
                    "Fayl hajmi " + (maxBytes / (1024 * 1024)) + " MB dan oshmasligi kerak");
        }
        String originalName = sanitizeName(file.getOriginalFilename());
        String extension = extensionOf(originalName);
        if (!allowedExtensions.contains(extension)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Ruxsat etilmagan fayl turi. Ruxsat etilganlar: " + String.join(", ", allowedExtensions));
        }
        try (InputStream in = file.getInputStream()) {
            String key = fileStorage.store(directory, extension, in);
            return new StoredFile(key, originalName, file.getSize());
        } catch (IOException e) {
            throw new AppException(ErrorCode.INTERNAL_ERROR, "Faylni o'qib bo'lmadi");
        }
    }

    /** Tranzaksiya muvaffaqiyatli tugagandan KEYIN faylni o'chiradi (masalan, almashtirilgan eski fayl) */
    public void deleteAfterCommit(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            fileStorage.delete(key);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                fileStorage.delete(key);
            }
        });
    }

    /** Tranzaksiya bekor bo'lsa faylni o'chiradi (bazaga yozilmagan yetim fayl qolmasligi uchun) */
    public void deleteOnRollback(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    fileStorage.delete(key);
                }
            }
        });
    }

    /** Asl nomdan yo'l qismlarini va boshqaruv belgilarini olib tashlaydi, uzunligini cheklaydi */
    private String sanitizeName(String rawName) {
        String name = StringUtils.getFilename(StringUtils.cleanPath(rawName == null ? "" : rawName));
        if (name == null || name.isBlank()) {
            return "fayl";
        }
        name = name.replaceAll("\\p{Cntrl}", "");
        return name.length() > MAX_NAME_LENGTH ? name.substring(name.length() - MAX_NAME_LENGTH) : name;
    }

    /** Fayl nomidan kengaytmani (kichik harflarda, nuqtasiz) ajratadi; yo'q bo'lsa bo'sh matn */
    private String extensionOf(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot < 0 ? "" : fileName.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}