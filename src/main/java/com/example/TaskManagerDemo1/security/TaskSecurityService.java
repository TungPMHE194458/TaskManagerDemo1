package com.example.TaskManagerDemo1.security;
import com.example.TaskManagerDemo1.enums.MemberStatus;
import com.example.TaskManagerDemo1.enums.TaskRole;
import com.example.TaskManagerDemo1.repository.UserTaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component("taskSecurity")
@RequiredArgsConstructor
public class TaskSecurityService {

    private final UserTaskRepository userTaskRepository;



    public boolean isTaskOwner(int taskId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return false;
        return userTaskRepository.existsByTask_IdAndUser_UsernameAndRoleAndStatus(
                taskId,
                authentication.getName(),
                TaskRole.OWNER,
                MemberStatus.ACCEPTED
        );
    }

    public boolean canViewTask(int taskId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return false;
        return userTaskRepository.countAcceptedMembershipsInDescendants(taskId, authentication.getName()) > 0;
    }

    public boolean canEditTask(int taskId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return false;
        return userTaskRepository.existsDirectMember(taskId, authentication.getName());
    }

    public boolean isManagerOrOwner(int taskId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return false;
        return userTaskRepository.existsByTask_IdAndUser_UsernameAndRoleInAndStatus(
                taskId,
                authentication.getName(),
                java.util.List.of(TaskRole.OWNER, TaskRole.MANAGER),
                MemberStatus.ACCEPTED
        );
    }
}
