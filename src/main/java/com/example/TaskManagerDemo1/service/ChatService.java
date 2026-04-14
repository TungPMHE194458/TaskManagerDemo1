package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.UserTask;
import com.example.TaskManagerDemo1.entity.TaskMessage;
import com.example.TaskManagerDemo1.enums.NotificationType;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.repository.TaskMessageRepository;
import com.example.TaskManagerDemo1.repository.TaskRepository;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.repository.UserTaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatService {
    private final TaskMessageRepository taskMessageRepository;
    private final UserTaskRepository userTaskRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public TaskMessage sendMessage(int taskId, int senderId, String content, Boolean isSystem) {
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        // Basic XSS prevention
        String safeContent = HtmlUtils.htmlEscape(content);

        TaskMessage message = TaskMessage.builder()
                .task(task)
                .sender(userRepository.findById(senderId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND)))
                .content(safeContent)
                .timestamp(LocalDateTime.now())
                .isSystemMessage(isSystem != null && isSystem)
                .build();
        
        TaskMessage saved = taskMessageRepository.save(message);

        // Notify other members (only accepted ones)
        if (!isSystem) {
            List<UserTask> members = userTaskRepository.findByTaskAndStatus(task, com.example.TaskManagerDemo1.enums.MemberStatus.ACCEPTED);
            for (UserTask ut : members) {
                if (ut.getUser().getId() != senderId) {
                    if (ut.getJoinedAt() == null || !message.getTimestamp().isBefore(ut.getJoinedAt())) {
                        notificationService.createNotification(
                            ut.getUser().getId(),
                            NotificationType.NEW_MESSAGE, 
                            "{\"taskId\":" + taskId + ", \"taskTitle\":\"" + task.getTitle() + "\"}"
                        );
                    }
                }
            }
        }

        return saved;
    }

    public Page<TaskMessage> getMessages(int taskId, org.springframework.data.domain.Pageable pageable) {
        return taskMessageRepository.findByTask_Id(taskId, pageable);
    }

    @Transactional
    public void deleteMessage(int messageId, int userId) {
        TaskMessage msg = taskMessageRepository.findById(messageId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));
        
        if (msg.getSender() == null || msg.getSender().getId() != userId) {
             throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        
        taskMessageRepository.softDeleteMessage(messageId);
    }
}
