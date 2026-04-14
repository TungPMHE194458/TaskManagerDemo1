package com.example.TaskManagerDemo1.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.example.TaskManagerDemo1.dto.response.TaskActionCapabilities;
import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.UserTask;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.MemberStatus;
import com.example.TaskManagerDemo1.enums.TaskRole;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.repository.UserTaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Method;
import java.util.Optional;
import java.util.Set;

@ExtendWith(MockitoExtension.class)
public class TaskServiceRoleTest {

    @Mock
    private UserTaskRepository userTaskRepository;
    
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private TaskService taskService;

    private Tasks testTask;
    private Users testUser;

    @BeforeEach
    void setUp() {
        testTask = new Tasks();
        testTask.setId(1);
        testUser = new Users();
        testUser.setId(1);
        testUser.setUsername("testuser");
        testUser.setRoles(Set.of("USER"));
    }

    private TaskActionCapabilities callBuildTaskCapabilities(Tasks task, Users user) throws Exception {
        Method method = TaskService.class.getDeclaredMethod("buildTaskCapabilities", Tasks.class, Users.class);
        method.setAccessible(true);
        return (TaskActionCapabilities) method.invoke(taskService, task, user);
    }

    @Test
    void testOwnerCapabilities() throws Exception {
        UserTask ut = UserTask.builder()
                .user(testUser)
                .task(testTask)
                .role(TaskRole.OWNER)
                .status(MemberStatus.ACCEPTED)
                .build();

        when(userTaskRepository.findFirstByTaskAndUserAndStatus(testTask, testUser, MemberStatus.ACCEPTED)).thenReturn(Optional.of(ut));

        TaskActionCapabilities caps = callBuildTaskCapabilities(testTask, testUser);

        assertTrue(caps.isCanEditTask());
        assertTrue(caps.isCanDeleteTask());
        assertTrue(caps.isCanInviteMembers());
        assertFalse(caps.isCanLeaveTask()); // Owner cannot leave in this simple logic
        assertTrue(caps.isCanAddSubtask());
        assertTrue(caps.isCanRemoveMembers());
        assertTrue(caps.isCanChangeRole());
    }

    @Test
    void testManagerCapabilities() throws Exception {
        UserTask ut = UserTask.builder()
                .user(testUser)
                .task(testTask)
                .role(TaskRole.MANAGER)
                .status(MemberStatus.ACCEPTED)
                .build();

        when(userTaskRepository.findFirstByUserAndTask(testUser, testTask)).thenReturn(Optional.of(ut));

        TaskActionCapabilities caps = callBuildTaskCapabilities(testTask, testUser);

        assertTrue(caps.isCanEditTask());
        assertFalse(caps.isCanDeleteTask());
        assertTrue(caps.isCanInviteMembers());
        assertTrue(caps.isCanLeaveTask());
        assertTrue(caps.isCanAddSubtask());
        assertTrue(caps.isCanRemoveMembers());
        assertTrue(caps.isCanChangeRole());
    }

    @Test
    void testEditorCapabilities() throws Exception {
        UserTask ut = UserTask.builder()
                .user(testUser)
                .task(testTask)
                .role(TaskRole.EDITOR)
                .status(MemberStatus.ACCEPTED)
                .build();

        when(userTaskRepository.findFirstByUserAndTask(testUser, testTask)).thenReturn(Optional.of(ut));

        TaskActionCapabilities caps = callBuildTaskCapabilities(testTask, testUser);

        assertTrue(caps.isCanEditTask());
        assertFalse(caps.isCanDeleteTask());
        assertFalse(caps.isCanInviteMembers());
        assertTrue(caps.isCanLeaveTask());
        assertTrue(caps.isCanAddSubtask());
        assertFalse(caps.isCanRemoveMembers());
        assertFalse(caps.isCanChangeRole());
    }

    @Test
    void testViewerCapabilities() throws Exception {
        UserTask ut = UserTask.builder()
                .user(testUser)
                .task(testTask)
                .role(TaskRole.VIEWER)
                .status(MemberStatus.ACCEPTED)
                .build();

        when(userTaskRepository.findFirstByUserAndTask(testUser, testTask)).thenReturn(Optional.of(ut));

        TaskActionCapabilities caps = callBuildTaskCapabilities(testTask, testUser);

        assertFalse(caps.isCanEditTask());
        assertFalse(caps.isCanDeleteTask());
        assertFalse(caps.isCanInviteMembers());
        assertTrue(caps.isCanLeaveTask());
        assertFalse(caps.isCanAddSubtask());
        assertFalse(caps.isCanRemoveMembers());
        assertFalse(caps.isCanChangeRole());
    }
}
