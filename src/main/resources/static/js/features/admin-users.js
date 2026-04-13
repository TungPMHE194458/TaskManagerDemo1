(function () {
    'use strict';
    window.TMApp = window.TMApp || {};

    function formatRoles(u) {
        if (!u.roles) return '';
        var arr = Array.isArray(u.roles) ? u.roles : Array.from(u.roles);
        return arr.join(', ');
    }

    TMApp.loadUsers = async function () {
        var res = await TMApp.apiCall('/users');
        var list = document.getElementById('user-list');
        list.innerHTML = '';
        list.className = 'tm-task-cards tm-list-bare';
        var esc = TMApp.escapeHtml;
        var q = '';
        var qEl = document.getElementById('admin-users-filter');
        if (qEl) q = qEl.value.trim().toLowerCase();

        if (res && res.code === 200 && res.result) {
            TMApp._adminUsersById = {};
            var rows = res.result;
            if (q) {
                rows = rows.filter(function (u) {
                    var text = [u.id, u.username, u.firstName, u.lastName, formatRoles(u)].join(' ').toLowerCase();
                    return text.indexOf(q) !== -1;
                });
            }
            if (rows.length === 0) {
                list.innerHTML = '<li class="tm-muted">No users match your filter.</li>';
                return;
            }
            rows.forEach(function (u) {
                TMApp._adminUsersById[u.id] = u;
                list.innerHTML +=
                    '<li><div class="tm-task-card">' +
                    '<div class="tm-task-card__body">' +
                    '<strong>#' +
                    esc(u.id) +
                    ' · ' +
                    esc(u.username) +
                    '</strong>' +
                    '<div class="tm-task-row__meta">' +
                    esc(u.firstName) +
                    ' ' +
                    esc(u.lastName) +
                    ' · Roles: ' +
                    esc(formatRoles(u) || '—') +
                    '</div></div>' +
                    '<div class="tm-task-card__actions">' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--ghost" onclick="prefillEditUser(' +
                    u.id +
                    ')">Edit</button>' +
                    '<button type="button" class="tm-btn tm-btn--sm tm-btn--danger" onclick="deleteUser(' +
                    u.id +
                    ')">Delete</button></div></div></li>';
            });
        } else if (res && res.code !== 200) {
            list.innerHTML =
                '<li class="tm-muted">Could not load users. If you are not an administrator, this action is not allowed.</li>';
        }
    };

    window.prefillEditUser = function (id) {
        var u = TMApp._adminUsersById && TMApp._adminUsersById[id];
        if (!u) return;
        document.getElementById('edit-u-id').value = u.id;
        document.getElementById('edit-u-first').value = u.firstName || '';
        document.getElementById('edit-u-last').value = u.lastName || '';
        document.getElementById('edit-u-pass').value = '';
        var roleSel = document.getElementById('edit-u-role');
        if (roleSel) {
            var rs = formatRoles(u);
            roleSel.value = rs.indexOf('ADMIN') !== -1 ? 'ADMIN' : 'USER';
        }
    };

    window.handleCreateUser = async function (e) {
        e.preventDefault();
        var body = {
            username: document.getElementById('add-u-name').value,
            password: document.getElementById('add-u-pass').value,
            firstName: document.getElementById('add-u-first').value,
            lastName: document.getElementById('add-u-last').value,
            roles: [document.getElementById('add-u-role').value]
        };
        var res = await TMApp.apiCall('/users', 'POST', body);
        if (res && res.code === 200) {
            TMApp.showMsg('User added', 'info');
            e.target.reset();
            document.getElementById('add-u-role').value = 'USER';
            TMApp.loadUsers();
        }
    };

    window.handleAdminUpdateUser = async function (e) {
        e.preventDefault();
        var id = parseInt(document.getElementById('edit-u-id').value, 10);
        if (!id) {
            TMApp.showMsg('Enter a valid user ID.');
            return;
        }
        var body = {
            roles: [document.getElementById('edit-u-role').value]
        };
        var fn = document.getElementById('edit-u-first').value.trim();
        var ln = document.getElementById('edit-u-last').value.trim();
        var pw = document.getElementById('edit-u-pass').value;
        if (fn) body.firstName = fn;
        if (ln) body.lastName = ln;
        if (pw) body.password = pw;
        var res = await TMApp.apiCall('/users/' + id, 'PUT', body);
        if (res && res.code === 200) {
            TMApp.showMsg('User updated', 'info');
            TMApp.loadUsers();
        }
    };

    window.deleteUser = async function (id) {
        if (!confirm('Delete user?')) return;
        var res = await TMApp.apiCall('/users/' + id, 'DELETE');
        if (res && res.code === 200) TMApp.loadUsers();
    };
})();
