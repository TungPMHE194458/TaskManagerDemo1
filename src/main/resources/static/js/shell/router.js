(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.setActiveNav = function (pageId) {
        document.querySelectorAll('.tm-nav-item[data-nav-page]').forEach(function (btn) {
            var id = btn.getAttribute('data-nav-page');
            var on = id === pageId;
            btn.classList.toggle('is-active', on);
            if (on) btn.setAttribute('aria-current', 'page');
            else btn.removeAttribute('aria-current');
        });
    };

    var PARTIAL_FILES = {
        login: 'login.html',
        register: 'register.html',
        dashboard: 'dashboard.html',
        'my-tasks': 'my-tasks.html',
        'task-detail': 'task-detail.html',
        invitations: 'invitations.html',
        account: 'account.html',
        notifications: 'notifications.html',
        'admin-all-tasks': 'admin-all-tasks.html',
        'admin-users': 'admin-users.html'
    };

    var ADMIN_PAGE_IDS = new Set(['admin-all-tasks', 'admin-users']);

    window.showPage = async function (pageId) {
        if (ADMIN_PAGE_IDS.has(pageId) && !TMApp.isAdmin()) {
            TMApp.showMsg('This page is for administrators only.');
            pageId = 'dashboard';
        }

        var file = PARTIAL_FILES[pageId];
        if (!file) {
            console.error('Unknown page:', pageId);
            return;
        }

        var nav = document.getElementById('nav-section');
        var app = document.getElementById('tm-app-root');
        if (pageId === 'login' || pageId === 'register') {
            nav.style.display = 'none';
            if (app) app.classList.add('tm-auth');
        } else {
            nav.style.display = 'flex';
            if (app) app.classList.remove('tm-auth');
            TMApp.updateNavForRole();
            TMApp.setActiveNav(pageId);
        }

        var outlet = document.getElementById('page-outlet');
        outlet.innerHTML = '<p class="tm-loading">Loading…</p>';

        try {
            var root =
                typeof TMApp.getStaticBase === 'function' ? TMApp.getStaticBase() : '/tmdemo1';
            var partialUrl = window.location.origin + root + '/partials/' + file;
            var res = await fetch(partialUrl);
            if (!res.ok) throw new Error(res.statusText);
            var buf = await res.arrayBuffer();
            outlet.innerHTML = new TextDecoder('utf-8').decode(buf);
        } catch (err) {
            console.error(err);
            outlet.innerHTML = '<p class="tm-muted">Could not load this screen.</p>';
            return;
        }

        TMApp.clearMsg();

        if (pageId === 'dashboard') TMApp.loadDashboardData();
        if (pageId === 'my-tasks') TMApp.loadMyTasks();
        if (pageId === 'invitations') TMApp.loadInvitations();
        if (pageId === 'account' && typeof TMApp.loadAccount === 'function') TMApp.loadAccount();
        if (pageId === 'notifications') TMApp.loadNotifications();
        if (pageId === 'admin-users') TMApp.loadUsers();
        if (pageId === 'admin-all-tasks') TMApp.loadAdminAllTasks();
    };
})();
