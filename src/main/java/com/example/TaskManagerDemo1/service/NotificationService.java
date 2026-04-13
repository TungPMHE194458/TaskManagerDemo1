package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.entity.Notification;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.NotificationType;
import com.example.TaskManagerDemo1.repository.NotificationRepository;
import com.example.TaskManagerDemo1.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    @org.springframework.scheduling.annotation.Async
    @Transactional
    public java.util.concurrent.CompletableFuture<Notification> createNotification(int userId, NotificationType type, String payload) {
        Users user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Notification notification = Notification.builder()
                .user(user)
                .type(type)
                .payload(payload)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();
        return java.util.concurrent.CompletableFuture.completedFuture(notificationRepository.save(notification));
    }

    public Page<Notification> getUserNotifications(int userId, int page, int size) {
        return notificationRepository.findByUser_IdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
    }

    @Transactional
    public void markAsRead(int id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setIsRead(true);
            notificationRepository.save(n);
        });
    }

    public long getUnreadCount(int userId) {
        return notificationRepository.countByUser_IdAndIsReadFalse(userId);
    }
}
