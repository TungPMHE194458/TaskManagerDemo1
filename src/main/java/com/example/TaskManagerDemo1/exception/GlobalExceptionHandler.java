package com.example.TaskManagerDemo1.exception;

import com.example.TaskManagerDemo1.dto.response.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

@ControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex) {
        log.warn("Application logic error: {}", ex.getErrorCode().getMessage());
        return ResponseEntity
                .status(ex.getErrorCode().getCode())
                .body(ApiResponse.<Void>builder()
                        .code(ex.getErrorCode().getCode())
                        .message(ex.getErrorCode().getMessage())
                        .build());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneralException(Exception ex) {
        log.error("Internal server error: ", ex);
        return ResponseEntity
                .status(500)
                .body(ApiResponse.<Void>builder()
                        .code(1005)
                        .message("Internal Error: " + ex.toString() + " | " + ex.getMessage())
                        .build());
    }
}
