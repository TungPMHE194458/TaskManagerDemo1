(function () {
    'use strict';
    window.TMApp = window.TMApp || {};
    TMApp.currentTaskId = null;
    TMApp.taskDataCache = [];
    TMApp.editingSubTaskId = null;
    TMApp.lastTasksListPage = 'my-tasks';
    TMApp.version = 3;

    TMApp.updateVersionUI = function() {
        var el = document.getElementById('app-version-label');
        if (el) el.innerText = TMApp.version;
    };

    TMApp.getToken = function() {
        return localStorage.getItem('token');
    };

    TMApp.getCurrentUserId = function() {
        const token = TMApp.getToken();
        if (!token) return null;
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload).user_id; // Matches AuthenticationService claim
        } catch (e) {
            return null;
        }
    };

    TMApp.getCurrentTaskId = function() {
        return TMApp.currentTaskId;
    };

    TMApp.escapeHTML = function(str) {
        if (!str) return '';
        var el = document.createElement('div');
        el.innerText = str;
        return el.innerHTML;
    };
})();
