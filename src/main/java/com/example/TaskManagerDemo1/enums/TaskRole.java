package com.example.TaskManagerDemo1.enums;

public enum TaskRole {
    OWNER,
    MANAGER,
    EDITOR,
    MEMBER,
    VIEWER;

    public boolean isHigherThan(TaskRole other) {
        return this.ordinal() < other.ordinal();
    }
}
