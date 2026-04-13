(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.loadDashboardData = async function () {
        var res = await TMApp.apiCall('/tasks/my');
        var invites = await TMApp.apiCall('/tasks/invitations');
        var esc = TMApp.escapeHtml;
        var q = '';
        var qEl = document.getElementById('dashboard-tasks-filter');
        if (qEl) q = qEl.value.trim().toLowerCase();

        if (res && res.result) {
            TMApp.taskDataCache = res.result;
            document.getElementById('stat-total').innerText = TMApp.taskDataCache.length;
            document.getElementById('stat-done').innerText = TMApp.taskDataCache.filter(function (t) {
                return t.status === 'DONE';
            }).length;
            document.getElementById('stat-progress').innerText = TMApp.taskDataCache.filter(function (t) {
                return t.status === 'IN_PROGRESS';
            }).length;

            var list = document.getElementById('dashboard-list');
            list.innerHTML = '';
            var rows = TMApp.taskDataCache;
            if (q) {
                rows = rows.filter(function (t) {
                    var text = [t.id, t.title, t.status, t.priority].join(' ').toLowerCase();
                    return text.indexOf(q) !== -1;
                });
            }
            rows.slice(0, 5).forEach(function (t) {
                list.innerHTML +=
                    '<li><div class="tm-task-card">' +
                    '<div class="tm-task-card__body">' +
                    '<div class="tm-task-row__titleline"><strong>' +
                    esc(t.title) +
                    '</strong> ' +
                    TMApp.taskAccessBadgeHtml(t) +
                    '<div class="tm-task-row__meta">Status: ' +
                    esc(t.status) +
                    '</div></div>' +
                    TMApp.taskOverviewLineHtml(t) +
                    TMApp.taskProcessHtml(t) +
                    '</div>' +
                    '<div class="tm-task-card__actions">' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--primary" onclick="openDetailFrom(\'dashboard\',' +
                    t.id +
                    ')">Open</button></div></div></li>';
            });
            if (rows.length === 0) {
                list.innerHTML = '<li class="tm-muted">No tasks match your filter.</li>';
            }
        }

        if (invites && invites.result) {
            document.getElementById('stat-invite').innerText = invites.result.length;
            document.getElementById('invite-count').innerText = invites.result.length;
        }
    };
})();
