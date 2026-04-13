package com.example.TaskManagerDemo1.repository;

import com.example.TaskManagerDemo1.entity.TaskFile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskFileRepository extends JpaRepository<TaskFile, Integer> {
    List<TaskFile> findByTask_IdOrderByUploadedAtDesc(int taskId);
}
