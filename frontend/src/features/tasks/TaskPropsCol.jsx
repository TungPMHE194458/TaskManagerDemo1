import React, { useEffect, useState } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskPropsCol({ taskId, refreshTrigger, onRefresh, onClearSelection }) {
    const [task, setTask] = useState(null);
    const [draftTask, setDraftTask] = useState(null);
    const [members, setMembers] = useState([]);
    const [files, setFiles] = useState([]);
    const [capabilities, setCapabilities] = useState({});
    
    // Invite Auth State
    const [isInviting, setIsInviting] = useState(false);
    const [inviteKeyword, setInviteKeyword] = useState('');
    const [inviteResults, setInviteResults] = useState([]);
    const [inviteRole, setInviteRole] = useState('MEMBER');
    const [selectedUser, setSelectedUser] = useState(null);
    const [myUsername, setMyUsername] = useState('');
    const fileRef = React.useRef(null);

    useEffect(() => {
        if (!taskId) return;
        fetchData();
        setIsInviting(false);
        TaskAPI.getProfile().then(res => setMyUsername(res?.username || ''));
    }, [taskId, refreshTrigger]);

    const fetchData = async () => {
        const t = await TaskAPI.getTask(taskId);
        setTask(t);
        setDraftTask(t);
        setCapabilities(t.capabilities || {});
        
        try {
            const m = await TaskAPI.getMembers(taskId);
            setMembers(m?.members || []);
            const f = await TaskAPI.getFiles(taskId);
            setFiles(f || []);
        } catch(e) {}
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        await TaskAPI.uploadFile(taskId, file);
        onRefresh();
        fetchData();
    };

    const handleDeleteFile = async (fileId) => {
        if (!confirm('Delete this file permanently?')) return;
        await TaskAPI.deleteFile(taskId, fileId);
        onRefresh();
        fetchData();
    };

    const handleDownload = async (fileId, fileName) => {
        const blob = await TaskAPI.downloadFile(taskId, fileId);
        const url = window.URL.createObjectURL(new Blob([blob]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
    };

    const handleSearch = async (val) => {
        setInviteKeyword(val);
        setSelectedUser(null);
        if (val.length >= 2) setInviteResults(await TaskAPI.searchUsers(val) || []);
        else setInviteResults([]);
    };

    const submitInvite = async (userId) => {
        if (!userId) return;
        await TaskAPI.inviteMember(taskId, userId, inviteRole);
        setInviteKeyword('');
        setSelectedUser(null);
        setInviteResults([]);
        setIsInviting(false);
        onRefresh();
        fetchData();
    };

    const handleDeleteTask = async () => {
        if(!confirm('Are you sure you want to delete this task?')) return;
        try {
            await TaskAPI.deleteTask(taskId);
            if(onClearSelection) onClearSelection();
            else onRefresh();
        } catch(e) {
            alert(e.response?.data?.message || 'Failed to delete the task.');
        }
    };

    const handleLeaveTask = async () => {
        if(!confirm('Are you sure you want to LEAVE? You will lose access.')) return;
        try {
            await TaskAPI.leaveTask(taskId);
            if(onClearSelection) onClearSelection();
            else onRefresh();
        } catch(e) {
            alert(e.response?.data?.message || 'Failed to leave the task.');
        }
    };

    if (!task || !draftTask) return null;
    const canEdit = capabilities.canEditTask;
    const hasSubtasks = draftTask.subTasks && draftTask.subTasks.length > 0;
    
    // Check if any property is visually changed
    const d1 = task.deadline ? task.deadline.substring(0, 16) : '';
    const d2 = draftTask.deadline ? draftTask.deadline.substring(0, 16) : '';
    const hasPropChanges = task.status !== draftTask.status || task.priority !== draftTask.priority || d1 !== d2;

    return (
        <div className="space-y-6 font-sans text-gray-800 h-full overflow-y-auto pb-10 custom-scrollbar pr-2">
            <h2 className="font-bold text-lg border-b border-gray-200 pb-2 mb-4">Properties</h2>
            
            {/* Status Panel */}
            <div className="space-y-4">
                <div className="grid grid-cols-[5rem_1fr] items-center gap-4">
                    <span className="text-sm font-semibold text-gray-500">Status</span>
                    <div className="w-full relative">
                        <select 
                            disabled={!canEdit || hasSubtasks}
                            value={draftTask.status}
                            onChange={e => setDraftTask({...draftTask, status: e.target.value})}
                            className={`w-full p-1.5 text-xs font-black uppercase rounded-lg border appearance-none outline-none transition-colors ${
                                draftTask.status === 'DONE' ? 'text-green-600 border-green-200 bg-green-50' : 
                                draftTask.status === 'IN_PROGRESS' ? 'text-yellow-700 border-yellow-200 bg-yellow-50' : 
                                'text-gray-500 border-gray-200 bg-gray-50'
                            }`}
                        >
                            <option value="TODO">TODO</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="DONE">DONE</option>
                        </select>
                        {!(!canEdit || hasSubtasks) && <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">▼</div>}
                    </div>
                </div>
                {hasSubtasks && (
                    <div className="ml-[6rem] flex items-center gap-1.5 text-[10px] text-gray-400 my-1 font-medium">
                        <span>🤖</span> Auto-calculated from subtasks
                    </div>
                )}
                
                <div className="grid grid-cols-[5rem_1fr] items-center gap-4">
                    <span className="text-sm font-semibold text-gray-500">Priority</span>
                    <div className="w-full relative">
                         <select 
                            disabled={!canEdit}
                            value={draftTask.priority}
                            onChange={e => setDraftTask({...draftTask, priority: e.target.value})}
                            className={`w-full p-1.5 text-xs font-black uppercase rounded-lg border appearance-none outline-none transition-colors ${
                                draftTask.priority === 'HIGH' ? 'text-red-600 border-red-200 bg-red-50' : 
                                draftTask.priority === 'MEDIUM' ? 'text-orange-600 border-orange-200 bg-orange-50' : 
                                'text-indigo-600 border-indigo-200 bg-indigo-50'
                            }`}
                        >
                            <option value="LOW">LOW</option>
                            <option value="MEDIUM">MEDIUM</option>
                            <option value="HIGH">HIGH</option>
                        </select>
                        {canEdit && <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">▼</div>}
                    </div>
                </div>

                <div className="grid grid-cols-[5rem_1fr] items-center gap-4">
                    <span className="text-sm font-semibold text-gray-500">Deadline</span>
                    <div className="w-full relative">
                        <input 
                            type="datetime-local"
                            disabled={!canEdit}
                            value={draftTask.deadline ? (draftTask.deadline.includes('T') ? draftTask.deadline.substring(0,16) : `${draftTask.deadline}T00:00`) : ''}
                            onChange={e => setDraftTask({...draftTask, deadline: e.target.value})}
                            className={`w-full p-1.5 text-xs font-bold text-gray-700 rounded-lg border outline-none ${!canEdit ? 'bg-gray-100 border-gray-200 cursor-not-allowed' : 'bg-white border-gray-300 hover:border-blue-400 focus:border-blue-500 shadow-sm cursor-pointer'}`}
                        />
                    </div>
                </div>
                
                {hasPropChanges && (
                    <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-gray-100">
                        <button onClick={() => setDraftTask({...task})} className="px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold rounded transition-colors shadow-sm">Cancel</button>
                        <button onClick={() => TaskAPI.updateTask(taskId, draftTask).then(() => { onRefresh(); fetchData(); })} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded transition-colors shadow-sm">Save Form</button>
                    </div>
                )}
            </div>

            {/* Members Panel */}
            <div className="pt-4 border-t border-gray-200 relative">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-[14px] text-gray-800">Members</h3>
                    {capabilities.canInviteMembers && (
                        <button onClick={() => setIsInviting(!isInviting)} className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded shadow-sm transition-colors border border-indigo-200">+ Invite</button>
                    )}
                </div>

                {isInviting && (
                    <div className="mb-4 bg-blue-50 border border-blue-100 p-3 rounded-lg relative z-10 flex flex-col gap-2">
                        <div className="flex gap-2">
                            <input autoFocus value={inviteKeyword} onChange={e => handleSearch(e.target.value)} placeholder="Type name..." className="flex-1 p-1.5 text-xs border rounded outline-none w-full" />
                            <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="w-20 p-1.5 text-xs font-bold border rounded outline-none border-blue-200 text-blue-700 bg-white">
                                <option value="VIEWER">VIEW</option>
                                <option value="MEMBER">MEMB</option>
                                <option value="EDITOR">EDIT</option>
                                <option value="MANAGER">MNGR</option>
                            </select>
                        </div>
                        {inviteResults.length > 0 && !selectedUser && (
                            <div className="bg-white border text-xs shadow-md rounded max-h-32 overflow-y-auto absolute left-3 right-3 top-[3.2rem] z-20">
                                {inviteResults.map(u => (
                                    <div key={u.id} onClick={() => { setSelectedUser(u); setInviteKeyword(u.username); setInviteResults([]); }} className="p-2 hover:bg-blue-50 cursor-pointer font-semibold border-b last:border-0">{u.username}</div>
                                ))}
                            </div>
                        )}
                        <button disabled={!selectedUser} onClick={() => submitInvite(selectedUser?.id)} className={`w-full py-1.5 rounded text-xs font-bold transition-colors ${selectedUser ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                            Send Invite
                        </button>
                    </div>
                )}

                <div className="space-y-3">
                    {members.map(m => (
                        <div key={m.id} className="flex justify-between items-center group">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-xs font-bold shrink-0">
                                    {m.username.substring(0, 2).toUpperCase()}
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-gray-800">{m.username}</span>
                                    <span className="text-[10px] text-gray-400 flex items-center gap-1 font-medium hover:text-gray-600 transition-colors">
                                        <select disabled={!capabilities.canChangeRole || m.role==='OWNER' || m.status==='LEFT'} value={m.role} onChange={(e) => TaskAPI.updateRole(taskId, m.id, e.target.value).then(fetchData)} className="bg-transparent uppercase outline-none font-bold text-gray-400 cursor-pointer appearance-none">
                                            <option value="VIEWER">VIEWER</option>
                                            <option value="MEMBER">MEMBER</option>
                                            <option value="EDITOR">EDITOR</option>
                                            <option value="MANAGER">MANAGER</option>
                                            <option value="OWNER">OWNER</option>
                                        </select>
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide
                                    ${m.status === 'JOINED' ? 'bg-green-100 text-green-700' : m.status === 'PENDING' ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-600'}
                                `}>{m.status}</span>
                                {capabilities.canRemoveMembers && m.status !== 'LEFT' && m.role !== 'OWNER' && (
                                     <span onClick={() => { if(confirm('Remove user?')) TaskAPI.removeMember(taskId, m.id).then(fetchData); }} className="text-red-400 hover:text-red-600 text-xs cursor-pointer font-bold select-none opacity-0 group-hover:opacity-100 transition-opacity">✕</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Files Panel */}
            <div className="pt-6 border-t border-gray-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-[15px] text-gray-800 flex items-center gap-2">
                        Files <span className="text-xs text-gray-400 font-normal">({files.length})</span>
                    </h3>
                    {canEdit && (
                        <div className="relative">
                            <input type="file" ref={fileRef} className="hidden" onChange={handleFileUpload} />
                            <button onClick={() => fileRef.current?.click()} className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded shadow-sm transition-colors border border-blue-200">+ Add File</button>
                        </div>
                    )}
                </div>
                
                <div className="space-y-2">
                    {files.map(f => {
                         const myMemberObj = members.find(m => m.username === myUsername);
                         const isMgOrOwn = myMemberObj?.role === 'MANAGER' || myMemberObj?.role === 'OWNER';

                         return (
                            <div key={f.id} className="flex items-center gap-3 p-2 bg-white border border-gray-100 rounded-lg shadow-sm group">
                                <span className="text-lg">📄</span>
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs font-semibold text-gray-700 truncate" title={f.fileName}>{f.fileName}</div>
                                    <div className="text-[10px] text-gray-400">{(f.fileSize / 1024).toFixed(1)} KB</div>
                                </div>
                                <div className="flex items-center gap-2 pr-1">
                                    <span onClick={() => handleDownload(f.id, f.fileName)} className="text-blue-500 font-bold text-xs opacity-0 group-hover:opacity-100 cursor-pointer p-1 hover:bg-blue-50 rounded">↓</span>
                                    {isMgOrOwn && (
                                        <span onClick={() => handleDeleteFile(f.id)} className="text-red-400 hover:text-red-600 text-[10px] font-bold cursor-pointer opacity-0 group-hover:opacity-100 px-1.5 py-0.5 hover:bg-red-50 rounded">✕</span>
                                    )}
                                </div>
                            </div>
                         );
                    })}
                    {files.length === 0 && <div className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-lg text-center border border-dashed">No files attached yet.</div>}
                </div>
            </div>

            {/* Actions Panel */}
            <div className="pt-6 border-t border-gray-200">
                <h3 className="font-bold text-[15px] text-gray-800 mb-4">Actions</h3>
                <div className="space-y-2">
                    {capabilities.canLeaveTask && (
                        <button onClick={handleLeaveTask} className="w-full flex justify-center items-center gap-2 p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 rounded font-semibold text-sm transition-colors border border-transparent hover:border-gray-200">
                            Leave Task
                        </button>
                    )}
                    {capabilities.canDeleteTask && (
                        <button onClick={handleDeleteTask} className="w-full flex justify-center items-center gap-2 p-2 text-red-500 hover:bg-red-50 rounded font-semibold text-sm transition-colors border border-transparent hover:border-red-100">
                            Delete Task
                        </button>
                    )}
                </div>
            </div>

            <style>{`.custom-scrollbar::-webkit-scrollbar { width: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; }`}</style>
        </div>
    );
}
