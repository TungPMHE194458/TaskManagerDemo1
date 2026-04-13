package com.example.TaskManagerDemo1.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import java.util.Set;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Table(name = "users")
public class Users {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Integer id;
    String username;
    String password;
    String firstName;
    String lastName;
    Set<String> roles;

    /* -------- TASKS -------- */
    @OneToMany(mappedBy = "user",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<UserTask> userTasks;

    @OneToMany(mappedBy = "sender",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<TaskMessage> messages;

    @OneToMany(mappedBy = "uploader",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<TaskFile> files;

    @OneToMany(mappedBy = "user",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    @JsonIgnore
    Set<Notification> notifications;
}
