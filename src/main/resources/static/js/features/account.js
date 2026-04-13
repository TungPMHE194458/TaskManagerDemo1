(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.loadAccount = async function () {
        try {
            var res = await TMApp.apiCall('/users/me');
            if (!res || res.code !== 200 || !res.result) {
                return;
            }
            var u = res.result;
            var acctId = document.getElementById('acct-id');
            if(acctId) acctId.value = u.id || '';
            document.getElementById('acct-username').value = u.username || '';
            document.getElementById('acct-first').value = u.firstName || '';
            document.getElementById('acct-last').value = u.lastName || '';

            var roles = u.roles || [];
            var roleText = Array.isArray(roles) ? roles.join(', ') : String(roles || '');
            document.getElementById('acct-role').value = roleText || 'USER';
        } catch (e) {
            console.error(e);
        }
    };

    window.handleAccountSaveProfile = async function () {
        var username = document.getElementById('acct-username').value.trim();
        var first = document.getElementById('acct-first').value;
        var last = document.getElementById('acct-last').value;

        if (username.length < 4) {
            TMApp.showMsg('Username must be at least 4 characters.');
            return;
        }

        var body = { username: username };
        if (first != null && first.trim() !== '') body.firstName = first;
        if (last != null && last.trim() !== '') body.lastName = last;

        var btns = document.querySelectorAll('#form-account-profile button');
        btns.forEach(function (b) { b.disabled = true; });
        try {
            var res = await TMApp.apiCall('/users/me', 'PUT', body);
            if (res && res.code === 200 && res.result) {
                TMApp.showMsg('Profile updated', 'info');
                var un = res.result.username || username;
                localStorage.setItem('username', un);
                document.getElementById('display-username').innerText = un;
            }
        } finally {
            btns.forEach(function (b) { b.disabled = false; });
        }
    };

    window.handleAccountChangePassword = async function (e) {
        e.preventDefault();
        var pw = document.getElementById('acct-pass').value;
        var confirmPwEl = document.getElementById('acct-pass-confirm');
        var confirmPw = confirmPwEl ? confirmPwEl.value : pw;

        if (!pw || !pw.trim()) {
            TMApp.showMsg('Enter a new password to change it.');
            return;
        }

        if (pw !== confirmPw) {
            TMApp.showMsg('Passwords do not match.', 'error');
            return;
        }
        var body = { password: pw };
        var btns = document.querySelectorAll('#form-account-password button');
        btns.forEach(function (b) { b.disabled = true; });
        try {
            var res = await TMApp.apiCall('/users/me', 'PUT', body);
            if (res && res.code === 200) {
                TMApp.showMsg('Password updated', 'info');
                document.getElementById('acct-pass').value = '';
            }
        } finally {
            btns.forEach(function (b) { b.disabled = false; });
        }
    };
})();

