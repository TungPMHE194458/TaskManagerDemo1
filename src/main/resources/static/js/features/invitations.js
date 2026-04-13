(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.loadInvitations = async function () {
        var res = await TMApp.apiCall('/tasks/invitations');
        var div = document.getElementById('invitation-list');
        div.innerHTML = '';
        var esc = TMApp.escapeHtml;
        var q = '';
        var qEl = document.getElementById('invitations-filter');
        if (qEl) q = qEl.value.trim().toLowerCase();

        if (res && res.result && res.result.length > 0) {
            var rows = res.result;
            if (q) {
                rows = rows.filter(function (t) {
                    var owner = t.owner && t.owner.username ? t.owner.username : '';
                    var text = [t.id, t.title, owner].join(' ').toLowerCase();
                    return text.indexOf(q) !== -1;
                });
            }
            if (rows.length === 0) {
                div.innerHTML = '<p class="tm-muted">No invitations match your filter.</p>';
                return;
            }
            rows.forEach(function (t) {
                div.innerHTML +=
                    '<div class="tm-task-card">' +
                    '<div class="tm-task-card__body">' +
                    '<strong>' +
                    esc(t.title) +
                    '</strong>' +
                    '<p class="tm-muted" style="margin:0.25rem 0 0;">Invited as <span class="tm-chip tm-chip--sm">' + esc(t.invitedAs || 'Member') + '</span></p>' +
                    '<p class="tm-muted" style="margin:0.15rem 0 0;">By <b>' +
                    esc(t.owner ? t.owner.username : '?') +
                    '</b></p></div>' +
                    '<div class="tm-task-card__actions">' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--primary" onclick="respondInvite(' +
                    t.id +
                    ', \'accept\')">Accept</button>' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--ghost" onclick="respondInvite(' +
                    t.id +
                    ', \'reject\')">Reject</button>' +
                    '</div></div>';
            });
        } else {
            div.innerHTML = '<p class="tm-muted">No invitations.</p>';
        }
    };

    window.respondInvite = async function (tid, action) {
        await TMApp.apiCall('/tasks/' + tid + '/' + action, 'POST');
        TMApp.loadInvitations();
        TMApp.loadDashboardData();
    };
})();
