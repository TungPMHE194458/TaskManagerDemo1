package com.example.TaskManagerDemo1.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import lombok.experimental.FieldDefaults;

/**
 * What the current user may do on this task (aligned with {@link com.example.TaskManagerDemo1.service.TaskService} rules).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TaskActionCapabilities {

    @JsonProperty("canEditTask")
    boolean canEditTask;

    @JsonProperty("canDeleteTask")
    boolean canDeleteTask;

    @JsonProperty("canInviteMembers")
    boolean canInviteMembers;

    @JsonProperty("canLeaveTask")
    boolean canLeaveTask;

    @JsonProperty("canAddSubtask")
    boolean canAddSubtask;

    /** Owner or admin may remove an accepted member from the task. */
    @JsonProperty("canRemoveMembers")
    boolean canRemoveMembers;

    /** Owner or manager may change a member's role. */
    @JsonProperty("canChangeRole")
    boolean canChangeRole;
}
