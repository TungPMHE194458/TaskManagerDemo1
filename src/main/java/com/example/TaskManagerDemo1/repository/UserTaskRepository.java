package com.example.TaskManagerDemo1.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.TaskManagerDemo1.entity.Tasks;
import com.example.TaskManagerDemo1.entity.UserTask;
import com.example.TaskManagerDemo1.entity.Users;
import com.example.TaskManagerDemo1.enums.MemberStatus;
import com.example.TaskManagerDemo1.enums.TaskRole;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserTaskRepository extends JpaRepository<UserTask, Integer> {
    Optional<UserTask> findFirstByTaskAndUser(Tasks task, Users user);
    List<UserTask> findByTask(Tasks task);
    boolean existsByTaskAndUser(Tasks task, Users user);

    List<UserTask> findByUserAndStatus(Users user, MemberStatus status);

    Optional<UserTask> findFirstByTaskAndUserAndStatus(Tasks task, Users user, MemberStatus status);

    Optional<UserTask> findFirstByUserAndTask(Users user, Tasks task);

    List<UserTask> findByTaskAndRoleAndStatus(Tasks task, TaskRole role, MemberStatus status);

    List<UserTask> findByTaskAndStatus(Tasks task, MemberStatus status);

    List<UserTask> findByUser(Users user);


    boolean existsByTask_IdAndUser_UsernameAndRoleAndStatus(
            int taskId,
            String username,
            TaskRole role,
            MemberStatus status
    );

    @Query(value = "WITH CTE AS (" +
            "SELECT id FROM tasks WHERE id = :taskId " +
            "UNION ALL " +
            "SELECT t.id FROM tasks t INNER JOIN CTE c ON t.parent_id = c.id" +
            ") " +
            "SELECT count(ut.id) FROM user_tasks ut " +
            "JOIN users u ON ut.user_id = u.id " +
            "WHERE ut.task_id IN (SELECT id FROM CTE) " +
            "AND u.username = :username " +
            "AND ut.status = 'ACCEPTED'", nativeQuery = true)
    int countAcceptedMembershipsInDescendants(@Param("taskId") int taskId, @Param("username") String username);

    @Query("select (count(ut) > 0) from UserTask ut where ut.task.id = :taskId and ut.user.username = :username and ut.status = com.example.TaskManagerDemo1.enums.MemberStatus.ACCEPTED")
    boolean existsDirectMember(@Param("taskId") int taskId, @Param("username") String username);

}
