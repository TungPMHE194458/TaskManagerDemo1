(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.apiCall = async function (endpoint, method, body) {
        method = method || 'GET';
        var token = localStorage.getItem('token');
        var headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = 'Bearer ' + token;

        var options = { method: method, headers: headers };
        if (body != null) options.body = JSON.stringify(body);

        try {
            var res = await fetch(TMApp.getApiBase() + endpoint, options);
            var text = await res.text();
            var data = {};
            if (text) {
                try {
                    data = JSON.parse(text);
                } catch (parseErr) {
                    data = { code: res.status, message: text || 'Invalid response' };
                }
            }
            if (!res.ok) {
                TMApp.showMsg((data && data.message) || 'HTTP ' + res.status);
                return data;
            }
            if (data && typeof data.code === 'number' && data.code !== 200) {
                TMApp.showMsg(data.message || 'Request failed');
            } else if (method !== 'GET') {
                // If it's a mutation and successful, increment version
                TMApp.version++;
                if (TMApp.updateVersionUI) TMApp.updateVersionUI();
            }
            return data;
        } catch (err) {
            console.error(err);
            TMApp.showMsg('Network error');
            return null;
        }
    };
})();
