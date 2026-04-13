package com.example.TaskManagerDemo1.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Data;
import lombok.experimental.FieldDefaults;

@Data
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserMatchRequest {
    @NotBlank(message = "MATCH_KEYWORD_REQUIRED")
    @Size(min = 2, max = 100, message = "MATCH_KEYWORD_LENGTH")
    String keyword;
}
