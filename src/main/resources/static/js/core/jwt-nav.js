(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    function parseJwtPayload(jwt) {
        if (!jwt || typeof jwt !== 'string') return {};
        try {
            var part = jwt.split('.')[1];
            if (!part) return {};
            var b64 = part.replace(/-/g, '+').replace(/_/g, '/');
            var pad = b64.length % 4;
            var padded = pad ? b64 + '='.repeat(4 - pad) : b64;
            var json = decodeURIComponent(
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
        var p = parseJwtPayload(jwt);
        var scope = p.scope;
        if (scope == null) return [];
        if (Array.isArray(scope)) return scope.map(String);
        return String(scope).trim().split(/\s+/).filter(Boolean);
    }

    TMApp.isAdmin = function () {
        var token = localStorage.getItem('token');
        if (!token) return false;
        return scopesFromToken(token).indexOf('ADMIN') !== -1;
    };

    /** Logged-in username from JWT `sub` (falls back to localStorage). */
    TMApp.getCurrentUsername = function () {
        var token = localStorage.getItem('token');
        if (token) {
            var sub = parseJwtPayload(token).sub;
            if (sub) return String(sub);
        }
        return localStorage.getItem('username') || '';
    };

    TMApp.refreshScopesFromToken = function () {
        var token = localStorage.getItem('token');
        if (!token) {
            localStorage.removeItem('tokenScopes');
            return;
        }
        localStorage.setItem('tokenScopes', scopesFromToken(token).join(' '));
    };

    TMApp.updateNavForRole = function () {
        var admin = TMApp.isAdmin();
        document.querySelectorAll('[data-require-role="admin"]').forEach(function (el) {
            el.style.display = admin ? '' : 'none';
        });
        var roleEl = document.getElementById('display-role');
        if (roleEl) roleEl.textContent = admin ? 'Admin' : 'User';
    };

    /** Retrieves the current active JWT token. */
    TMApp.getToken = function () {
        return localStorage.getItem('token');
    };

    /** Retrieves the current user ID, falling back to decoding the JWT if missing. */
    TMApp.getCurrentUserId = function () {
        var uid = localStorage.getItem('userId');
        if (uid) return parseInt(uid);
        
        var token = TMApp.getToken();
        if (token) {
            var payload = parseJwtPayload(token);
            // Common claims for user ID: userId, uid, or id
            var id = payload.userId || payload.uid || payload.id;
            if (id) return parseInt(id);
        }
        return 0;
    };
})();
