package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.dto.request.UserMatchRequest;
import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import com.example.TaskManagerDemo1.dto.response.UserBrief;
import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.UserTask;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.MemberStatus;
import com.example.TaskManagerDemo1.enums.Role;
import com.example.TaskManagerDemo1.enums.TaskRole;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.repository.UserRepository;
import com.example.TaskManagerDemo1.repository.UserTaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Collaboration "follow" flow: user search for invitations, and authorization for invite / leave.
 */
@Service
@RequiredArgsConstructor
public class FollowService {

    private final UserRepository userRepository;
    private final UserTaskRepository userTaskRepository;

    public ApiResponse<List<UserBrief>> searchUsersForInvite(UserMatchRequest request) {
        String keyword = request.getKeyword().trim();
        List<UserBrief> matches = userRepository
                .findByUsernameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toUserBrief)
                .toList();
        return ApiResponse.success(matches);
    }

    /**
     * Only task {@link TaskRole#OWNER} or application {@link Role#ADMIN} may send invitations.
     */
    public void assertMayInviteToTask(Users inviter, Tasks task) {
        if (inviter.getRoles().contains(Role.ADMIN.name())) {
            return;
        }
        UserTask ut = userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, inviter, MemberStatus.ACCEPTED)
                .orElseThrow(() -> new AppException(ErrorCode.FORBIDDEN));

        TaskRole role = ut.getRole();
        if (role != TaskRole.OWNER && role != TaskRole.MANAGER) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
    }

    /**
     * Member (non-owner) may leave; owner must transfer ownership elsewhere first (not supported).
     */
    public UserTask requireLeaveableMembership(Users user, Tasks task) {
        return userTaskRepository
                .findFirstByTaskAndUserAndStatus(task, user, MemberStatus.ACCEPTED)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_A_TASK_MEMBER));
    }

    private UserBrief toUserBrief(Users user) {
        return UserBrief.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(trimJoin(user.getFirstName(), user.getLastName()))
                .build();
    }

    private static String trimJoin(String first, String last) {
        String f = first != null ? first.trim() : "";
        String l = last != null ? last.trim() : "";
        return (f + " " + l).trim();
    }
}
