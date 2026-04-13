package com.example.TaskManagerDemo1.service;

import com.example.TaskManagerDemo1.dto.request.UserAddRequest;
import com.example.TaskManagerDemo1.dto.request.UserUpdateRequest;
import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import com.example.TaskManagerDemo1.dto.response.UserResponse;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.Role;
import com.example.TaskManagerDemo1.exception.AppException;
import com.example.TaskManagerDemo1.exception.ErrorCode;
import com.example.TaskManagerDemo1.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private Users getCurrentUser() {
        Authentication auth = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (auth == null || !auth.isAuthenticated()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    public int getCurrentUserId() {
        return getCurrentUser().getId();
    }

    /* ===================== CREATE USER ===================== */
    public ApiResponse<UserResponse> addUsers(UserAddRequest request) {

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new AppException(ErrorCode.USERNAME_EXISTED);
        }

        Users user = new Users();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        user.setRoles(resolveRolesForCreate(request));

        Users saved = userRepository.save(user);

        return ApiResponse.success(toUserResponse(saved));
    }

    private HashSet<String> resolveRolesForCreate(UserAddRequest request) {
        HashSet<String> roles = new HashSet<>();
        if (isAuthenticatedAdmin() && request.getRoles() != null && !request.getRoles().isEmpty()) {
            for (String r : request.getRoles()) {
                if (r == null) continue;
                String name = r.trim();
                if (Role.USER.name().equals(name) || Role.ADMIN.name().equals(name)) {
                    roles.add(name);
                }
            }
        }
        if (roles.isEmpty()) {
            roles.add(Role.USER.name());
        }
        return roles;
    }

    private static boolean isAuthenticatedAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    /* ===================== GET USER BY ID ===================== */
    @PreAuthorize("@userSecurity.isUserSelf(#id, authentication) or hasRole('ADMIN')")
    public ApiResponse<UserResponse> getUserById(int id) {
        Users user = userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        return ApiResponse.success(toUserResponse(user));
    }

    /* ===================== GET ALL USERS ===================== */

    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<UserResponse>> getAllUsers() {
        List<UserResponse> users = userRepository.findAll()
                .stream()
                .map(this::toUserResponse)
                .toList();
        return ApiResponse.success(users);
    }

    /* ===================== UPDATE USER ===================== */
    @PreAuthorize("@userSecurity.isUserSelf(#userId, authentication) or hasRole('ADMIN')")
    public ApiResponse<UserResponse> updateUsers(int userId, UserUpdateRequest request) {

        Users user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        if (request.getUsername() != null) {
            String newUsername = request.getUsername().trim();
            if (newUsername.isEmpty()) {
                throw new AppException(ErrorCode.USERNAME_REQUIRED);
            }
            if (newUsername.length() < 4) {
                throw new AppException(ErrorCode.USERNAME_MIN_4);
            }
            if (!newUsername.equals(user.getUsername())
                    && userRepository.existsByUsername(newUsername)) {
                throw new AppException(ErrorCode.USERNAME_EXISTED);
            }
            user.setUsername(newUsername);
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        if (request.getFirstName() != null) {
            user.setFirstName(request.getFirstName());
        }

        if (request.getLastName() != null) {
            user.setLastName(request.getLastName());
        }

        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            if (!isAuthenticatedAdmin()) {
                throw new AppException(ErrorCode.FORBIDDEN);
            }
            HashSet<String> newRoles = new HashSet<>();
            for (String r : request.getRoles()) {
                if (r == null) continue;
                String name = r.trim();
                if (Role.USER.name().equals(name) || Role.ADMIN.name().equals(name)) {
                    newRoles.add(name);
                }
            }
            if (!newRoles.isEmpty()) {
                user.setRoles(newRoles);
            }
        }

        Users saved = userRepository.save(user);
        return ApiResponse.success(toUserResponse(saved));
    }

    /* ===================== DELETE USER ===================== */

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<String> deleteUser(int userId) {
        Users user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        userRepository.delete(user);

        return  ApiResponse.success("User deleted");
    }


    /* ===================== MAPPER ===================== */
    private UserResponse toUserResponse(Users user) {
        UserResponse response = new UserResponse();
        response.setID(user.getId());
        response.setUsername(user.getUsername());
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setRoles(user.getRoles());
        return response;
    }

}
