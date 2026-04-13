(function () {
    'use strict';
    window.TMApp = window.TMApp || {};
    var esc = function (s) { return TMApp.escapeHtml(s); };

    // --- NAVIGATION & UTILS ---
    TMApp.toggleSection = function (id, buttonId, moreLabel, lessLabel) {
        var el = document.getElementById(id);
        if (!el) return;
        var nowHidden = el.classList.toggle('is-hidden');
        if (buttonId) {
            var btn = document.getElementById(buttonId);
            if (btn) btn.textContent = nowHidden ? (moreLabel || 'More') : (lessLabel || 'Less');
        }
    };

    TMApp.goBackFromTaskDetail = function () {
        if (TMApp._taskDetailParentStack && TMApp._taskDetailParentStack.length > 0) {
            var pid = TMApp._taskDetailParentStack.pop();
            TMApp.openDetail(pid);
            return;
        }
        showPage(TMApp.lastTasksListPage || 'my-tasks');
    };

    TMApp.openSubtaskFromTaskDetail = function (subId) {
        TMApp._taskDetailParentStack = TMApp._taskDetailParentStack || [];
        if (TMApp.currentTaskId) TMApp._taskDetailParentStack.push(TMApp.currentTaskId);
        TMApp.openDetail(subId);
    };

    function computeTaskAccess(task) {
        var me = TMApp.getCurrentUsername();
        var isAdmin = TMApp.isAdmin();
        var ownerName = task.owner ? task.owner.username : '';
        var isOwner = ownerName && ownerName === me;
        var isMember = !isOwner && task.members && task.members.some(function (m) { return m.username === me; });
        var c = task.capabilities;
        if (c) {
            return {
                isOwner: isOwner, isMember: isMember, isAdmin: isAdmin,
                canEditTask: !!c.canEditTask, canDeleteTask: !!c.canDeleteTask,
                canInvite: !!c.canInviteMembers, canAddSubtask: !!c.canAddSubtask,
                canLeave: !!c.canLeaveTask, canRemoveMembers: !!c.canRemoveMembers,
                canChangeRole: !!c.canChangeRole
            };
        }
        return {
            isOwner: isOwner, isMember: isMember, isAdmin: isAdmin,
            canEditTask: isOwner, canDeleteTask: isOwner || isAdmin,
            canInvite: isOwner || isAdmin, canAddSubtask: isOwner || isMember || isAdmin,
            canLeave: isMember || isOwner, // Allow everyone to leave as requested
            canRemoveMembers: isOwner || isAdmin,
            canChangeRole: isOwner || isAdmin
        };
    }

    function sortTreeByPriority(nodes) {
        if (!Array.isArray(nodes)) return nodes;
        var weight = function(p) {
            var s = String(p || '').toUpperCase();
            if (s === 'HIGH') return 3;
            if (s === 'MEDIUM') return 2;
            if (s === 'LOW') return 1;
            return 0;
        };
        var copy = nodes.slice();
        copy.sort(function (a, b) {
            var diff = weight(b.priority) - weight(a.priority);
            if (diff !== 0) return diff;
            return (a.title||'').toLowerCase() < (b.title||'').toLowerCase() ? -1 : 1;
        });
        copy.forEach(function (n) {
            if (n.subTasks) n.subTasks = sortTreeByPriority(n.subTasks);
        });
        return copy;
    }

    // --- CORE LIFE CYCLE ---
    TMApp.openDetail = async function (id) {
        TMApp.currentTaskId = id;
        await showPage('task-detail');
        if (window.stopChatPolling) window.stopChatPolling();
        window.switchTab('details');

        var res = await TMApp.apiCall('/tasks/' + id);
        if (res && res.result) {
            var t = res.result;
            TMApp.currentTaskDetail = t;
            
            // Sync Header & Overview
            document.getElementById('detail-title').innerText = t.title;
            var st = document.getElementById('detail-status');
            if (st) st.innerText = t.status;
            var proc = document.getElementById('detail-process');
            if (proc && typeof TMApp.taskProcessHtml === 'function') proc.innerHTML = TMApp.taskProcessHtml(t);
            var pr = document.getElementById('detail-priority');
            if (pr) pr.innerText = t.priority;
            var dl = document.getElementById('detail-deadline');
            if (dl) dl.innerText = (t.deadline || 'No deadline');
            
            var descView = document.getElementById('wrap-desc-view');
            if (descView) descView.innerText = t.description || 'No description provided.';
            
            document.getElementById('detail-owner').innerText = t.owner ? t.owner.username : 'N/A';

            // Sync Settings Form
            document.getElementById('full-edit-title').value = t.title || '';
            document.getElementById('full-edit-desc').value = t.description || '';
            var statusEl = document.getElementById('full-edit-status');
            if (statusEl) {
                statusEl.value = t.status || 'TODO';
                var hasSubs = t.subTasks && t.subTasks.length > 0;
                statusEl.disabled = hasSubs;
                var existNotice = document.getElementById('status-auto-notice');
                if (hasSubs) {
                    if (!existNotice) {
                        var nEl = document.createElement('small');
                        nEl.id = 'status-auto-notice';
                        nEl.className = 'tm-muted';
                        nEl.innerText = ' (Auto-calculated)';
                        statusEl.parentNode.appendChild(nEl);
                    }
                } else if (existNotice) existNotice.remove();
            }

            document.getElementById('full-edit-priority').value = t.priority || 'LOW';
            document.getElementById('full-edit-deadline').value = t.deadline || '';

            TMApp.applyTaskDetailPermissions(t);
            renderMembers(t);
            t.subTasks = sortTreeByPriority(t.subTasks || []);
            TMApp.renderSubtaskTree(t.subTasks);
            renderDiscussionPreview(id);
        }
    };

    TMApp.applyTaskDetailPermissions = function (task) {
        var a = computeTaskAccess(task);
        TMApp.taskDetailAccess = a;

        var roleEl = document.getElementById('detail-your-role');
        if (roleEl) {
            var me = TMApp.getCurrentUsername();
            var myRec = (task.members || []).find(m => m.username === me);
            var myRole = (task.owner && task.owner.username === me) ? "OWNER" : (myRec ? myRec.role : "");
            roleEl.textContent = myRole ? ('Your role: ' + myRole.charAt(0) + myRole.slice(1).toLowerCase()) : '';
        }

        // Danger Zone
        var delBtn = document.getElementById('btn-delete-task');
        if (delBtn) delBtn.style.display = a.canDeleteTask ? '' : 'none';
        var leaveBtn = document.getElementById('btn-leave-task');
        if (leaveBtn) leaveBtn.style.display = a.canLeave ? '' : 'none';
        
        // Members & Settings Tab
        var invPanel = document.getElementById('task-owner-invite-full');
        if (invPanel) invPanel.style.display = a.canInvite ? '' : 'none';

        var editForm = document.getElementById('edit-task-form-full');
        if (editForm) {
            editForm.style.display = a.canEditTask ? '' : 'none';
            var existingMsg = document.getElementById('view-only-msg');
            if (existingMsg) existingMsg.remove();
            
            if (!a.canEditTask) {
                var msg = document.createElement('div');
                msg.id = 'view-only-msg';
                msg.className = 'tm-panel tm-panel--warning';
                msg.style.padding = '1.5rem';
                msg.style.textAlign = 'center';
                msg.innerHTML = '<div style="font-size:1.5rem; margin-bottom:0.5rem;">🔒</div><strong>Access Restricted</strong><p class="tm-muted" style="font-size:0.85rem; margin-top:0.35rem;">You have view-only access to this task. Updates are disabled.</p>';
                editForm.parentElement.insertBefore(msg, editForm);
            }
        }

        // Subtasks Tab
        var subHeaderAdd = document.querySelector('#tab-subtasks .tm-section__header button');
        if (subHeaderAdd) subHeaderAdd.style.display = a.canAddSubtask ? '' : 'none';

        // Overview Edit Icons
        document.querySelectorAll('.tm-overview-edit-icon').forEach(function(btn) {
            btn.style.display = a.canEditTask ? '' : 'none';
        });
    };

    // --- RENDERING ---
    async function renderDiscussionPreview(taskId) {
        var container = document.getElementById('discussion-preview-container');
        if (!container) return;
        try {
            var res = await TMApp.apiCall('/tasks/' + taskId + '/messages?size=3&sort=timestamp,desc');
            var messages = (res && res.result && res.result.content) ? res.result.content : (Array.isArray(res) ? res.slice(0,3) : []);
            messages.reverse();

            var html = `
                <section class="tm-section tm-discussion-preview" style="height: auto; min-height: 180px;">
                    <div class="tm-section__title" style="display:flex; justify-content:space-between; align-items:center; padding: 0.65rem 1rem;">
                        <span style="font-size:0.85rem;"><span style="color:var(--tm-accent); margin-right:0.4rem;">●</span> Discussion</span>
                        <button class="tm-btn tm-btn--sm tm-btn--ghost" onclick="switchTab('chat')" style="padding: 0.2rem 0.5rem; font-size: 0.72rem; height: auto;">View Full</button>
                    </div>
                    <div class="tm-section__body" style="padding: 0.75rem 1rem;">`;
            
            if (messages.length === 0) {
                html += '<p class="tm-muted" style="font-size:0.75rem; text-align:center; padding: 1rem 0;">No messages yet.</p>';
            } else {
                messages.forEach(m => {
                    const senderU = m.sender ? m.sender.username : 'Member';
                    html += `
                        <div class="tm-preview-msg" style="margin-bottom:0.75rem; last-child {margin-bottom:0};">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.2rem;">
                                <span class="tm-preview-msg__user" style="font-weight:700; font-size:0.75rem; color:var(--tm-text);">${esc(senderU)}</span>
                            </div>
                            <div class="tm-preview-msg__text" style="font-size:0.82rem; color:var(--tm-text-muted); background:rgba(255,255,255,0.03); padding:0.45rem 0.65rem; border-radius: 0 8px 8px 8px; border-left: 2px solid var(--tm-accent-dim); line-height:1.4;">
                                ${esc(m.content)}
                            </div>
                        </div>`;
                });
            }
            html += '</div></section>';
            container.innerHTML = html;
        } catch(e) {
            console.error('Discussion preview failed:', e);
        }
    }

    function renderMembers(task) {
        var all = task.members || [];
        var joined = all.filter(m => !m.pending);
        
        // Ensure Owner is at the top of the list
        if (task.owner) {
            var ownerInMembers = joined.some(m => m.username === task.owner.username);
            if (!ownerInMembers) {
                var ownerRecord = Object.assign({}, task.owner, { role: 'OWNER' });
                joined.unshift(ownerRecord);
            }
        }

        var summary = document.getElementById('members-summary');
        if (summary) {
            var shown = joined.slice(0, 5).map(m => esc(m.username));
            var more = joined.length - shown.length;
            summary.innerHTML = `<span class="tm-member-summary__chips">${shown.map(u => `<span class="tm-chip">${u}</span>`).join(' ')}</span>` + (more > 0 ? `<span class="tm-muted"> +${more} more</span>` : '');
        }

        var list = document.getElementById('full-detail-members');
        if (!list) return;
        list.innerHTML = '';
        
        var me = TMApp.getCurrentUsername();
        var myRec = all.find(m => m.username === me);
        var myRole = (task.owner && task.owner.username === me) ? "OWNER" : (myRec ? myRec.role : "VIEWER");
        
        var roleHierarchy = { 'OWNER':0, 'MANAGER':1, 'EDITOR':2, 'MEMBER':3, 'VIEWER':4 };

        joined.forEach(m => {
            var isMe = (m.username === me);
            var actingRole = (myRole || 'VIEWER').toUpperCase();
            var targetRole = (m.role || 'MEMBER').toUpperCase();
            var isSuperior = (roleHierarchy[actingRole] ?? 99) < (roleHierarchy[targetRole] ?? 99);
            
            var actions = '';
            // Only allow editing others if superior, and never edit the Owner or people who already left
            if (m.status !== 'LEFT' && isSuperior && targetRole !== 'OWNER' && TMApp.taskDetailAccess.canChangeRole) {
                actions += `
                    <div style="display:flex; align-items:center; gap:0.5rem;">
                        <select class="tm-control tm-control--sm" style="width:110px; font-size:0.75rem;" onchange="TMApp.handleChangeMemberRole(${m.id}, this.value)">
                            ${['MEMBER','EDITOR','MANAGER','VIEWER'].map(r => `<option value="${r}" ${targetRole===r?'selected':''}>${r.charAt(0)+r.slice(1).toLowerCase()}</option>`).join('')}
                        </select>`;
            }
            
            if (m.status !== 'LEFT' && targetRole !== 'OWNER' && ((TMApp.taskDetailAccess.canRemoveMembers && isSuperior) || isMe)) {
                if (!actions) actions += '<div style="display:flex; align-items:center; gap:0.5rem;">';
                actions += `<button class="tm-btn tm-btn--sm tm-btn--danger" style="padding: 0.2rem 0.6rem; font-size:0.7rem;" onclick="handleRemoveMember(${m.id})">${isMe?'Leave':'Remove'}</button>`;
            }
            if (actions) actions += '</div>';

            var statusBadge = m.status === 'LEFT' ? ' <span style="opacity:0.6; font-weight:400; font-size:0.7rem; color:var(--tm-danger);">(Left)</span>' : '';

            list.innerHTML += `
                <li class="tm-member-row" style="padding: 0.85rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: space-between;">
                    <div class="tm-member-info" style="display:flex; align-items:center; gap:0.75rem;">
                        <div class="tm-member-avatar" style="width:36px; height:36px; min-width:36px; border-radius:12px; background:linear-gradient(135deg, var(--tm-accent-dim), rgba(255,255,255,0.05)); color:var(--tm-accent); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9rem; border:1px solid rgba(255,255,255,0.1); shadow: 0 4px 12px rgba(0,0,0,0.1);">${(m.username||'?').charAt(0).toUpperCase()}</div>
                        <div>
                            <div class="tm-member-name" style="font-weight:600; font-size:0.9rem; margin-bottom:0.15rem;">${esc(m.username)}${isMe?' <span style="opacity:0.5; font-weight:400; font-size:0.75rem;">(You)</span>':''}${statusBadge}</div>
                            <span class="tm-role-badge" style="font-size:0.65rem; background:rgba(255,255,255,0.05); padding:0.1rem 0.4rem; border-radius:4px; text-transform:uppercase; letter-spacing:0.02em; font-weight:700; color:var(--tm-text-muted); border:1px solid rgba(255,255,255,0.1);">${targetRole}</span>
                        </div>
                    </div>
                    <div class="tm-member-actions">${actions}</div>
                </li>`;
        });
        if (joined.length === 0) list.innerHTML = '<li class="tm-muted" style="padding:2rem; text-align:center; opacity:0.6;">No active members invited.</li>';
    }

    TMApp.renderSubtaskTree = function (nodes) {
        var rootSummary = document.getElementById('subtask-tree-root-summary');
        var rootMain = document.getElementById('subtask-tree-root');
        
        function buildHtml(items) {
            if (!items || items.length === 0) return '';
            var h = '<ul class="tm-subtask-tree__list">';
            items.forEach(t => {
                var dot = `<span style="display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:8px; background:${t.status==='DONE'?'#10b981':(t.status==='IN_PROGRESS'?'#f59e0b':'#9ca3af')}"></span>`;
                h += `<li class="tm-subtask-tree__item"><div class="tm-subtask-row" onclick="TMApp.openSubtaskFromTaskDetail(${t.id})"><div class="tm-subtask-row__value">${dot}<span class="tm-subtask-row__title">${esc(t.title)}</span></div></div>`;
                if (t.subTasks && t.subTasks.length) h += buildHtml(t.subTasks);
                h += '</li>';
            });
            return h + '</ul>';
        }

        if (rootSummary) rootSummary.innerHTML = nodes.length ? buildHtml(nodes.slice(0,3)) : '<p class="tm-muted">No subtasks.</p>';
        if (rootMain) rootMain.innerHTML = nodes.length ? buildHtml(nodes) : '<p class="tm-muted">No subtasks yet.</p>';
    };

    // --- INLINE EDITING ---
    TMApp.beginInlineEdit = function(field) {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canEditTask) {
            TMApp.showMsg('Access Denied: View-only permissions.');
            return;
        }
        if (field === 'status' && TMApp.currentTaskDetail && TMApp.currentTaskDetail.subTasks && TMApp.currentTaskDetail.subTasks.length > 0) {
            TMApp.showMsg('Cannot manually edit status of a parent task. Update its subtasks.');
            return;
        }
        document.getElementById('wrap-' + field + '-view').classList.add('is-hidden');
        document.getElementById('wrap-' + field + '-edit').classList.remove('is-hidden');
        
        var val = '';
        if (field === 'status') val = TMApp.currentTaskDetail.status;
        if (field === 'priority') val = TMApp.currentTaskDetail.priority;
        if (field === 'deadline') val = TMApp.currentTaskDetail.deadline;
        if (field === 'desc') val = TMApp.currentTaskDetail.description;
        
        var input = document.getElementById('inline-edit-' + field);
        if (input) {
            input.value = val || '';
            input.focus();
        }
    };

    TMApp.cancelInlineEdit = function(field) {
        document.getElementById('wrap-' + field + '-view').classList.remove('is-hidden');
        document.getElementById('wrap-' + field + '-edit').classList.add('is-hidden');
    };

    TMApp.saveInlineEdit = async function(field) {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canEditTask) return;
        var input = document.getElementById('inline-edit-' + field);
        var newVal = (input ? input.value : '').trim();
        
        var body = {
            title: TMApp.currentTaskDetail.title,
            description: TMApp.currentTaskDetail.description,
            status: TMApp.currentTaskDetail.status,
            priority: TMApp.currentTaskDetail.priority,
            deadline: TMApp.currentTaskDetail.deadline
        };
        
        if (field === 'status') body.status = newVal;
        if (field === 'priority') body.priority = newVal;
        if (field === 'deadline') body.deadline = newVal || null;
        if (field === 'desc') body.description = newVal;
        
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId, 'PUT', body);
        if (res && res.code === 200) {
            TMApp.showMsg('Updated ' + field, 'info');
            await TMApp.openDetail(TMApp.currentTaskId);
        }
    };

    // --- ACTIONS & CRUD ---
    window.handleFullTaskUpdate = async function(e) {
        if (e) e.preventDefault();
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canEditTask) {
            TMApp.showMsg('Access Denied: You do not have permission to edit this task.');
            return;
        }
        var body = {
            title: document.getElementById('full-edit-title').value,
            description: document.getElementById('full-edit-desc').value,
            status: document.getElementById('full-edit-status').value,
            priority: document.getElementById('full-edit-priority').value,
            deadline: document.getElementById('full-edit-deadline').value || null
        };
        if (TMApp.currentTaskDetail && TMApp.currentTaskDetail.subTasks && TMApp.currentTaskDetail.subTasks.length > 0) {
            body.status = TMApp.currentTaskDetail.status; // Retain current
        }
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId, 'PUT', body);
        if (res && res.code === 200) {
            TMApp.showMsg('Settings updated', 'info');
            await TMApp.openDetail(TMApp.currentTaskId);
            switchTab('details');
        }
    };

    window.handleInviteMemberFull = async function() {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canInvite) return;
        var inp = document.getElementById('invite-user-full');
        var raw = (inp || {}).value || '';
        var m = raw.match(/\[id:(\d+)\]\s*$/);
        var uid = m ? m[1] : '';
        if (!uid) { TMApp.showMsg('Select a user from suggestions.'); return; }
        
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId + '/members/' + uid + '/invite?role=' + document.getElementById('invite-role-full').value, 'POST');
        if (res && res.code === 200) { TMApp.showMsg('Invitation sent', 'info'); inp.value = ''; await TMApp.openDetail(TMApp.currentTaskId); }
    };

    TMApp.handleChangeMemberRole = async function (uid, role) {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canChangeRole) {
            TMApp.showMsg('Access Denied: Permission required to change roles.');
            return;
        }
        if (!confirm('Change role of this member to ' + role + '?')) { await TMApp.openDetail(TMApp.currentTaskId); return; }
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId + '/members/' + uid + '/role?role=' + role, 'PUT');
        if (res && res.code === 200) { TMApp.showMsg('Role updated', 'info'); await TMApp.openDetail(TMApp.currentTaskId); }
    };

    window.handleRemoveMember = async function (uid) {
        var me = TMApp.getCurrentUsername();
        var resTask = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId);
        var targetMember = (resTask && resTask.result && resTask.result.members) ? resTask.result.members.find(m => String(m.id) === String(uid)) : null;
        var isMe = (targetMember && targetMember.username === me);
        
        if (!isMe && TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canRemoveMembers) {
            TMApp.showMsg('Access Denied: Permission required to remove members.');
            return;
        }
        if (!confirm(isMe ? 'Leave this task?' : 'Remove this member from the task?')) return;
        
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId + '/members/' + uid, 'DELETE');
        if (res && res.code === 200) { 
            TMApp.showMsg(isMe ? 'You left the task' : 'Member removed', 'info'); 
            if (isMe) showPage('my-tasks');
            else await TMApp.openDetail(TMApp.currentTaskId); 
        }
    };

    window.handleDeleteTask = async function () {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canDeleteTask) return;
        if (!confirm('Permanently delete this task? This action cannot be undone.')) return;
        var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId, 'DELETE');
        if (res && res.code === 200) showPage(TMApp.lastTasksListPage || 'my-tasks');
    };

    window.handleLeaveTask = async function() {
        if (!confirm('Are you sure you want to leave this task? You will no longer be able to access it.')) return;
        try {
            var res = await TMApp.apiCall('/tasks/' + TMApp.currentTaskId + '/leave', 'POST');
            if (res && res.code === 200) {
                TMApp.showMsg('You have left the task.', 'info');
                showPage('dashboard');
            }
        } catch (e) {
            TMApp.showMsg('Failed to leave the task.');
        }
    };

    TMApp.debouncedSearchInviteUsers = function () {
        if (TMApp._inviteSearchTimer) clearTimeout(TMApp._inviteSearchTimer);
        TMApp._inviteSearchTimer = setTimeout(async function () {
            var inp = document.getElementById('invite-user-full');
            var kw = (inp ? inp.value : '').trim();
            var dl = document.getElementById('invite-user-datalist');
            if (kw.length < 2) { if (dl) dl.innerHTML = ''; return; }
            var res = await TMApp.apiCall('/match/users', 'POST', { keyword: kw });
            if (res && res.code === 200 && dl) {
                dl.innerHTML = (res.result || []).map(u => `<option value="${esc(u.username)} [id:${u.id}]"></option>`).join('');
            }
        }, 400);
    };

    // --- SUBTASK CREATE ---
    window.showCreateSubTaskForm = function () {
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canAddSubtask) {
            TMApp.showMsg('Access Denied: You do not have permission to add subtasks.');
            return;
        }
        if (!TMApp.currentTaskId) return;
        var el = document.getElementById('create-subtask-form');
        if (el) el.classList.remove('is-hidden');
    };

    window.handleCreateSubTask = async function (e) {
        if (e) e.preventDefault();
        if (TMApp.taskDetailAccess && !TMApp.taskDetailAccess.canAddSubtask) return;
        var body = {
            title: document.getElementById('sub-title').value,
            description: document.getElementById('sub-desc').value,
            status: document.getElementById('sub-status').value,
            priority: document.getElementById('sub-priority').value,
            deadline: document.getElementById('sub-deadline').value || null,
            parentTaskId: TMApp.currentTaskId
        };
        var res = await TMApp.apiCall('/tasks', 'POST', body);
        if (res && res.code === 200) {
            TMApp.showMsg('Subtask created', 'info');
            await TMApp.openDetail(TMApp.currentTaskId);
            switchTab('subtasks');
            var el = document.getElementById('create-subtask-form');
            if (el) el.classList.add('is-hidden');
        }
    };
})();
