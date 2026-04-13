(function () {
    'use strict';
    window.TMApp = window.TMApp || {};
    TMApp.escapeHtml = function (s) {
        if (s == null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    };

    TMApp.isTaskOwner = function (task) {
        var me = (typeof TMApp.getCurrentUsername === 'function'
            ? TMApp.getCurrentUsername()
            : localStorage.getItem('username') || ''
        ).trim();
        return !!(task && task.owner && task.owner.username && task.owner.username === me);
    };

    /** Badge + owner hint for task list rows. */
    TMApp.taskAccessBadgeHtml = function (task) {
        var esc = TMApp.escapeHtml;
        var myRole = task.myRole || "";
        if (TMApp.isTaskOwner(task) || myRole === 'OWNER') {
            return '<span class="tm-badge tm-badge--mine">Owner</span>';
        }
        var roleLabel = myRole ? myRole.charAt(0).toUpperCase() + myRole.slice(1).toLowerCase() : "Shared";
        var owner = task && task.owner && task.owner.username ? esc(task.owner.username) : '—';
        return (
            '<span class="tm-badge tm-badge--shared">' + esc(roleLabel) + '</span>' +
            '<span class="tm-task-row__meta"> · Owner: ' +
            owner +
            '</span>'
        );
    };

    /**
     * Derived process info from task status for UI display.
     * IN_PROGRESS -> yellow, DONE -> green, others -> muted.
     */
    function normStatus(s) {
        return (s == null ? '' : String(s)).toUpperCase();
    }

    function collectDescendants(task, out) {
        if (!task) return;
        var kids = task.subTasks;
        if (!kids || kids.length === 0) return;
        for (var i = 0; i < kids.length; i++) {
            var c = kids[i];
            out.push(c);
            collectDescendants(c, out);
        }
    }

    /**
     * % done / progressing / todo for a task.
     * If task has subtasks (any depth): compute from ALL descendants only.
     * If task has no subtasks: compute from the task itself (total = 1).
     */
    /**
     * Recursive Weighted Progress calculation.
     * The progress of a parent is the average of its immediate children's progress.
     * Leaf nodes: DONE=100, IN_PROGRESS=50, TODO=0.
     */
    TMApp.taskProcessMeta = function (task) {
        function calcRecursive(node) {
            var kids = node.subTasks || [];
            if (kids.length === 0) {
                var st = normStatus(node.status);
                var d = st === 'DONE' ? 1 : 0;
                var p = st === 'IN_PROGRESS' ? 1 : 0;
                var t = (st !== 'DONE' && st !== 'IN_PROGRESS') ? 1 : 0;
                // For a leaf, progress is discrete
                return { done: d, prog: p, todo: t };
            }

            var sumDone = 0, sumProg = 0, sumTodo = 0;
            kids.forEach(function(k) {
                var res = calcRecursive(k);
                sumDone += res.done;
                sumProg += res.prog;
                sumTodo += res.todo;
            });

            var count = kids.length;
            return {
                done: sumDone / count,
                prog: sumProg / count,
                todo: sumTodo / count
            };
        }

        var results = calcRecursive(task);
        var donePct = Math.round(results.done * 100);
        var progPct = Math.round(results.prog * 100);
        var todoPct = Math.max(0, 100 - donePct - progPct);

        return {
            donePct: donePct,
            progressingPct: progPct,
            todoPct: todoPct
        };
    };

    TMApp.taskProcessHtml = function (task) {
        var m = TMApp.taskProcessMeta(task);
        return (
            '<div class="tm-process">' +
            '<span class="tm-process__legend">' +
            '<span class="tm-process__dot tm-process__dot--done"></span><span class="tm-process__text tm-process__text--done">' +
            m.donePct +
            '%</span>' +
            '<span class="tm-process__sep">·</span>' +
            '<span class="tm-process__dot tm-process__dot--progressing"></span><span class="tm-process__text tm-process__text--progressing">' +
            m.progressingPct +
            '%</span>' +
            '<span class="tm-process__sep">·</span>' +
            '<span class="tm-process__dot tm-process__dot--todo"></span><span class="tm-process__text tm-process__text--todo">' +
            m.todoPct +
            '%</span>' +
            '</span>' +
            '<div class="tm-process__bar tm-process__bar--stack" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
            m.donePct +
            '">' +
            '<span class="tm-process__fill tm-process__fill--done" style="width:' +
            m.donePct +
            '%;"></span>' +
            '<span class="tm-process__fill tm-process__fill--progressing" style="width:' +
            m.progressingPct +
            '%;"></span>' +
            '<span class="tm-process__fill tm-process__fill--todo" style="width:' +
            m.todoPct +
            '%;"></span>' +
            '</div>' +
            '</div>'
        );
    };

    TMApp.oneLine = function (s, maxLen) {
        if (s == null) return '';
        maxLen = maxLen || 90;
        var t = String(s).replace(/\s+/g, ' ').trim();
        if (t.length <= maxLen) return t;
        return t.slice(0, Math.max(0, maxLen - 1)).trimEnd() + '…';
    };

    TMApp.taskOverviewLineHtml = function (task) {
        var d = task && task.description ? TMApp.oneLine(task.description, 90) : '';
        if (!d) return '';
        return '<div class="tm-overview-line" title="' + TMApp.escapeHtml(d) + '">' + TMApp.escapeHtml(d) + '</div>';
    };
})();
