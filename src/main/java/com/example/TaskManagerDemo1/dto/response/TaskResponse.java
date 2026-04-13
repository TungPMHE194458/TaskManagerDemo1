package com.example.TaskManagerDemo1.dto.response;

import com.example.TaskManagerDemo1.enums.TaskRole;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)

public class TaskResponse {

    @JsonProperty("id")
    int ID;
    String title;
    String description;
    String status;
    String priority;
    LocalDate deadline;

    /* -------- OWNER -------- */
    MemberResponse owner;

    /* -------- MEMBERS -------- */
    List<MemberResponse> members;

    /* -------- SUB TASK -------- */
    @JsonProperty("parentTaskId")
    Integer parentTaskID;
    List<TaskResponse> subTasks;

    /** Present on GET /tasks/invitations: the role the user is invited as. */
    TaskRole invitedAs;

    /** Present on GET /tasks/my: the authenticated user's role on this task. */
    TaskRole myRole;

    /** Present on GET /tasks/{id}: server-side permissions for the authenticated user. */
    TaskActionCapabilities capabilities;
}