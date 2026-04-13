(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.loadMyTasks = async function () {
        TMApp.lastTasksListPage = 'my-tasks';
        var container = document.getElementById('task-list-container');
        container.innerHTML = '<p class="tm-loading">Loading…</p>';
        var res = await TMApp.apiCall('/tasks/my');
        container.innerHTML = '';
        var esc = TMApp.escapeHtml;
        var q = '';
        var qEl = document.getElementById('my-tasks-filter');
        if (qEl) q = qEl.value.trim().toLowerCase();

        if (res && res.result) {
            var rows = res.result;
            if (q) {
                rows = rows.filter(function (t) {
                    var text = [t.title, t.status, t.priority, t.id].join(' ').toLowerCase();
                    return text.indexOf(q) !== -1;
                });
            }

            var priorityWeight = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
            rows.sort(function(a, b) {
                return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
            });

            if (rows.length === 0) {
                container.innerHTML = '<p class="tm-muted">No tasks found.</p>';
                return;
            }

            var ul = document.createElement('ul');
            ul.className = 'tm-task-cards tm-list-bare';
            rows.forEach(function (t) {
                var li = document.createElement('li');
                var canDelete = TMApp.isTaskOwner(t);
                var deleteBtn = canDelete
                    ? '<button type="button" class="tm-btn tm-btn--sm tm-btn--danger" onclick="deleteTask(' +
                      t.id +
                      ')">Delete</button>'
                    : '';
                li.innerHTML =
                    '<div class="tm-task-card">' +
                    '<div class="tm-task-card__body">' +
                    '<div class="tm-task-row__titleline"><strong>' +
                    esc(t.title) +
                    '</strong> ' +
                    TMApp.taskAccessBadgeHtml(t) +
                    '</div>' +
                    '<div class="tm-task-row__meta">Status: ' +
                    esc(t.status) +
                    ' · Priority: ' +
                    esc(t.priority) +
                    '</div>' +
                    TMApp.taskOverviewLineHtml(t) +
                    TMApp.taskProcessHtml(t) +
                    '</div>' +
                    '<div class="tm-task-card__actions">' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--primary" onclick="openDetailFrom(\'my-tasks\',' +
                    t.id +
                    ')">Open</button>' +
                    deleteBtn +
                    '</div></div>';
                ul.appendChild(li);
            });
            container.appendChild(ul);
        }
    };

    TMApp.loadAdminAllTasks = async function () {
        TMApp.lastTasksListPage = 'admin-all-tasks';
        var container = document.getElementById('admin-task-list-container');
        container.innerHTML = '<p class="tm-loading">Loading…</p>';
        var res = await TMApp.apiCall('/tasks');
        container.innerHTML = '';
        var esc = TMApp.escapeHtml;
        var q = '';
        var qEl = document.getElementById('admin-tasks-filter');
        if (qEl) q = qEl.value.trim().toLowerCase();

        if (res && res.code === 200 && res.result) {
            var rows = res.result;
            if (q) {
                rows = rows.filter(function (t) {
                    var owner = t.owner && t.owner.username ? t.owner.username : '';
                    var text = [t.id, t.title, owner, t.status, t.priority].join(' ').toLowerCase();
                    return text.indexOf(q) !== -1;
                });
            }

            var priorityWeight = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
            rows.sort(function(a, b) {
                return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
            });

            if (rows.length === 0) {
                container.innerHTML = '<p class="tm-muted">No tasks in system.</p>';
                return;
            }
            var ul = document.createElement('ul');
            ul.className = 'tm-task-cards tm-list-bare';
            rows.forEach(function (t) {
                var li = document.createElement('li');
                var owner = t.owner ? t.owner.username : '—';
                li.innerHTML =
                    '<div class="tm-task-card">' +
                    '<div class="tm-task-card__body">' +
                    '<div class="tm-task-row__titleline"><span class="tm-muted" style="font-size:0.8rem;">#' +
                    t.id +
                    '</span> <strong>' +
                    esc(t.title) +
                    '</strong></div>' +
                    '<div class="tm-task-row__meta">Owner: ' +
                    esc(owner) +
                    '</div>' +
                    TMApp.taskOverviewLineHtml(t) +
                    TMApp.taskProcessHtml(t) +
                    '</div>' +
                    '<div class="tm-task-card__actions">' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--primary" onclick="openDetailFrom(\'admin-all-tasks\',' +
                    t.id +
                    ')">Open</button>' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--danger" onclick="deleteTask(' +
                    t.id +
                    ')">Delete</button>' +
                    '</div></div>';
                ul.appendChild(li);
            });
            container.appendChild(ul);
        } else {
            container.innerHTML =
                '<p class="tm-muted">' +
                esc(res && res.message ? res.message : 'Could not load tasks (admin only).') +
                '</p>';
        }
    };

    window.showCreateTaskForm = function () {
        var el = document.getElementById('create-task-form');
        if (el) el.classList.remove('is-hidden');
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
        var res = await TMApp.apiCall('/tasks', 'POST', body);
        if (res && res.code === 200) {
            TMApp.showMsg('Task created', 'info');
            var formWrap = document.getElementById('create-task-form');
            if (formWrap) formWrap.classList.add('is-hidden');
            e.target.reset();
            TMApp.loadMyTasks();
            TMApp.loadDashboardData();
        } else {
            TMApp.showMsg(res && res.message ? res.message : 'Create failed');
        }
    };

    window.deleteTask = async function (id) {
        if (!confirm('Delete this task?')) return;
        var res = await TMApp.apiCall('/tasks/' + id, 'DELETE');
        if (res) {
            TMApp.showMsg('Deleted.');
            if (TMApp.lastTasksListPage === 'admin-all-tasks') TMApp.loadAdminAllTasks();
            else TMApp.loadMyTasks();
            TMApp.loadDashboardData();
        }
    };

    window.openDetailFrom = function (listPage, id) {
        TMApp.lastTasksListPage = listPage;
        TMApp.openDetail(id);
    };

    window.goBackFromTaskDetail = function () {
        showPage(TMApp.lastTasksListPage);
    };
})();
