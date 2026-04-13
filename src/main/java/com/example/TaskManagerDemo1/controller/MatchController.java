package com.example.TaskManagerDemo1.controller;

import com.example.TaskManagerDemo1.dto.request.UserMatchRequest;
import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import com.example.TaskManagerDemo1.dto.response.UserBrief;
import com.example.TaskManagerDemo1.service.FollowService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/match")
@RequiredArgsConstructor
public class MatchController {

    private final FollowService followService;

    @PostMapping("/users")
    public ApiResponse<List<UserBrief>> matchUsers(@RequestBody @Valid UserMatchRequest request) {
        return followService.searchUsersForInvite(request);
    }
}
