(function () {
    'use strict';
    window.TMApp = window.TMApp || {};
    function normalizedCtx() {
        var ctx = window.TM_CTX;
        if (!ctx) {
            var meta = document.querySelector('meta[name="api-context"]');
            ctx = meta ? meta.getAttribute('content') : '/tmdemo1';
        }
        if (ctx.charAt(0) !== '/') ctx = '/' + ctx;
        return ctx.replace(/\/+$/, '');
    }
    TMApp.getApiBase = function () {
        return window.location.origin + normalizedCtx();
    };
    TMApp.getStaticBase = function () {
        return normalizedCtx();
    };
})();
