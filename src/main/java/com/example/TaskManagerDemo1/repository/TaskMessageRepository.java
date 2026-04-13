package com.example.TaskManagerDemo1.repository;

import com.example.TaskManagerDemo1.entity.TaskMessage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TaskMessageRepository extends JpaRepository<TaskMessage, Integer> {
    Page<TaskMessage> findByTask_Id(int taskId, Pageable pageable);
}
