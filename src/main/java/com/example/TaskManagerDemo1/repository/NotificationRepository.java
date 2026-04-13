package com.example.TaskManagerDemo1.repository;

import com.example.TaskManagerDemo1.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    Page<Notification> findByUser_IdOrderByCreatedAtDesc(int userId, Pageable pageable);
    long countByUser_IdAndIsReadFalse(int userId);
}
