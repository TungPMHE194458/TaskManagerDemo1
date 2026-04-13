package com.example.TaskManagerDemo1.controller;

import com.example.TaskManagerDemo1.entity.Notification;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.service.NotificationService;
import com.example.TaskManagerDemo1.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<Page<Notification>> getNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Users currentUser = getAuthenticatedUser();
        return ResponseEntity.ok(notificationService.getUserNotifications(currentUser.getId(), page, size));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable int id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount() {
        Users currentUser = getAuthenticatedUser();
        return ResponseEntity.ok(notificationService.getUnreadCount(currentUser.getId()));
    }

    private Users getAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow();
    }
}
