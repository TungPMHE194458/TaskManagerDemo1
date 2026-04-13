(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    TMApp.showMsg = function (msg, kind) {
        kind = kind || 'error';
        var el = document.getElementById('notification-area');
        if (!el) return;
        el.textContent = msg;
        el.classList.remove('tm-toast--error', 'tm-toast--info');
        el.classList.add(kind === 'info' ? 'tm-toast--info' : 'tm-toast--error');
        clearTimeout(TMApp._toastTimer);
        TMApp._toastTimer = setTimeout(function () {
            el.textContent = '';
            el.classList.remove('tm-toast--error', 'tm-toast--info');
        }, 4000);
    };

    TMApp.clearMsg = function () {
        var el = document.getElementById('notification-area');
        if (el) {
            el.textContent = '';
            el.classList.remove('tm-toast--error', 'tm-toast--info');
        }
    };
})();
