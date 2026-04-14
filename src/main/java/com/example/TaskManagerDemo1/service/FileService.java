package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.entity.TaskFile;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.repository.TaskFileRepository;
import com.example.TaskManagerDemo1.repository.TaskRepository;
import com.example.TaskManagerDemo1.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileService {
    private final TaskFileRepository taskFileRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final String uploadDir = "uploads/";

    @Transactional
    public TaskFile uploadFile(int taskId, int uploaderId, MultipartFile file) throws IOException {
        String fileName = file.getOriginalFilename();
        String storageKey = UUID.randomUUID().toString() + "_" + fileName;
        
        Path path = Paths.get(uploadDir + storageKey);
        Files.createDirectories(path.getParent());
        Files.copy(file.getInputStream(), path);

        TaskFile taskFile = TaskFile.builder()
                .task(taskRepository.findById(taskId).orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND)))
                .uploader(userRepository.findById(uploaderId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND)))
                .fileName(fileName)
                .storageKey(storageKey)
                .fileSize(file.getSize())
                .uploadedAt(LocalDateTime.now())
                .build();

        return taskFileRepository.save(taskFile);
    }

    public TaskFile getFileById(int id) {
        return taskFileRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.FILE_NOT_FOUND));
    }

    public List<TaskFile> listFiles(int taskId) {
        return taskFileRepository.findByTask_IdOrderByUploadedAtDesc(taskId);
    }

    @Transactional
    public void deleteFile(int fileId) {
        TaskFile taskFile = getFileById(fileId);
        try {
            Path path = Paths.get(uploadDir + taskFile.getStorageKey());
            Files.deleteIfExists(path);
        } catch (IOException e) {
            // Log error but continue to delete the DB record
            System.err.println("Could not delete physical file: " + e.getMessage());
        }
        taskFileRepository.delete(taskFile);
    }
}
