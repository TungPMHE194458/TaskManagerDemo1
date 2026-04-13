(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    window.handleLogin = async function (e) {
        e.preventDefault();
        var un = document.getElementById('login-user').value;
        var pw = document.getElementById('login-pass').value;

        var res = await TMApp.apiCall('/auth/log-in', 'POST', { username: un, password: pw });
        if (res && res.code === 200) {
            localStorage.setItem('token', res.result);
            localStorage.setItem('username', un);
            TMApp.refreshScopesFromToken();
            document.getElementById('display-username').innerText = un;
            TMApp.updateNavForRole();
            await showPage('dashboard');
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
        var res = await TMApp.apiCall('/users', 'POST', body);
        if (res && res.code === 200) {
            TMApp.showMsg('Registered successfully. Please log in.', 'info');
            await showPage('login');
        }
    };

    window.logout = function () {
        localStorage.clear();
        TMApp.updateNavForRole();
        showPage('login');
    };
})();
