import axiosClient from './axiosClient';

export const TaskAPI = {
    getMyTasks: () => axiosClient.get('/tasks/my'),
    getTask: (id) => axiosClient.get(`/tasks/${id}`),
    getSubtasks: (id) => axiosClient.get(`/tasks/${id}/subtasks`),
    updateTask: (id, payload) => axiosClient.put(`/tasks/${id}`, payload),
    createTask: (payload) => axiosClient.post(`/tasks`, payload),
    deleteTask: (id) => axiosClient.delete(`/tasks/${id}`),
    getMembers: (id) => axiosClient.get(`/tasks/${id}/members`),
    inviteMember: (taskId, userId, role) => axiosClient.post(`/tasks/${taskId}/members/${userId}/invite?role=${role}`),
    updateRole: (taskId, userId, role) => axiosClient.put(`/tasks/${taskId}/members/${userId}/role?role=${role}`),
    removeMember: (taskId, userId) => axiosClient.delete(`/tasks/${taskId}/members/${userId}`),
    leaveTask: (taskId) => axiosClient.post(`/tasks/${taskId}/leave`),
    getMessages: (id, page = 0, size = 20) => axiosClient.get(`/tasks/${id}/messages?page=${page}&size=${size}`),
    sendMessage: (id, content) => axiosClient.post(`/tasks/${id}/messages`, { content }),
    deleteMessage: (taskId, messageId) => axiosClient.delete(`/tasks/${taskId}/messages/${messageId}`),
    getFiles: (id) => axiosClient.get(`/tasks/${id}/files`),
    downloadFile: (taskId, fileId) => axiosClient.get(`/tasks/${taskId}/files/${fileId}`, { responseType: 'blob' }),
    uploadFile: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return axiosClient.post(`/tasks/${id}/files`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    deleteFile: (taskId, fileId) => axiosClient.delete(`/tasks/${taskId}/files/${fileId}`),
    searchUsers: (keyword) => axiosClient.post('/match/users', { keyword }),
    getInvitations: () => axiosClient.get('/tasks/invitations'),
    respondInvitation: (taskId, action) => axiosClient.post(`/tasks/${taskId}/${action}`),
    getProfile: () => axiosClient.get('/users/me'),
    updateProfile: (payload) => axiosClient.put('/users/me', payload),
    // Admin 
    getAllUsers: () => axiosClient.get('/users'),
    addUser: (payload) => axiosClient.post('/users', payload),
    updateUser: (id, payload) => axiosClient.put(`/users/${id}`, payload),
    deleteUser: (id) => axiosClient.delete(`/users/${id}`),
    getAllTasks: () => axiosClient.get('/tasks')
};
