package com.example.TaskManagerDemo1.repository;

import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Tasks, Integer> {
    void deleteByParentTask(Tasks parent);
    List<Tasks> findAllByParentTask(Tasks parent);

    @Query(value = "WITH CTE AS (" +
            "SELECT id FROM tasks WHERE id = :taskId " +
            "UNION ALL " +
            "SELECT t.id FROM tasks t INNER JOIN CTE c ON t.parent_id = c.id" +
            ") " +
            "SELECT id FROM CTE", nativeQuery = true)
    List<Integer> findAllDescendantIds(@Param("taskId") int taskId);
}
