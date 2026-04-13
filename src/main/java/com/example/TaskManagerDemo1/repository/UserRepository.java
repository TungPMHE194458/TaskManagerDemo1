package com.example.TaskManagerDemo1.repository;

import com.example.TaskManagerDemo1.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<Users,Integer> {
    Optional<Users> findByUsername(String username);
    boolean existsByUsername(String username);
    Optional<Users> findById(int id);
    List<Users> findByUsernameContainingIgnoreCase(String keyword);
}
