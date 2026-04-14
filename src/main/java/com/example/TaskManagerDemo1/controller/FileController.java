package com.example.TaskManagerDemo1.controller;

import com.example.TaskManagerDemo1.entity.TaskFile;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.service.FileService;
import lombok.RequiredArgsConstructor;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/tasks/{taskId}/files")
@RequiredArgsConstructor
public class FileController {
    private final FileService fileService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("@taskSecurity.canEditTask(#taskId, authentication) or hasRole('ADMIN')")
    public ApiResponse<TaskFile> uploadFile(
            @PathVariable int taskId,
            @RequestParam("file") MultipartFile file) throws IOException {
        Users currentUser = getAuthenticatedUser();
        // File validation (size/type) can be added here or in service
        return ApiResponse.success(fileService.uploadFile(taskId, currentUser.getId(), file));
    }

    @GetMapping
    @PreAuthorize("@taskSecurity.canViewTask(#taskId, authentication) or hasRole('ADMIN')")
    public ApiResponse<List<TaskFile>> listFiles(@PathVariable int taskId) {
        return ApiResponse.success(fileService.listFiles(taskId));
    }

    @GetMapping("/{fileId}")
    @PreAuthorize("@taskSecurity.canViewTask(#taskId, authentication) or hasRole('ADMIN')")
    public ResponseEntity<Resource> downloadFile(
            @PathVariable int taskId,
            @PathVariable int fileId) throws IOException {
        TaskFile taskFile = fileService.getFileById(fileId);
        if (taskFile.getTask().getId() != taskId) {
            throw new AppException(ErrorCode.TASK_NOT_FOUND);
        }
        Path path = Paths.get("uploads/" + taskFile.getStorageKey());
        Resource resource = new UrlResource(path.toUri());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + taskFile.getFileName() + "\"")
                .body(resource);
    }

    @DeleteMapping("/{fileId}")
    @PreAuthorize("@taskSecurity.isManagerOrOwner(#taskId, authentication) or hasRole('ADMIN')")
    public ApiResponse<String> deleteFile(
            @PathVariable int taskId,
            @PathVariable int fileId) {
        fileService.deleteFile(fileId);
        return ApiResponse.success("File deleted");
    }

    private Users getAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow();
    }
}
