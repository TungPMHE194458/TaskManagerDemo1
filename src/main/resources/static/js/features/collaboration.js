(function() {
    'use strict';
    window.TMApp = window.TMApp || {};

    let chatInterval = null;

    /** Returns the current task ID from the global state. */
    TMApp.getCurrentTaskId = function() {
        return TMApp.currentTaskId || null;
    };

    // --- TAB SWITCHING ---
    window.switchTab = function(tabId) {
        const tabs = document.querySelectorAll('.tm-tab');
        const contents = document.querySelectorAll('.tm-tab-content');
        if (!tabs.length) return;

        tabs.forEach(t => t.classList.remove('is-active'));
        contents.forEach(c => c.classList.add('is-hidden'));

        const activeTab = document.querySelector(`.tm-tab[data-tab="${tabId}"]`);
        const activeContent = document.getElementById(`tab-${tabId}`);
        
        if (activeTab) activeTab.classList.add('is-active');
        if (activeContent) activeContent.classList.remove('is-hidden');

        if (tabId === 'chat') {
            loadChatMessages();
            startChatPolling();
        } else {
            stopChatPolling();
        }

        if (tabId === 'files') {
            loadFiles();
        }
    };

    function startChatPolling() {
        stopChatPolling();
        chatInterval = setInterval(loadChatMessages, 5000);
    }

    window.stopChatPolling = function() {
        if (chatInterval) {
            clearInterval(chatInterval);
            chatInterval = null;
        }
    }

    // --- CHAT ---
    async function loadChatMessages() {
        const taskId = TMApp.getCurrentTaskId();
        if (!taskId) return;

        const container = document.getElementById('chat-messages');
        const showLoading = !container.children.length; // Only show loading if first load
        
        if (showLoading) {
            container.innerHTML = '<div class="tm-chat-loading"><div class="tm-spinner"></div><span>Loading messages...</span></div>';
        }

        try {
            const res = await TMApp.apiCall(`/tasks/${taskId}/messages?size=50`);
            // Robust data extraction: check result.content (Spring Page) or direct result (Array)
            let messages = [];
            if (res && res.result) {
                if (Array.isArray(res.result.content)) {
                    messages = res.result.content;
                } else if (Array.isArray(res.result)) {
                    messages = res.result;
                }
            } else if (Array.isArray(res)) {
                messages = res;
            }
            
            messages.reverse();
            renderMessages(messages);
        } catch (err) {
            console.error('Chat load error:', err);
            if (showLoading) container.innerHTML = '<div class="tm-muted">Error loading messages.</div>';
        }
    }

    function renderMessages(messages) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        if (!messages || messages.length === 0) {
            container.innerHTML = `
                <div style="padding:3rem 1rem; text-align:center; color:var(--tm-text-muted);">
                    <div style="font-size:2rem; margin-bottom:1rem; opacity:0.8;">🚀</div>
                    <p style="font-weight:600; margin-bottom:0.25rem;">No messages yet.</p>
                    <p style="font-size:0.85rem; opacity:0.6;">Start the conversation with your team!</p>
                </div>`;
            return;
        }

        const currentUserId = String(TMApp.getCurrentUserId() || localStorage.getItem('userId') || '');
        const currentUsername = (localStorage.getItem('username') || '').trim().toLowerCase();
        
        // Smart scroll detection
        const lastMsg = messages[messages.length - 1];
        const isSelfSent = lastMsg && lastMsg.sender && (String(lastMsg.sender.id) === currentUserId || (lastMsg.sender.username && lastMsg.sender.username.toLowerCase() === currentUsername));
        const atBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
        const shouldScroll = atBottom || isSelfSent;

        let html = '';
        let currentGroup = null;

        messages.forEach((msg, idx) => {
            try {
                if (!msg) return;
                const sender = msg.sender || {};
                const senderId = String(sender.id || 'system');
                const senderUsername = (sender.username || 'system').toLowerCase();
                
                const isMe = (senderId === currentUserId && currentUserId !== '') || (senderUsername !== '' && senderUsername === currentUsername);
                
                // Format time
                let dateObj;
                if (Array.isArray(msg.timestamp)) {
                    dateObj = new Date(msg.timestamp[0], msg.timestamp[1] - 1, msg.timestamp[2], msg.timestamp[3], msg.timestamp[4], msg.timestamp[5]);
                } else {
                    dateObj = new Date(String(msg.timestamp).replace(' ', 'T'));
                }
                const timeStr = isNaN(dateObj.getTime()) ? '' : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                const timeGap = currentGroup ? (dateObj - currentGroup.startTime) / 1000 / 60 : 0;
                const isNewGroup = !currentGroup || currentGroup.senderId !== senderId || timeGap > 5;

                if (isNewGroup) {
                    if (currentGroup) html += '</div>';
                    currentGroup = { senderId, startTime: dateObj };
                    const senderDisplay = sender.username || 'Member';
                    
                    html += `
                        <div class="tm-chat-group ${isMe ? 'tm-chat-group--me' : 'tm-chat-group--other'}">
                            <div class="tm-chat-bubble__meta">
                                <span>${isMe ? 'You' : TMApp.escapeHtml(senderDisplay)}</span>
                                <span style="margin-left:0.5rem; opacity:0.5; font-weight:400; font-size: 0.7rem;">${timeStr}</span>
                            </div>`;
                }

                html += `
                    <div class="tm-chat-bubble ${isMe ? 'tm-chat-bubble--me' : 'tm-chat-bubble--other'}">
                        <div class="tm-chat-bubble__content">${TMApp.escapeHtml(msg.content)}</div>
                    </div>`;
            } catch (err) {
                console.error('Error rendering individual message:', err);
            }
        });

        if (currentGroup) html += '</div>';
        container.innerHTML = html;
        
        if (shouldScroll) {
            setTimeout(() => {
                container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
            }, 100);
        }
    }

    window.sendChatMessage = async function() {
        const textarea = document.getElementById('chat-textarea');
        const content = (textarea.value || '').trim();
        const taskId = TMApp.getCurrentTaskId();

        if (!content || !taskId) return;

        try {
            await TMApp.apiCall(`/tasks/${taskId}/messages`, 'POST', { content });
            textarea.value = '';
            loadChatMessages();
        } catch (err) {
            // Error handled by apiCall
        }
    };

    // --- FILES ---
    async function loadFiles() {
        const taskId = TMApp.getCurrentTaskId();
        try {
            const res = await TMApp.apiCall(`/tasks/${taskId}/files`);
            if (res && res.result) renderFiles(res.result);
        } catch (err) {
            console.error('Files load error:', err);
        }
    }

    function renderFiles(files) {
        const container = document.getElementById('file-list');
        if (!container) return;

        if (!files || files.length === 0) {
            container.innerHTML = '<p class="tm-muted">No files attached yet.</p>';
            return;
        }

        container.innerHTML = files.map(file => `
            <div class="tm-file-card" onclick="downloadFile(${file.id}, '${file.fileName}')" style="display:flex; flex-direction:column; padding: 1rem; position:relative; overflow:hidden;">
                <div style="position:absolute; top:0; left:0; width:4px; height:100%; background:var(--tm-accent-dim);"></div>
                <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
                    <div style="width:42px; height:42px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:center; font-size:1.4rem;">
                        ${getFileIcon(file.fileName)}
                    </div>
                    <div style="flex:1; min-width:0;">
                        <div class="tm-file-card__name" style="font-weight:700; font-size:0.9rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${TMApp.escapeHtml(file.fileName)}</div>
                        <div style="font-size:0.75rem; color:var(--tm-text-muted);">${(file.fileSize / 1024).toFixed(1)} KB</div>
                    </div>
                </div>
                <div style="display:flex; justify-content:flex-end;">
                    <button class="tm-btn tm-btn--sm tm-btn--ghost" style="padding: 0.25rem 0.5rem; font-size:0.7rem; border-color:rgba(255,255,255,0.05);">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:0.3rem;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        Download
                    </button>
                </div>
            </div>
        `).join('');
    }

    function getFileIcon(name) {
        const ext = (name || '').split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(ext)) return '🖼️';
        if (['pdf'].includes(ext)) return '📕';
        if (['doc', 'docx'].includes(ext)) return '📘';
        if (['zip', 'rar', '7z'].includes(ext)) return '📦';
        return '📄';
    }

    window.handleFileUpload = async function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const taskId = TMApp.getCurrentTaskId();
        const formData = new FormData();
        formData.append('file', file);

        try {
            TMApp.showMsg('Uploading file...', 'info');
            const res = await fetch(`${TMApp.getApiBase()}/tasks/${taskId}/files`, {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + TMApp.getToken()
                },
                body: formData
            });
            if (!res.ok) throw new Error('Upload failed');
            TMApp.showMsg('File uploaded!', 'info');
            loadFiles();
        } catch (err) {
            TMApp.showMsg('File upload failed.');
        }
    };

    window.downloadFile = function(fileId, fileName) {
        const taskId = TMApp.getCurrentTaskId();
        const url = `${TMApp.getApiBase()}/tasks/${taskId}/files/${fileId}`;
        
        fetch(url, {
            headers: { 'Authorization': 'Bearer ' + TMApp.getToken() }
        })
        .then(res => {
            if (!res.ok) throw new Error('Download failed');
            return res.blob();
        })
        .then(blob => {
            const link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);
            link.download = fileName;
            link.click();
        })
        .catch(err => TMApp.showMsg('Download failed.'));
    };

    // --- NOTIFICATIONS ---
    TMApp.loadNotifications = async function() {
        const list = document.getElementById('notification-list');
        if (list) list.innerHTML = '<p class="tm-muted">Loading notifications...</p>';
        
        try {
            const data = await TMApp.apiCall('/notifications?size=20');
            if (data && data.content) {
                renderNotifications(data.content);
            } else if (data && data.result) {
                renderNotifications(data.result);
            }
        } catch (err) {
            console.error('Notifications load error:', err);
        }
    };

    function renderNotifications(notifs) {
        const container = document.getElementById('notification-list');
        if (!container) return;

        if (!notifs || notifs.length === 0) {
            container.innerHTML = '<p class="tm-muted">No notifications found.</p>';
            return;
        }

        container.innerHTML = notifs.map(n => {
            let payload = {};
            try { payload = JSON.parse(n.payload); } catch(e) {}
            
            return `
                <div class="tm-notification-item ${n.isRead ? '' : 'tm-notification-item--unread'}" onclick="handleNotifClick(${n.id}, '${n.type}', ${payload.taskId || 'null'})">
                    ${n.isRead ? '' : '<div class="tm-notification-dot"></div>'}
                    <div style="flex:1">
                        <div style="font-weight:700; font-size:0.85rem; color:var(--tm-accent); margin-bottom:0.15rem;">${n.type.replace(/_/g, ' ')}</div>
                        <div style="font-size:0.9rem;">${formatNotifText(n.type, payload)}</div>
                        <div style="font-size:0.75rem; color:var(--tm-text-muted); margin-top:0.35rem;">${new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function formatNotifText(type, payload) {
        switch(type) {
            case 'TASK_ASSIGNED': return `You were added to task: <b>${payload.taskTitle}</b>`;
            case 'NEW_MESSAGE': return `New chat in <b>${payload.taskTitle}</b>`;
            case 'FILE_UPLOADED': return `New file in <b>${payload.taskTitle}</b>`;
            case 'INVITE_REJECTED': return `${payload.username} rejected invite to ${payload.taskTitle}`;
            default: return 'Action update received';
        }
    }

    window.handleNotifClick = async function(id, type, taskId) {
        try {
            await TMApp.apiCall(`/notifications/${id}/read`, 'POST');
            if (taskId) {
                TMApp.openDetail(taskId);
            } else {
                TMApp.loadNotifications();
            }
        } catch(e) {}
    };

    window.markAllNotificationsAsRead = async function() {
        TMApp.showMsg('Functionality coming soon', 'info');
    };

    function updateNotifBadge(count) {
        const el = document.getElementById('notif-count');
        if (el) {
            el.innerText = count > 99 ? '99+' : count;
            el.style.display = count > 0 ? 'flex' : 'none';
        }
    }

    // Auto-poll notifications every 30s
    let notifInterval = setInterval(async () => {
        if (!TMApp.getToken()) return;
        try {
            const countRes = await TMApp.apiCall('/notifications/unread-count');
            if (countRes && typeof countRes.result === 'number') {
                updateNotifBadge(countRes.result);
            } else if (typeof countRes === 'number') {
                updateNotifBadge(countRes);
            }
        } catch(e) {}
    }, 30000);

})();
