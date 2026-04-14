package com.example.TaskManagerDemo1.controller;

import com.example.TaskManagerDemo1.entity.TaskMessage;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/tasks/{taskId}/messages")
@RequiredArgsConstructor
public class ChatController {
    private final ChatService chatService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("@taskSecurity.canEditTask(#taskId, authentication) or hasRole('ADMIN')")
    public ApiResponse<TaskMessage> sendMessage(
            @PathVariable int taskId,
            @RequestBody Map<String, String> request) {
        Users currentUser = getAuthenticatedUser();
        String content = request.get("content");
        return ApiResponse.success(chatService.sendMessage(taskId, currentUser.getId(), content, false));
    }

    @GetMapping
    @PreAuthorize("@taskSecurity.canViewTask(#taskId, authentication) or hasRole('ADMIN')")
    public ApiResponse<Page<TaskMessage>> getMessages(
            @PathVariable int taskId,
            @org.springframework.data.web.PageableDefault(size = 20, sort = "timestamp", direction = org.springframework.data.domain.Sort.Direction.DESC) org.springframework.data.domain.Pageable pageable) {
        return ApiResponse.success(chatService.getMessages(taskId, pageable));
    }

    @DeleteMapping("/{messageId}")
    @PreAuthorize("@taskSecurity.canViewTask(#taskId, authentication) or hasRole('ADMIN')") // Just must be in task
    public ApiResponse<String> deleteMessage(@PathVariable int taskId, @PathVariable int messageId) {
        Users currentUser = getAuthenticatedUser();
        chatService.deleteMessage(messageId, currentUser.getId());
        return ApiResponse.success("Message deleted");
    }

    private Users getAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }
}
