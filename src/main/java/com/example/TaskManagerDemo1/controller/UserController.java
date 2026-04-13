package com.example.TaskManagerDemo1.controller;

import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import com.example.TaskManagerDemo1.dto.request.UserAddRequest;
import com.example.TaskManagerDemo1.dto.request.UserUpdateRequest;
import com.example.TaskManagerDemo1.dto.response.UserResponse;
import com.example.TaskManagerDemo1.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {
    @Autowired
    UserService userService;

    @PostMapping
    public ApiResponse<UserResponse> addUser(@Valid  @RequestBody UserAddRequest request){

        return userService.addUsers(request);
    }

    @GetMapping("/{userId}")
    public ApiResponse<UserResponse> getUser(@PathVariable("userId") String userId){
        return userService.getUserById(Integer.parseInt(userId));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<UserResponse>> getAllUsers(){
        return userService.getAllUsers();
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser() {
        int currentId = userService.getCurrentUserId();
        return userService.getUserById(currentId);
    }


    @PutMapping("/{userId}")
    public ApiResponse<UserResponse> updateUser(
            @PathVariable("userId") int userId,
            @RequestBody @Valid UserUpdateRequest request) {
        return userService.updateUsers(userId, request);
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateCurrentUser(@RequestBody @Valid UserUpdateRequest request) {
        int currentId = userService.getCurrentUserId();
        return userService.updateUsers(currentId, request);
    }

    @DeleteMapping("/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<String> deleteUser(@PathVariable("userId") int userId){
        return userService.deleteUser(userId);
    }


}
