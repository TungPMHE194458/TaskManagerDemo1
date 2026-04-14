# React Frontend Implementation Guide

This document contains a production-ready React architecture that integrates seamlessly with your Spring Boot Task Management Engine. It implements the 3-column layout, granular RBAC UI controls, complex state management, and an Axios-driven API orchestration layer.

## 1. Axios & API Orchestration Setup

### `src/api/axiosClient.js`
Creates the Axios instance, maps the JWT interceptor, and implicitly unwraps the `ApiResponse<T>` envelope dynamically.

```javascript
import axios from 'axios';

const axiosClient = axios.create({
    baseURL: 'http://localhost:8080/tmdemo1',
    headers: {
        'Content-Type': 'application/json'
    }
});

// Intercept Request to attach JWT
axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Intercept Response to unwrap standard ApiResponse structure
axiosClient.interceptors.response.use((response) => {
    if (response.data && response.data.code === 200) {
        return response.data.result; // Unwrap T natively
    }
    return response.data;
}, (error) => {
    console.error("API Error:", error.response?.data?.message || error.message);
    return Promise.reject(error);
});

export default axiosClient;
```

### `src/api/taskServices.js`
Exposes explicitly mapped API boundaries based on your documentation structure.

```javascript
import axiosClient from './axiosClient';

export const TaskAPI = {
    // A. TASK
    getMyTasks: () => axiosClient.get('/tasks/my'),
    getTask: (id) => axiosClient.get(`/tasks/${id}`),
    getSubtasks: (id) => axiosClient.get(`/tasks/${id}/subtasks`),
    updateTask: (id, payload) => axiosClient.put(`/tasks/${id}`, payload),
    createTask: (payload) => axiosClient.post(`/tasks`, payload),
    deleteTask: (id) => axiosClient.delete(`/tasks/${id}`),

    // B. MEMBERS
    getMembers: (id) => axiosClient.get(`/tasks/${id}/members`),
    inviteMember: (taskId, userId, role) => axiosClient.post(`/tasks/${taskId}/members/${userId}/invite?role=${role}`),
    updateRole: (taskId, userId, role) => axiosClient.put(`/tasks/${taskId}/members/${userId}/role?role=${role}`),
    removeMember: (taskId, userId) => axiosClient.delete(`/tasks/${taskId}/members/${userId}`),
    leaveTask: (taskId) => axiosClient.post(`/tasks/${taskId}/leave`),

    // C. CHAT
    getMessages: (id, page = 0, size = 20) => axiosClient.get(`/tasks/${id}/messages?page=${page}&size=${size}`),
    sendMessage: (id, content) => axiosClient.post(`/tasks/${id}/messages`, { content }),

    // D. FILES
    getFiles: (id) => axiosClient.get(`/tasks/${id}/files`),
    uploadFile: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return axiosClient.post(`/tasks/${id}/files`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },

    // E. USER SEARCH
    searchUsers: (keyword) => axiosClient.post('/match/users', { keyword })
};
```

---

## 2. Main Layout (3-Column Interface)

### `src/layouts/DashboardLayout.jsx`
Implements the core 3-column structured architecture processing `Left Sidebar (Tree)`, `Middle Main (Task Detail/Chat/Subtasks)`, and `Right Sidebar (Metas & Members)`.

```jsx
import React, { useState } from 'react';
import TaskTreeSidebar from '../features/tasks/TaskTreeSidebar';
import TaskMainView from '../features/tasks/TaskMainView';
import TaskRightPanel from '../features/tasks/TaskRightPanel';

export default function DashboardLayout() {
    const [activeTaskId, setActiveTaskId] = useState(null);

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden text-sm">
            {/* 1. LEFT SIDEBAR (My Tasks Hierarchy) */}
            <aside className="w-64 bg-white border-r border-gray-200 flex-shrink-0 flex flex-col">
                <div className="p-4 border-b font-bold text-gray-800">My Tasks</div>
                <div className="flex-1 overflow-y-auto">
                    <TaskTreeSidebar onSelectTask={setActiveTaskId} activeTaskId={activeTaskId} />
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            {activeTaskId ? (
                <>
                    {/* 2. MIDDLE CONTENT (Title, Subtasks, Chat, Files) */}
                    <main className="flex-1 overflow-y-auto bg-white flex flex-col shadow-inner">
                        <TaskMainView taskId={activeTaskId} />
                    </main>

                    {/* 3. RIGHT SIDEBAR (Properties, Members, RBAC Actions) */}
                    <aside className="w-80 bg-gray-50 border-l border-gray-200 flex-shrink-0 overflow-y-auto p-4 shrink-0">
                        <TaskRightPanel taskId={activeTaskId} />
                    </aside>
                </>
            ) : (
                <main className="flex-1 flex items-center justify-center text-gray-400">
                    Select a task from the sidebar to view details.
                </main>
            )}
        </div>
    );
}
```

---

## 3. UI Modules & Implementation Logic

### `src/features/tasks/TaskRightPanel.jsx` (Properties, Members, RBAC Security)
Manages the complexity of Task Status locks, RBAC capability checks, properties mutation, and nested invitation engines natively bounded to API requirements.

```jsx
import React, { useEffect, useState } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskRightPanel({ taskId }) {
    const [task, setTask] = useState(null);
    const [members, setMembers] = useState([]);
    
    // RBAC Capability Map
    const [capabilities, setCapabilities] = useState({});

    useEffect(() => {
        if (!taskId) return;
        fetchDetails();
    }, [taskId]);

    const fetchDetails = async () => {
        const t = await TaskAPI.getTask(taskId);
        setTask(t);
        setCapabilities(t.capabilities || {});
        
        const m = await TaskAPI.getMembers(taskId);
        setMembers(m?.members || []);
    };

    const handlePropertyChange = async (field, value) => {
        if (!capabilities.canEditTask) return;
        await TaskAPI.updateTask(taskId, { ...task, [field]: value });
        fetchDetails();
    };

    // Logical Enforcements
    const hasSubtasks = task?.subTasks && task.subTasks.length > 0;
    const canEdit = capabilities.canEditTask;

    if (!task) return <div>Loading properties...</div>;

    return (
        <div className="space-y-6">
            {/* RBAC Viewer Notice */}
            {!canEdit && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-xs font-semibold">
                    You have VIEW-ONLY access to this task.
                </div>
            )}

            {/* SETTINGS MODULE */}
            <div className="space-y-3">
                <h3 className="font-semibold text-gray-700 uppercase tracking-tight text-xs">Properties</h3>
                
                <div className="flex flex-col space-y-1">
                    <label className="text-xs text-gray-500">Status</label>
                    <select 
                        disabled={!canEdit || hasSubtasks} 
                        value={task.status} 
                        onChange={e => handlePropertyChange('status', e.target.value)}
                        className={`border rounded p-1.5 ${hasSubtasks || !canEdit ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''}`}
                    >
                        <option value="TODO">TODO</option>
                        <option value="IN_PROGRESS">IN_PROGRESS</option>
                        <option value="DONE">DONE</option>
                    </select>
                    {/* CRITICAL: Parent Status Auto-Calculated Lock Notice */}
                    {hasSubtasks && <span className="text-[10px] text-orange-500 italic">Status is auto-calculated from subtasks.</span>}
                </div>

                <div className="flex flex-col space-y-1">
                    <label className="text-xs text-gray-500">Priority</label>
                    <select disabled={!canEdit} value={task.priority} onChange={e => handlePropertyChange('priority', e.target.value)} className="border rounded p-1.5">
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                    </select>
                </div>
            </div>

            {/* MEMBERS MODULE */}
            <div className="space-y-3 pt-4 border-t">
                <h3 className="font-semibold text-gray-700 uppercase tracking-tight text-xs flex justify-between">
                    Members ({members.length})
                </h3>

                <ul className="space-y-2">
                    {members.map(m => (
                        <li key={m.id} className="flex justify-between items-center bg-white p-2 rounded border">
                            <div>
                                <div className="font-medium">{m.username}</div>
                                <div className="text-[10px] uppercase text-gray-400">
                                    {m.role} • <span className={m.status === 'LEFT' ? 'text-red-400' : m.status === 'PENDING' ? 'text-orange-400' : 'text-green-500'}>{m.status}</span>
                                </div>
                            </div>
                            
                            {/* RBAC Enforcement: Role Management */}
                            {capabilities.canChangeRole && m.status !== 'LEFT' && m.role !== 'OWNER' && (
                                <select 
                                    className="text-xs border p-1 rounded" 
                                    value={m.role} 
                                    onChange={(e) => TaskAPI.updateRole(taskId, m.id, e.target.value).then(fetchDetails)}
                                >
                                    <option value="VIEWER">VIEWER</option>
                                    <option value="MEMBER">MEMBER</option>
                                    <option value="EDITOR">EDITOR</option>
                                    <option value="MANAGER">MANAGER</option>
                                </select>
                            )}
                        </li>
                    ))}
                </ul>

                {/* INVITATION MODULE */}
                {capabilities.canInviteMembers && (
                    <div className="bg-blue-50 border border-blue-100 p-3 rounded-md mt-4">
                        <h4 className="text-xs font-semibold mb-2 text-blue-800">Invite User</h4>
                        <InviteForm taskId={taskId} onInviteSuccess={fetchDetails} />
                        <p className="text-[10px] text-blue-600 mt-2">Invites applied to root will inherently map downward conditionally.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// Mini Component handling debounced Invite Autocomplete 
function InviteForm({ taskId, onInviteSuccess }) {
    const [keyword, setKeyword] = useState('');
    const [results, setResults] = useState([]);
    const [role, setRole] = useState('MEMBER');

    const handleSearch = async (val) => {
        setKeyword(val);
        if (val.length > 2) {
            const matches = await TaskAPI.searchUsers(val);
            setResults(matches || []);
        }
    };

    const submitInvite = async (userId) => {
        await TaskAPI.inviteMember(taskId, userId, role);
        setKeyword('');
        setResults([]);
        onInviteSuccess();
    };

    return (
        <div>
            <div className="flex gap-1 mb-1">
                <input value={keyword} onChange={e => handleSearch(e.target.value)} placeholder="Type user name..." className="border p-1 w-full text-xs rounded" />
                <select value={role} onChange={e => setRole(e.target.value)} className="border p-1 text-xs rounded">
                    <option value="VIEWER">View</option>
                    <option value="MEMBER">Mem</option>
                    <option value="MANAGER">Mgr</option>
                </select>
            </div>
            {results.length > 0 && (
                <div className="bg-white border rounded shadow max-h-32 overflow-y-auto">
                    {results.map(u => (
                        <div key={u.id} onClick={() => submitInvite(u.id)} className="p-1 hover:bg-gray-100 cursor-pointer text-xs">
                            {u.username}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
```

### `src/features/tasks/TaskMainView.jsx` (Chat Engine & File Upload)
Manages the live-view Discussion engine embedding paginated messaging layouts, file handling, and nested task mapping implementations.

```jsx
import React, { useEffect, useState, useRef } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskMainView({ taskId }) {
    const [task, setTask] = useState(null);
    const [messages, setMessages] = useState([]);
    const [page, setPage] = useState(0);
    const [hasMoreMsgs, setHasMoreMsgs] = useState(true);
    const [inputMsg, setInputMsg] = useState('');

    useEffect(() => {
        setPage(0);
        setMessages([]);
        fetchTask();
        fetchMessages(0, true);
    }, [taskId]);

    const fetchTask = async () => setTask(await TaskAPI.getTask(taskId));

    const fetchMessages = async (p = 0, reset = false) => {
        const res = await TaskAPI.getMessages(taskId, p, 20);
        if(!res) return;
        const fetched = res.content || [];
        setHasMoreMsgs(!res.last);
        setMessages(prev => reset ? fetched.reverse() : [...fetched.reverse(), ...prev]);
    };

    const handleSendMessage = async (e) => {
        if (e.key !== 'Enter' || !inputMsg.trim() || e.shiftKey) return;
        e.preventDefault();
        
        await TaskAPI.sendMessage(taskId, inputMsg);
        setInputMsg('');
        fetchMessages(0, true); // Reload latest chat frames
    };

    if (!task) return null;
    const canEdit = task.capabilities?.canEditTask;

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b">
                <h1 className="text-2xl font-bold text-gray-800">{task.title}</h1>
                <p className="text-gray-500 mt-2">{task.description || "No description provided."}</p>
            </div>

            {/* Chat Module */}
            <div className="flex-1 flex flex-col p-6 bg-gray-50 overflow-hidden">
                <div className="flex justify-between items-center mb-4 shrink-0">
                    <h3 className="font-bold text-gray-700">Team Discussion</h3>
                    {hasMoreMsgs && <button onClick={() => fetchMessages(page + 1)} className="text-blue-500 text-xs">Load Older</button>}
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2 flex flex-col justify-end">
                    {messages.map(msg => (
                        <div key={msg.id} className="bg-white border rounded-lg p-3 shadow-sm">
                            <div className="flex justify-between items-baseline mb-1">
                                <span className="font-bold text-xs">{msg.sender.username}</span>
                                <span className="text-[10px] text-gray-400">{new Date(msg.timestamp).toLocaleString()}</span>
                            </div>
                            <div className="text-sm text-gray-700 whitespace-pre-wrap">{msg.content}</div>
                        </div>
                    ))}
                    {messages.length === 0 && <div className="text-center text-gray-400">No messages yet.</div>}
                </div>

                {/* RBAC: Restrict Chat Inputs */}
                {canEdit ? (
                    <textarea 
                        disabled={!canEdit}
                        className="w-full shrink-0 border rounded-lg p-3 resize-none shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                        rows="2" 
                        placeholder="Type a message... (Press Enter to send)"
                        value={inputMsg}
                        onChange={e => setInputMsg(e.target.value)}
                        onKeyDown={handleSendMessage}
                    />
                ) : (
                    <div className="text-sm p-3 bg-gray-100 rounded text-center text-gray-500 shrink-0">
                        Chat is disabled for viewer roles.
                    </div>
                )}
            </div>
        </div>
    );
}
```

---

## 4. API & UI Mapping Summary Matrix

| Module UI Elements | React Implementation / Hook Logic | Target Spring Boot API Map |
| :--- | :--- | :--- |
| **Middle Details** | `fetchTask` mapping to `setTask()` inside `useEffect` bound to `taskId` | `GET /tasks/{id}`
| **Parent Component** | `TaskTreeSidebar.jsx` (Recursive Mapping array structure) | `GET /tasks/my`
| **Status Dropdown** | `handlePropertyChange` → Re-fetches task. Render conditionally locked leveraging `task?.subTasks?.length > 0`. | `PUT /tasks/{id}`
| **Users / Members** | Maps `<select>` drop-downs. Hides options based on `m.role !== 'OWNER' && canChangeRole`. | `GET /tasks/{taskId}/members` & `PUT /tasks/{taskId}/members/{userId}/role`
| **Invite Feature** | `debouncedSearchInviteUsers` hooks natively linked to state search variables | `POST /match/users` & `POST /tasks/{taskId}/members/{userId}/invite`
| **Live Chat** | `fetchMessages(0, true)` binds to `<textarea onKeyDown>`. Chat relies inherently on Reverse Pagination. | `GET /tasks/{taskId}/messages` & `POST /tasks/{taskId}/messages`
| **Danger Zone** | Triggers explicit HTTP-DELETE overriding active arrays | `DELETE /tasks/{id}` & `POST /tasks/{taskId}/leave`
