(function () {
    'use strict';

    const metaCtx = document.querySelector('meta[name="api-context"]');
    const API_BASE = window.location.origin + (metaCtx ? metaCtx.getAttribute('content') : '/tmdemo1');

    const PARTIAL_FILES = {
        login: 'login.html',
        register: 'register.html',
        dashboard: 'dashboard.html',
        'my-tasks': 'my-tasks.html',
        'task-detail': 'task-detail.html',
        invitations: 'invitations.html',
        'admin-all-tasks': 'admin-all-tasks.html',
        'admin-users': 'admin-users.html'
    };

    const ADMIN_PAGE_IDS = new Set(['admin-all-tasks', 'admin-users']);

    let token = localStorage.getItem('token');
    let currentTaskId = null;
    let taskDataCache = [];
    let editingSubTaskId = null;
    let lastTasksListPage = 'my-tasks';

    function parseJwtPayload(jwt) {
        if (!jwt || typeof jwt !== 'string') return {};
        try {
            const part = jwt.split('.')[1];
            if (!part) return {};
            const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
            const pad = b64.length % 4;
            const padded = pad ? b64 + '='.repeat(4 - pad) : b64;
            const json = decodeURIComponent(
                atob(padded)
                    .split('')
                    .map(function (c) {
                        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                    })
                    .join('')
            );
            return JSON.parse(json);
        } catch (e) {
            return {};
        }
    }

    function scopesFromToken(jwt) {
        const p = parseJwtPayload(jwt);
        const scope = p.scope;
        if (scope == null) return [];
        if (Array.isArray(scope)) return scope.map(String);
        return String(scope).trim().split(/\s+/).filter(Boolean);
    }

    function isAdmin() {
        if (!token) return false;
        return scopesFromToken(token).indexOf('ADMIN') !== -1;
    }

    function refreshScopesFromToken() {
        token = localStorage.getItem('token');
        if (!token) {
            localStorage.removeItem('tokenScopes');
            return;
        }
        localStorage.setItem('tokenScopes', scopesFromToken(token).join(' '));
    }

    function updateNavForRole() {
        var admin = isAdmin();
        document.querySelectorAll('[data-require-role="admin"]').forEach(function (el) {
            el.style.display = admin ? 'inline-block' : 'none';
        });
        var roleEl = document.getElementById('display-role');
        if (roleEl) roleEl.textContent = admin ? 'Admin' : 'User';
    }

    window.showPage = async function (pageId) {
        if (ADMIN_PAGE_IDS.has(pageId) && !isAdmin()) {
            showMsg('This page is for administrators only.');
            pageId = 'dashboard';
        }

        var file = PARTIAL_FILES[pageId];
        if (!file) {
            console.error('Unknown page:', pageId);
            return;
        }

        var nav = document.getElementById('nav-section');
        if (pageId === 'login' || pageId === 'register') {
            nav.style.display = 'none';
        } else {
            nav.style.display = 'block';
            updateNavForRole();
        }

        var outlet = document.getElementById('page-outlet');
        outlet.innerHTML = '<p>Loading…</p>';

        try {
            var res = await fetch('partials/' + file);
            if (!res.ok) throw new Error(res.statusText);
            outlet.innerHTML = await res.text();
        } catch (err) {
            console.error(err);
            outlet.innerHTML = '<p>Could not load this screen.</p>';
            return;
        }

        clearMsg();

        if (pageId === 'dashboard') loadDashboardData();
        if (pageId === 'my-tasks') loadMyTasks();
        if (pageId === 'invitations') loadInvitations();
        if (pageId === 'admin-users') loadUsers();
        if (pageId === 'admin-all-tasks') loadAdminAllTasks();
    };

    function showMsg(msg) {
        var el = document.getElementById('notification-area');
        if (!el) return;
        el.innerText = msg;
        setTimeout(function () {
            el.innerText = '';
        }, 4000);
    }

    function clearMsg() {
        var el = document.getElementById('notification-area');
        if (el) el.innerText = '';
    }

    async function apiCall(endpoint, method, body) {
        method = method || 'GET';
        var headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = 'Bearer ' + token;

        var options = { method: method, headers: headers };
        if (body != null) options.body = JSON.stringify(body);

        try {
            var res = await fetch(API_BASE + endpoint, options);
            var data = await res.json();
            return data;
        } catch (err) {
            console.error(err);
            showMsg('Network error');
            return null;
        }
    }

    window.handleLogin = async function (e) {
        e.preventDefault();
        var un = document.getElementById('login-user').value;
        var pw = document.getElementById('login-pass').value;

        var res = await apiCall('/auth/log-in', 'POST', { username: un, password: pw });
        if (res && res.code === 200) {
            token = res.result;
            localStorage.setItem('token', token);
            localStorage.setItem('username', un);
            refreshScopesFromToken();
            document.getElementById('display-username').innerText = un;
            updateNavForRole();
            await showPage('dashboard');
        } else {
            showMsg(res ? res.message : 'Login failed');
        }
    };

    window.handleRegister = async function (e) {
        e.preventDefault();
        var body = {
            username: document.getElementById('reg-user').value,
            password: document.getElementById('reg-pass').value,
            firstName: document.getElementById('reg-first').value,
            lastName: document.getElementById('reg-last').value
        };
        var res = await apiCall('/users', 'POST', body);
        if (res && res.code === 200) {
            alert('Registered successfully. Please log in.');
            await showPage('login');
        } else {
            showMsg('Register failed: ' + (res && res.message ? res.message : 'Unknown'));
        }
    };

    window.logout = function () {
        token = null;
        localStorage.clear();
        updateNavForRole();
        showPage('login');
    };

    async function loadDashboardData() {
        var res = await apiCall('/tasks/my');
        var invites = await apiCall('/tasks/invitations');

        if (res && res.result) {
            taskDataCache = res.result;
            document.getElementById('stat-total').innerText = taskDataCache.length;
            document.getElementById('stat-done').innerText = taskDataCache.filter(function (t) {
                return t.status === 'DONE';
            }).length;
            document.getElementById('stat-progress').innerText = taskDataCache.filter(function (t) {
                return t.status === 'IN_PROGRESS';
            }).length;

            var list = document.getElementById('dashboard-list');
            list.innerHTML = '';
            taskDataCache.slice(0, 5).forEach(function (t) {
                list.innerHTML +=
                    '<li><b>' +
                    escapeHtml(t.title) +
                    '</b> [' +
                    escapeHtml(t.status) +
                    '] — <button type="button" onclick="openDetailFrom(\'dashboard\',' +
                    t.id +
                    ')">View</button></li>';
            });
        }

        if (invites && invites.result) {
            document.getElementById('stat-invite').innerText = invites.result.length;
            document.getElementById('invite-count').innerText = invites.result.length;
        }
    }

    function escapeHtml(s) {
        if (s == null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function loadMyTasks() {
        lastTasksListPage = 'my-tasks';
        var container = document.getElementById('task-list-container');
        container.innerText = 'Loading…';
        var res = await apiCall('/tasks/my');
        container.innerHTML = '';

        if (res && res.result) {
            if (res.result.length === 0) container.innerHTML = 'No tasks found.';

            var ul = document.createElement('ul');
            res.result.forEach(function (t) {
                var li = document.createElement('li');
                li.innerHTML =
                    '<strong>' +
                    escapeHtml(t.title) +
                    '</strong><br> Status: ' +
                    escapeHtml(t.status) +
                    ' | Priority: ' +
                    escapeHtml(t.priority) +
                    '<br> <button type="button" onclick="openDetailFrom(\'my-tasks\',' +
                    t.id +
                    ')">Details</button> <button type="button" onclick="deleteTask(' +
                    t.id +
                    ')">Delete</button><hr>';
                ul.appendChild(li);
            });
            container.appendChild(ul);
        }
    }

    async function loadAdminAllTasks() {
        lastTasksListPage = 'admin-all-tasks';
        var container = document.getElementById('admin-task-list-container');
        container.innerText = 'Loading…';
        var res = await apiCall('/tasks');
        container.innerHTML = '';

        if (res && res.code === 200 && res.result) {
            if (res.result.length === 0) {
                container.innerHTML = '<p>No tasks in system.</p>';
                return;
            }
            var ul = document.createElement('ul');
            res.result.forEach(function (t) {
                var li = document.createElement('li');
                var owner = t.owner ? t.owner.username : '—';
                li.innerHTML =
                    '<b>#' +
                    t.id +
                    '</b> ' +
                    escapeHtml(t.title) +
                    ' — owner: ' +
                    escapeHtml(owner) +
                    ' <button type="button" onclick="openDetailFrom(\'admin-all-tasks\',' +
                    t.id +
                    ')">Open</button> <button type="button" onclick="deleteTask(' +
                    t.id +
                    ')">Delete</button>';
                ul.appendChild(li);
            });
            container.appendChild(ul);
        } else {
            container.innerHTML =
                '<p>' + escapeHtml(res && res.message ? res.message : 'Could not load tasks (admin only).') + '</p>';
        }
    }

    async function loadSubTasks(taskId) {
        var res = await apiCall('/tasks/' + taskId + '/subtasks');
        var ul = document.getElementById('subtask-list');
        ul.innerHTML = '';

        if (res && res.result && res.result.length > 0) {
            var listPage = lastTasksListPage;
            res.result.forEach(function (t) {
                ul.innerHTML +=
                    '<li style="margin-left:20px;"><b>' +
                    escapeHtml(t.title) +
                    '</b> | ' +
                    escapeHtml(t.status) +
                    ' | ' +
                    escapeHtml(t.priority) +
                    ' | ' +
                    (t.deadline || 'No deadline') +
                    '<br><button type="button" onclick="openDetailFrom(\'' +
                    listPage +
                    '\',' +
                    t.id +
                    ')">View</button> <button type="button" onclick="showEditSubTask(' +
                    t.id +
                    ')">Edit</button> <button type="button" onclick="deleteSubTask(' +
                    t.id +
                    ')">Delete</button></li>';
            });
        } else {
            ul.innerHTML = '<li>No subtasks</li>';
        }
    }

    window.showCreateSubTaskForm = function () {
        document.getElementById('create-subtask-form').style.display = 'block';
    };

    window.showCreateTaskForm = function () {
        document.getElementById('create-task-form').style.display = 'block';
    };

    window.handleCreateTask = async function (e) {
        e.preventDefault();
        var body = {
            title: document.getElementById('new-title').value,
            description: document.getElementById('new-desc').value,
            status: document.getElementById('new-status').value,
            priority: document.getElementById('new-priority').value,
            deadline: document.getElementById('new-deadline').value || null
        };
        var res = await apiCall('/tasks', 'POST', body);
        if (res && res.code === 200) {
            showMsg('Task created');
            document.getElementById('create-task-form').style.display = 'none';
            e.target.reset();
            loadMyTasks();
            loadDashboardData();
        } else {
            showMsg(res && res.message ? res.message : 'Create failed');
        }
    };

    window.handleCreateSubTask = async function (e) {
        e.preventDefault();
        var body = {
            title: document.getElementById('sub-title').value,
            description: document.getElementById('sub-desc').value,
            status: document.getElementById('sub-status').value,
            priority: document.getElementById('sub-priority').value,
            deadline: document.getElementById('sub-deadline').value || null,
            parentTaskId: currentTaskId
        };
        var res = await apiCall('/tasks', 'POST', body);
        if (res && res.code === 200) {
            showMsg('Sub task created');
            e.target.reset();
            document.getElementById('create-subtask-form').style.display = 'none';
            loadSubTasks(currentTaskId);
        } else {
            showMsg(res && res.message ? res.message : 'Create sub task failed');
        }
    };

    window.deleteTask = async function (id) {
        if (!confirm('Delete this task?')) return;
        var res = await apiCall('/tasks/' + id, 'DELETE');
        if (res) {
            showMsg('Deleted.');
            if (lastTasksListPage === 'admin-all-tasks') loadAdminAllTasks();
            else loadMyTasks();
            loadDashboardData();
        }
    };

    window.openDetailFrom = function (listPage, id) {
        lastTasksListPage = listPage;
        openDetail(id);
    };

    window.goBackFromTaskDetail = function () {
        showPage(lastTasksListPage);
    };

    async function openDetail(id) {
        currentTaskId = id;
        await showPage('task-detail');
        var res = await apiCall('/tasks/' + id);
        if (res && res.result) {
            var t = res.result;
            document.getElementById('detail-title').innerText = t.title;
            document.getElementById('detail-id').innerText = t.id;
            document.getElementById('detail-status').innerText = t.status;
            document.getElementById('detail-priority').innerText = t.priority;
            document.getElementById('detail-deadline').innerText = t.deadline;
            document.getElementById('detail-desc').innerText = t.description;
            document.getElementById('detail-owner').innerText = t.owner ? t.owner.username : 'N/A';

            var memList = document.getElementById('detail-members');
            memList.innerHTML = '';
            if (t.members) {
                t.members.forEach(function (m) {
                    memList.innerHTML +=
                        '<li>' + escapeHtml(m.username) + ' (' + escapeHtml(m.fullName) + ')</li>';
                });
            }

            var kw = document.getElementById('invite-keyword');
            if (kw) kw.value = '';
            clearInviteUserSelect();
            loadSubTasks(id);
        }
    }

    window.enableEditMode = function () {
        var form = document.getElementById('edit-task-form');
        form.style.display = 'block';
        document.getElementById('edit-title').value = document.getElementById('detail-title').innerText;
        document.getElementById('edit-desc').value = document.getElementById('detail-desc').innerText;
        document.getElementById('edit-status').value = document.getElementById('detail-status').innerText;
        document.getElementById('edit-priority').value = document.getElementById('detail-priority').innerText;
        document.getElementById('edit-deadline').value = document.getElementById('detail-deadline').innerText;
    };

    window.handleUpdateTask = async function (e) {
        e.preventDefault();
        var body = {
            title: document.getElementById('edit-title').value,
            description: document.getElementById('edit-desc').value,
            status: document.getElementById('edit-status').value,
            priority: document.getElementById('edit-priority').value,
            deadline: document.getElementById('edit-deadline').value || null
        };
        var res = await apiCall('/tasks/' + currentTaskId, 'PUT', body);
        if (res && res.code === 200) {
            alert('Updated');
            document.getElementById('edit-task-form').style.display = 'none';
            openDetail(currentTaskId);
        } else {
            showMsg(res && res.message ? res.message : 'Update failed');
        }
    };

    window.handleDeleteTask = async function () {
        if (!confirm('Delete this task?')) return;
        await apiCall('/tasks/' + currentTaskId, 'DELETE');
        showPage(lastTasksListPage);
    };

    function clearInviteUserSelect() {
        var sel = document.getElementById('invite-user-select');
        if (!sel) return;
        sel.innerHTML = '<option value="">— search to pick a user —</option>';
    }

    window.searchUsersForInvite = async function () {
        var keyword = document.getElementById('invite-keyword').value.trim();
        var sel = document.getElementById('invite-user-select');
        sel.innerHTML = '';
        if (keyword.length < 2) {
            showMsg('Keyword must be at least 2 characters.');
            return;
        }
        var res = await apiCall('/match/users', 'POST', { keyword: keyword });
        if (res && res.code === 200 && Array.isArray(res.result)) {
            if (res.result.length === 0) {
                sel.innerHTML = '<option value="">No matches</option>';
                return;
            }
            res.result.forEach(function (u) {
                var label = (u.username + ' (' + (u.fullName || '') + ')').trim();
                sel.innerHTML += '<option value="' + u.id + '">' + escapeHtml(label) + '</option>';
            });
        } else {
            showMsg(res && res.message ? res.message : 'User search failed');
            clearInviteUserSelect();
        }
    };

    window.handleInviteMember = async function () {
        var uid = document.getElementById('invite-user-select').value;
        if (!uid) {
            showMsg('Search and select a user first.');
            return;
        }
        var res = await apiCall('/tasks/' + currentTaskId + '/members/' + uid + '/invite', 'POST');
        if (res && res.code === 200) {
            alert('Invited');
        } else {
            alert(res && res.message ? res.message : 'Invite failed');
        }
    };

    async function loadInvitations() {
        var res = await apiCall('/tasks/invitations');
        var div = document.getElementById('invitation-list');
        div.innerHTML = '';

        if (res && res.result && res.result.length > 0) {
            res.result.forEach(function (t) {
                div.innerHTML +=
                    '<div style="border:1px solid black; margin:5px; padding:5px;"><h3>' +
                    escapeHtml(t.title) +
                    '</h3><p>From: ' +
                    escapeHtml(t.owner ? t.owner.username : '?') +
                    '</p><button type="button" onclick="respondInvite(' +
                    t.id +
                    ', \'accept\')">Accept</button> <button type="button" onclick="respondInvite(' +
                    t.id +
                    ', \'reject\')">Reject</button></div>';
            });
        } else {
            div.innerHTML = '<p>No invitations.</p>';
        }
    }

    window.respondInvite = async function (tid, action) {
        await apiCall('/tasks/' + tid + '/' + action, 'POST');
        loadInvitations();
        loadDashboardData();
    };

    window.showEditSubTask = async function (id) {
        var res = await apiCall('/tasks/' + id);
        if (!res || !res.result) return;
        var t = res.result;
        editingSubTaskId = id;
        document.getElementById('edit-sub-title').value = t.title;
        document.getElementById('edit-sub-desc').value = t.description;
        document.getElementById('edit-sub-status').value = t.status;
        document.getElementById('edit-sub-priority').value = t.priority;
        document.getElementById('edit-sub-deadline').value = t.deadline || '';
        document.getElementById('edit-subtask-form').style.display = 'block';
    };

    window.handleUpdateSubTask = async function (e) {
        e.preventDefault();
        var body = {
            title: document.getElementById('edit-sub-title').value,
            description: document.getElementById('edit-sub-desc').value,
            status: document.getElementById('edit-sub-status').value,
            priority: document.getElementById('edit-sub-priority').value,
            deadline: document.getElementById('edit-sub-deadline').value || null
        };
        var res = await apiCall('/tasks/' + editingSubTaskId, 'PUT', body);
        if (res && res.code === 200) {
            showMsg('Sub task updated');
            document.getElementById('edit-subtask-form').style.display = 'none';
            loadSubTasks(currentTaskId);
        } else {
            showMsg(res && res.message ? res.message : 'Update failed');
        }
    };

    window.deleteSubTask = async function (id) {
        if (!confirm('Delete this sub task?')) return;
        await apiCall('/tasks/' + id, 'DELETE');
        loadSubTasks(currentTaskId);
    };

    async function loadUsers() {
        var res = await apiCall('/users');
        var list = document.getElementById('user-list');
        list.innerHTML = '';
        if (res && res.result) {
            res.result.forEach(function (u) {
                list.innerHTML +=
                    '<li>' +
                    escapeHtml(u.username) +
                    ' (' +
                    escapeHtml(u.firstName) +
                    ' ' +
                    escapeHtml(u.lastName) +
                    ') <button type="button" onclick="deleteUser(' +
                    u.id +
                    ')">Delete</button></li>';
            });
        }
    }

    window.handleCreateUser = async function (e) {
        e.preventDefault();
        var body = {
            username: document.getElementById('add-u-name').value,
            password: document.getElementById('add-u-pass').value,
            firstName: document.getElementById('add-u-first').value,
            lastName: document.getElementById('add-u-last').value
        };
        var res = await apiCall('/users', 'POST', body);
        if (res && res.code === 200) {
            showMsg('User added');
            e.target.reset();
            loadUsers();
        } else {
            showMsg(res && res.message ? res.message : 'Add user failed');
        }
    };

    window.deleteUser = async function (id) {
        if (!confirm('Delete user?')) return;
        await apiCall('/users/' + id, 'DELETE');
        loadUsers();
    };

    window.addEventListener('load', function () {
        refreshScopesFromToken();
        if (token) {
            document.getElementById('display-username').innerText = localStorage.getItem('username') || 'User';
            updateNavForRole();
            showPage('dashboard');
        } else {
            showPage('login');
        }
    });
})();
