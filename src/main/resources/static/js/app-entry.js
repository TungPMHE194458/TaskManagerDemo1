(function () {
    'use strict';

    window.addEventListener('load', function () {
        TMApp.refreshScopesFromToken();
        if (TMApp.updateVersionUI) TMApp.updateVersionUI();
        if (localStorage.getItem('token')) {
            document.getElementById('display-username').innerText = localStorage.getItem('username') || 'User';
            TMApp.updateNavForRole();
            var start = localStorage.getItem('tm_start_page');
            if (start) localStorage.removeItem('tm_start_page');
            showPage(start || 'dashboard');
        } else {
            showPage('login');
        }
    });
})();
