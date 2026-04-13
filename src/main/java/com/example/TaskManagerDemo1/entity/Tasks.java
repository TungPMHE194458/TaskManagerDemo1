package com.example.TaskManagerDemo1.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Entity
@Getter
@Setter
@FieldDefaults(level = AccessLevel.PRIVATE)
@Table(name = "tasks", indexes = {
        @Index(name = "idx_parent_task", columnList = "parent_id")
})
public class Tasks {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Integer id;

    String title;
    String description;
    String status;
    String priority;
    LocalDate deadline;

    @OneToMany(mappedBy = "task",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<UserTask> userTasks;

    /* ------------ SELF REFERENCE ------------ */

    // Task cha (null nếu là task gốc)
    @ManyToOne
    @JoinColumn(name = "parent_id")
    @JsonIgnore
    Tasks parentTask;

    // Các subtask

    @OneToMany(mappedBy = "parentTask",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    List<Tasks> subTasks;

    @OneToMany(mappedBy = "task",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<TaskMessage> messages;

    @OneToMany(mappedBy = "task",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<TaskFile> files;
}
