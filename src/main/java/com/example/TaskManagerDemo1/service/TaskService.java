package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.dto.request.TaskAddRequest;
import com.example.TaskManagerDemo1.dto.request.TaskUpdateRequest;
import com.example.TaskManagerDemo1.dto.response.*;
import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.UserTask;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.MemberStatus;
import com.example.TaskManagerDemo1.enums.Role;
import com.example.TaskManagerDemo1.enums.TaskRole;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.repository.TaskRepository;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.repository.UserTaskRepository;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final UserTaskRepository userTaskRepository;
    private final FollowService followService;

    /* ===================== COMMON ===================== */

    private Users getCurrentUser() {
        Authentication auth = SecurityContextHolder
                .getContext()
                .getAuthentication();

        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private UserTask getUserTaskOrThrow(Tasks task, Users user) {
        return userTaskRepository.findFirstByTaskAndUser(task, user)
                .orElseThrow(() -> new AppException(ErrorCode.FORBIDDEN));
    }

    private UserTask checkAcceptedMember(Tasks task, Users user) {
        UserTask ut = getUserTaskOrThrow(task, user);
        if (ut.getStatus() != MemberStatus.ACCEPTED)
            throw new AppException(ErrorCode.FORBIDDEN);
        return ut;
    }

    /* ===================== MAPPING ===================== */

    private MemberResponse toMemberResponse(Users user) {
        if (user == null) return null;
        return MemberResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName((user.getFirstName() != null ? user.getFirstName() : "") 
                        + " " + (user.getLastName() != null ? user.getLastName() : ""))
                .build();
    }

    private TaskResponse mapToResponse(Tasks task) {
        List<TaskResponse> subTaskResponses =
                task.getSubTasks() == null
                        ? List.of()
                        : task.getSubTasks()
                        .stream()
                        .map(this::mapToResponse) // recursive
                        .toList();

        // OWNER
        MemberResponse owner = userTaskRepository
                .findByTaskAndRoleAndStatus(task, TaskRole.OWNER, MemberStatus.ACCEPTED)
                .stream()
                .findFirst()
                .map(ut -> {
                    MemberResponse mr = toMemberResponse(ut.getUser());
                    mr.setRole(TaskRole.OWNER);
                    return mr;
                })
                .orElse(null);

        // ===== MEMBERS (all accepted/pending members except OWNER) =====
        List<MemberResponse> members = userTaskRepository.findByTask(task)
                .stream()
                .filter(ut -> ut.getRole() != TaskRole.OWNER)
                .filter(ut -> ut.getStatus() == MemberStatus.ACCEPTED || ut.getStatus() == MemberStatus.PENDING)
                .map(ut -> {
                    MemberResponse mr = toMemberResponse(ut.getUser());
                    mr.setRole(ut.getRole());
                    mr.setPending(ut.getStatus() == MemberStatus.PENDING);
                    return mr;
                })
                .toList();

        return TaskResponse.builder()
                .ID(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .status(task.getStatus())
                .priority(task.getPriority())
                .deadline(task.getDeadline())
                .owner(owner)
                .members(members)
                .parentTaskID(
                        task.getParentTask() != null
                                ? task.getParentTask().getId()
                                : null
                )
                .subTasks(subTaskResponses)
                .build();
    }

    private void updateParentStatus(Tasks task) {
        if (task == null) return;
        
        List<Tasks> children = taskRepository.findAllByParentTask(task);
        if (children.isEmpty()) return;
        
        int doneCount = 0;
        int inProgressCount = 0;
        
        for (Tasks child : children) {
            String st = child.getStatus();
            if ("DONE".equalsIgnoreCase(st)) doneCount++;
            else if ("IN_PROGRESS".equalsIgnoreCase(st)) inProgressCount++;
        }
        
        String newStatus;
        if (doneCount == children.size()) newStatus = "DONE";
        else if (doneCount > 0 || inProgressCount > 0) newStatus = "IN_PROGRESS";
        else newStatus = "TODO";
        
        if (!newStatus.equals(task.getStatus())) {
            task.setStatus(newStatus);
            taskRepository.save(task);
            updateParentStatus(task.getParentTask()); // Recursively propagate upward
        }
    }

    private TaskActionCapabilities buildTaskCapabilities(Tasks task, Users viewer) {
        boolean isAdmin = viewer.getRoles() != null && viewer.getRoles().contains(Role.ADMIN.name());
        UserTask ut = userTaskRepository.findFirstByUserAndTask(viewer, task).orElse(null);
        boolean accepted = ut != null && ut.getStatus() == MemberStatus.ACCEPTED;
        TaskRole role = (ut != null && accepted) ? ut.getRole() : null;

        boolean isOwner = role == TaskRole.OWNER;
        boolean isManager = role == TaskRole.MANAGER;
        boolean isEditor = role == TaskRole.EDITOR || role == TaskRole.MEMBER;

        return TaskActionCapabilities.builder()
                .canEditTask(isOwner || isManager || isEditor || isAdmin)
                .canDeleteTask(isOwner || isAdmin)
                .canInviteMembers(isOwner || isManager || isAdmin)
                .canLeaveTask(!isOwner && role != null)
                .canAddSubtask(isOwner || isManager || isEditor || isAdmin)
                .canRemoveMembers(isOwner || isAdmin)
                .canChangeRole(isOwner || isAdmin)
                .build();
    }

    /* ===================== CREATE ===================== */

    public ApiResponse<TaskResponse> createTask(TaskAddRequest request) {
        Users user = getCurrentUser();
        Tasks task = new Tasks();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setStatus(request.getStatus());
        task.setPriority(request.getPriority());
        task.setDeadline(request.getDeadline());

        if (request.getParentTaskId() != null) {
            Tasks parent = taskRepository.findById(request.getParentTaskId())
                    .orElseThrow(() -> new AppException(ErrorCode.PARENT_TASK_NOT_FOUND));
            boolean isAdmin = user.getRoles() != null && user.getRoles().contains(Role.ADMIN.name());
            if (!isAdmin) {
                checkAcceptedMember(parent, user);
            }
            task.setParentTask(parent);
            taskRepository.save(task);

            List<UserTask> parentMembers = userTaskRepository.findByTask(parent);
            boolean creatorIsMember = false;
            for (UserTask parentMember : parentMembers) {
                if (parentMember.getStatus() == MemberStatus.ACCEPTED) {
                    userTaskRepository.save(UserTask.builder()
                            .user(parentMember.getUser())
                            .task(task)
                            .role(parentMember.getRole())
                            .status(MemberStatus.ACCEPTED)
                            .joinedAt(java.time.LocalDateTime.now())
                            .build());
                    if (parentMember.getUser().getId().equals(user.getId())) creatorIsMember = true;
                }
            }

            if (!creatorIsMember) {
                userTaskRepository.save(UserTask.builder()
                        .user(user)
                        .task(task)
                        .role(TaskRole.MANAGER)
                        .status(MemberStatus.ACCEPTED)
                        .joinedAt(java.time.LocalDateTime.now())
                        .build());
            }

        } else {
            taskRepository.save(task);
            UserTask owner = UserTask.builder()
                    .user(user)
                    .task(task)
                    .role(TaskRole.OWNER)
                    .status(MemberStatus.ACCEPTED)
                    .joinedAt(java.time.LocalDateTime.now())
                    .build();
            userTaskRepository.save(owner);
        }

        if (task.getParentTask() != null) {
            updateParentStatus(task.getParentTask());
        }

        return ApiResponse.success(mapToResponse(task));
    }

    @Transactional
    public ApiResponse<String> acceptTask(int taskId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        UserTask ut = userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, currentUser, MemberStatus.PENDING)
                .orElseThrow(() -> new AppException(ErrorCode.INVITATION_NOT_FOUND));

        ut.setStatus(MemberStatus.ACCEPTED);
        ut.setJoinedAt(java.time.LocalDateTime.now());
        userTaskRepository.save(ut);
        propagateMemberDownwards(task, currentUser, ut.getRole(), MemberStatus.ACCEPTED);
        return ApiResponse.success("Task accepted");
    }

    @Transactional
    public ApiResponse<String> rejectTask(int taskId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        UserTask ut = userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, currentUser, MemberStatus.PENDING)
                .orElseThrow(() -> new AppException(ErrorCode.INVITATION_NOT_FOUND));

        ut.setStatus(MemberStatus.REJECTED);
        return ApiResponse.success("Task rejected");
    }

    /* ===================== READ ===================== */

    @PreAuthorize("@taskSecurity.canViewTask(#id, authentication) or hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ApiResponse<TaskResponse> getTaskById(int id) {
        Tasks task = taskRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskResponse res = mapToResponse(task);
        res.setCapabilities(buildTaskCapabilities(task, getCurrentUser()));
        return ApiResponse.success(res);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<TaskResponse>> getAllTasks() {
        return ApiResponse.success(
                taskRepository.findAll()
                        .stream()
                        .map(this::mapToResponse)
                        .toList()
        );
    }

    private Tasks rootTaskOf(Tasks task) {
        Tasks t = task;
        while (t.getParentTask() != null) {
            t = t.getParentTask();
        }
        return t;
    }

    @Transactional(readOnly = true)
    public ApiResponse<List<TaskResponse>> getMyRootTasks() {
        Users user = getCurrentUser();
        Map<Integer, Tasks> roots = new LinkedHashMap<>();
        for (UserTask ut : userTaskRepository.findByUser(user)) {
            if (ut.getStatus() != MemberStatus.ACCEPTED) continue;
            Tasks root = rootTaskOf(ut.getTask());
            roots.putIfAbsent(root.getId(), root);
        }
        return ApiResponse.success(
                roots.values().stream().map(this::mapToResponse).toList()
        );
    }

    public ApiResponse<List<TaskResponse>> getSubTasks(int parentId) {
        Tasks parent = taskRepository.findById(parentId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));
        Users user = getCurrentUser();
        boolean isAdmin = user.getRoles() != null && user.getRoles().contains(Role.ADMIN.name());
        if (!isAdmin) {
            checkAcceptedMember(parent, user);
        }
        return ApiResponse.success(
                parent.getSubTasks()
                        .stream()
                        .map(this::mapToResponse)
                        .toList()
        );
    }

    public ApiResponse<List<TaskResponse>> getMyInvitations() {
        Users currentUser = getCurrentUser();
        List<TaskResponse> invitations = userTaskRepository
                .findByUserAndStatus(currentUser, MemberStatus.PENDING)
                .stream()
                .map(ut -> {
                    TaskResponse tr = mapToResponse(ut.getTask());
                    tr.setInvitedAs(ut.getRole());
                    return tr;
                })
                .toList();
        return ApiResponse.success(invitations);
    }

    /* ===================== UPDATE ===================== */

    @Transactional
    public ApiResponse<TaskResponse> updateTask(int taskId, TaskUpdateRequest request) {
        Users user = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskActionCapabilities caps = buildTaskCapabilities(task, user);
        if (!caps.isCanEditTask()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        boolean statusChanged = false;
        if (request.getStatus() != null && !request.getStatus().equals(task.getStatus())) {
            if (task.getSubTasks() != null && !task.getSubTasks().isEmpty()) {
                throw new RuntimeException("Cannot manually update parent task status");
            }
            task.setStatus(request.getStatus());
            statusChanged = true;
        }

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority());
        task.setDeadline(request.getDeadline());

        taskRepository.save(task);

        if (statusChanged && task.getParentTask() != null) {
            updateParentStatus(task.getParentTask());
        }

        return ApiResponse.success(mapToResponse(task));
    }

    @Transactional
    public ApiResponse<TaskResponse> updateTaskStatus(int taskId, String newStatus) {
        Users user = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskActionCapabilities caps = buildTaskCapabilities(task, user);
        if (!caps.isCanEditTask()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        if (task.getSubTasks() != null && !task.getSubTasks().isEmpty()) {
            throw new RuntimeException("Cannot manually update parent task status");
        }

        task.setStatus(newStatus);
        taskRepository.save(task);

        if (task.getParentTask() != null) {
            updateParentStatus(task.getParentTask());
        }

        return ApiResponse.success(mapToResponse(task));
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<String> addMember(int taskId, int userId, TaskRole role) {
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));
        Users member = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        TaskRole finalRole = (role != null) ? role : TaskRole.EDITOR;

        // 1. Block if already an active accepted member
        if (userTaskRepository.findFirstByTaskAndUserAndStatus(task, member, MemberStatus.ACCEPTED).isPresent()) {
            throw new AppException(ErrorCode.MEMBER_ALREADY_EXISTS);
        }

        // 2. Reactivate/Update if any record exists (PENDING, LEFT, REJECTED)
        Optional<UserTask> existingUT = userTaskRepository.findFirstByTaskAndUser(task, member);
        if (existingUT.isPresent()) {
            UserTask ut = existingUT.get();
            ut.setStatus(MemberStatus.ACCEPTED);
            ut.setRole(finalRole);
            ut.setJoinedAt(java.time.LocalDateTime.now());
            userTaskRepository.save(ut);
            propagateMemberDownwards(task, member, finalRole, MemberStatus.ACCEPTED);
            return ApiResponse.success("Member updated/reactivated");
        }

        // 3. Fresh record
        UserTask ut = UserTask.builder()
                .user(member)
                .task(task)
                .role(finalRole)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(java.time.LocalDateTime.now())
                .build();
        userTaskRepository.save(ut);
        propagateMemberDownwards(task, member, finalRole, MemberStatus.ACCEPTED);
        return ApiResponse.success("Member added");
    }

    @Transactional
    public ApiResponse<String> inviteMember(int taskId, int userId, TaskRole role) {
        Users inviter = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        followService.assertMayInviteToTask(inviter, task);
        Users invitedUser = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        TaskRole finalRole = (role != null) ? role : TaskRole.MEMBER;

        // 1. Block if already an active accepted member
        if (userTaskRepository.findFirstByTaskAndUserAndStatus(task, invitedUser, MemberStatus.ACCEPTED).isPresent()) {
            throw new AppException(ErrorCode.USER_ALREADY_IN_TASK);
        }

        // 2. Block if already has a pending invitation
        if (userTaskRepository.findFirstByTaskAndUserAndStatus(task, invitedUser, MemberStatus.PENDING).isPresent()) {
            throw new AppException(ErrorCode.USER_ALREADY_INVITED);
        }

        // 3. Re-invite if previously rejected or left (update the existing row)
        Optional<UserTask> staleUT = userTaskRepository.findFirstByTaskAndUser(task, invitedUser);
        if (staleUT.isPresent()) {
            UserTask ut = staleUT.get();
            ut.setStatus(MemberStatus.PENDING);
            ut.setRole(finalRole);
            userTaskRepository.save(ut);
            return ApiResponse.success("Invitation re-sent");
        }

        // 4. No prior record — create fresh invitation
        UserTask newUT = UserTask.builder()
                .task(task)
                .user(invitedUser)
                .role(finalRole)
                .status(MemberStatus.PENDING)
                .build();
        userTaskRepository.save(newUT);
        return ApiResponse.success("Invitation sent");
    }

    @Transactional
    public ApiResponse<String> changeMemberRole(int taskId, int userId, TaskRole newRole) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskActionCapabilities caps = buildTaskCapabilities(task, currentUser);
        if (!caps.isCanChangeRole()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        Users member = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        UserTask ut = userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, member, MemberStatus.ACCEPTED)
                .orElseThrow(() -> new AppException(ErrorCode.MEMBER_NOT_FOUND));

        // Get acting user's role
        UserTask actingUT = userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, currentUser, MemberStatus.ACCEPTED)
                .orElseThrow(() -> new AppException(ErrorCode.MEMBER_NOT_FOUND));

        // Hierarchical check: only higher roles can affect lower roles
        if (!actingUT.getRole().isHigherThan(ut.getRole())) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        if (ut.getRole() == TaskRole.OWNER && newRole != TaskRole.OWNER) {
            long ownersCount = userTaskRepository.findByTaskAndRoleAndStatus(task, TaskRole.OWNER, MemberStatus.ACCEPTED).size();
            if (ownersCount <= 1) {
                throw new AppException(ErrorCode.FORBIDDEN);
            }
        }

        ut.setRole(newRole);
        userTaskRepository.save(ut);
        return ApiResponse.success("Role updated successfully");
    }

    @Transactional(readOnly = true)
    public ApiResponse<TaskMembersResponse> getMembers(int taskId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        boolean isAdmin = currentUser.getRoles() != null && currentUser.getRoles().contains(Role.ADMIN.name());
        if (!isAdmin && userTaskRepository.findFirstByTaskAndUserAndStatus(task, currentUser, MemberStatus.ACCEPTED).isEmpty()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        List<UserTask> allVisible = userTaskRepository.findByTask(task).stream()
                .filter(ut -> ut.getStatus() == MemberStatus.ACCEPTED /*|| (ut.getStatus() == MemberStatus.LEFT && ut.getRole() != TaskRole.VIEWER)*/)
                .toList();

        List<MemberResponse> members = allVisible.stream()
                .map(ut -> {
                    MemberResponse mr = toMemberResponse(ut.getUser());
                    mr.setRole(ut.getRole());
                    mr.setStatus(ut.getStatus());
                    mr.setPending(ut.getStatus() == MemberStatus.PENDING);
                    return mr;
                })
                .toList();

        MemberResponse owner = members.stream()
                .filter(m -> m.getRole() == TaskRole.OWNER)
                .findFirst()
                .orElse(null);

        return ApiResponse.success(
                TaskMembersResponse.builder()
                        .owner(owner)
                        .members(members)
                        .build()
        );
    }

    /* ===================== DELETE ===================== */

    @Transactional
    public ApiResponse<String> deleteTask(int taskId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskActionCapabilities caps = buildTaskCapabilities(task, currentUser);
        if (!caps.isCanDeleteTask()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        Tasks parent = task.getParentTask();
        taskRepository.delete(task);
        if (parent != null) {
            updateParentStatus(parent);
        }
        return ApiResponse.success("Task deleted successfully");
    }

    @Transactional
    public ApiResponse<String> removeMember(int taskId, int userId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        TaskActionCapabilities caps = buildTaskCapabilities(task, currentUser);
        if (!caps.isCanRemoveMembers()) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }

        Users member = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        removeUserFromHierarchy(task, member);
        return ApiResponse.success("Member/Invitation removed");
    }

    @Transactional
    public ApiResponse<String> leaveTask(int taskId) {
        Users currentUser = getCurrentUser();
        Tasks task = taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND));

        removeUserFromHierarchy(task, currentUser);
        return ApiResponse.success("Left task successfully");
    }

    private void removeUserFromHierarchy(Tasks task, Users user) {
        List<Integer> descendantIds = taskRepository.findAllDescendantIds(task.getId());
        for (Integer descId : descendantIds) {
            Tasks target = taskRepository.findById(descId).orElse(null);
            if (target == null) continue;
            
            userTaskRepository.findFirstByTaskAndUser(target, user).ifPresent(ut -> {
                if (ut.getRole() == TaskRole.OWNER) {
                    long ownersCount = userTaskRepository.findByTaskAndRoleAndStatus(target, TaskRole.OWNER, MemberStatus.ACCEPTED).size();
                    
                    Users currentUser = getCurrentUser();
                    boolean isAdmin = currentUser.getRoles() != null && currentUser.getRoles().contains(com.example.TaskManagerDemo1.enums.Role.ADMIN.name());

                    if (ownersCount <= 1 && !isAdmin) {
                         throw new AppException(ErrorCode.OWNER_CANNOT_LEAVE); // "Owner can't leave" message
                    }
                }
                ut.setStatus(MemberStatus.LEFT);
                userTaskRepository.save(ut);
            });
        }
    }

    private void propagateMemberDownwards(Tasks task, Users user, TaskRole role, MemberStatus status) {
        List<Integer> descendantIds = taskRepository.findAllDescendantIds(task.getId());
        if (descendantIds == null || descendantIds.isEmpty()) return;
        
        for (Integer descId : descendantIds) {
            if (descId.equals(task.getId())) continue; // Skip root
            
            Tasks target = taskRepository.findById(descId).orElse(null);
            if(target == null) continue;
            
            Optional<UserTask> existing = userTaskRepository.findFirstByTaskAndUser(target, user);
            if (existing.isPresent()) {
                UserTask ut = existing.get();
                if (ut.getStatus() == MemberStatus.LEFT || ut.getStatus() == MemberStatus.REJECTED || ut.getStatus() == MemberStatus.PENDING) {
                    ut.setStatus(status);
                    ut.setJoinedAt(java.time.LocalDateTime.now());
                    if (role.isHigherThan(ut.getRole())) {
                        ut.setRole(role);
                    }
                    userTaskRepository.save(ut);
                } else if (ut.getStatus() == MemberStatus.ACCEPTED) {
                    if (role.isHigherThan(ut.getRole())) {
                        ut.setRole(role);
                        userTaskRepository.save(ut);
                    }
                }
            } else {
                UserTask newUt = UserTask.builder()
                        .user(user)
                        .task(target)
                        .role(role)
                        .status(status)
                        .joinedAt(java.time.LocalDateTime.now())
                        .build();
                userTaskRepository.save(newUt);
            }
        }
    }
}
