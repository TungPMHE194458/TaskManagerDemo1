package com.example.TaskManagerDemo1.dto.request;

import jakarta.validation.constraints.Pattern;
import lombok.AccessLevel;
import lombok.Data;
import lombok.experimental.FieldDefaults;

import java.util.Set;

@Data
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserUpdateRequest {

    /** Optional; when provided, backend will validate length/uniqueness. */
    String username;

    /** Empty or omitted = leave unchanged; if set, must meet password rules. */
    @Pattern(
            regexp = "^$|^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{6,}$",
            message = "PASSWORD_INVALID_FORMAT"
    )
    String password;
    String firstName;
    String lastName;
    Set<String> roles;

}
