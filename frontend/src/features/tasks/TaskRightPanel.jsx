import React, { useEffect, useState } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskRightPanel({ taskId }) {
    const [task, setTask] = useState(null);
    const [members, setMembers] = useState([]);
    
    // RBAC Capability Map
    const [capabilities, setCapabilities] = useState({});

    useEffect(() => {
        if (!taskId) return;
        fetchDetails();
    }, [taskId]);

    const fetchDetails = async () => {
        const t = await TaskAPI.getTask(taskId);
        setTask(t);
        setCapabilities(t.capabilities || {});
        
        const m = await TaskAPI.getMembers(taskId);
        setMembers(m?.members || []);
    };

    const handlePropertyChange = async (field, value) => {
        if (!capabilities.canEditTask) return;
        await TaskAPI.updateTask(taskId, { ...task, [field]: value });
        fetchDetails();
    };

    const hasSubtasks = task?.subTasks && task.subTasks.length > 0;
    const canEdit = capabilities.canEditTask;

    if (!task) return <div>Loading properties...</div>;

    return (
        <div className="space-y-6">
            {!canEdit && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-xs font-semibold border border-red-200">
                    🔒 You have VIEW-ONLY access to this task.
                </div>
            )}

            <div className="space-y-3">
                <h3 className="font-semibold text-gray-700 uppercase tracking-tight text-xs flex items-center gap-1">
                    Properties
                </h3>
                
                <div className="flex flex-col space-y-1">
                    <label className="text-xs text-gray-500 font-medium">Status</label>
                    <select 
                        disabled={!canEdit || hasSubtasks} 
                        value={task.status} 
                        onChange={e => handlePropertyChange('status', e.target.value)}
                        className={`border rounded p-2 text-sm shadow-sm transition-all focus:ring-2 focus:ring-blue-500 outline-none ${hasSubtasks || !canEdit ? 'bg-gray-100 cursor-not-allowed text-gray-500 border-gray-200' : 'bg-white hover:border-blue-300'}`}
                    >
                        <option value="TODO">TODO</option>
                        <option value="IN_PROGRESS">IN_PROGRESS</option>
                        <option value="DONE">DONE</option>
                    </select>
                    {hasSubtasks && <span className="text-[10px] bg-orange-100 text-orange-700 py-0.5 px-2 rounded-sm italic inline-block w-max mt-1 border border-orange-200">Auto-calculated from subtasks</span>}
                </div>

                <div className="flex flex-col space-y-1">
                    <label className="text-xs text-gray-500 font-medium">Priority</label>
                    <select disabled={!canEdit} value={task.priority} onChange={e => handlePropertyChange('priority', e.target.value)} className={`border rounded p-2 text-sm shadow-sm outline-none bg-white ${!canEdit ? 'bg-gray-100 cursor-not-allowed' : 'focus:ring-2 focus:ring-blue-500 hover:border-blue-300'}`}>
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                    </select>
                </div>
            </div>

            <div className="space-y-3 pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-700 uppercase tracking-tight text-xs flex justify-between items-center">
                    Team Members <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-[10px]">{members.length}</span>
                </h3>

                <ul className="space-y-2">
                    {members.map(m => (
                        <li key={m.id} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            <div>
                                <div className="font-medium text-sm text-gray-800">{m.username}</div>
                                <div className="text-[10px] uppercase mt-0.5 flex items-center gap-1">
                                    <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide">{m.role}</span>
                                    <span className={m.status === 'LEFT' ? 'text-red-500 font-semibold' : m.status === 'PENDING' ? 'text-orange-500 font-semibold' : 'text-green-500 font-semibold'}>• {m.status}</span>
                                </div>
                            </div>
                            
                            {capabilities.canChangeRole && m.status !== 'LEFT' && m.role !== 'OWNER' && (
                                <select 
                                    className="text-xs border border-gray-200 bg-gray-50 hover:bg-gray-100 p-1 rounded outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer" 
                                    value={m.role} 
                                    onChange={(e) => TaskAPI.updateRole(taskId, m.id, e.target.value).then(fetchDetails)}
                                >
                                    <option value="VIEWER">VIEWER</option>
                                    <option value="MEMBER">MEMBER</option>
                                    <option value="EDITOR">EDITOR</option>
                                    <option value="MANAGER">MANAGER</option>
                                </select>
                            )}
                        </li>
                    ))}
                </ul>

                {capabilities.canInviteMembers && (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4 rounded-xl mt-4 shadow-sm">
                        <h4 className="text-xs font-bold mb-2 text-indigo-900 flex items-center gap-1">
                           <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg> Invite User
                        </h4>
                        <InviteForm taskId={taskId} onInviteSuccess={fetchDetails} />
                        <p className="text-[10px] text-blue-600 mt-3 leading-tight opacity-80">Invites applied to this layer map downwards explicitly across all sub-children automatically.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

function InviteForm({ taskId, onInviteSuccess }) {
    const [keyword, setKeyword] = useState('');
    const [results, setResults] = useState([]);
    const [role, setRole] = useState('MEMBER');

    const handleSearch = async (val) => {
        setKeyword(val);
        if (val.length > 2) {
            const matches = await TaskAPI.searchUsers(val);
            setResults(matches || []);
        } else {
             setResults([]);
        }
    };

    const submitInvite = async (userId) => {
        await TaskAPI.inviteMember(taskId, userId, role);
        setKeyword('');
        setResults([]);
        onInviteSuccess();
    };

    return (
        <div className="relative">
            <div className="flex gap-2 mb-1">
                <input value={keyword} onChange={e => handleSearch(e.target.value)} placeholder="Type user name..." className="border border-blue-200 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 p-1.5 w-full text-xs rounded bg-white shadow-sm transition-all" />
                <select value={role} onChange={e => setRole(e.target.value)} className="border border-blue-200 p-1.5 text-xs rounded bg-white font-semibold text-blue-800 shadow-sm cursor-pointer outline-none focus:border-blue-400">
                    <option value="VIEWER">View</option>
                    <option value="MEMBER">Mem</option>
                    <option value="MANAGER">Mgr</option>
                </select>
            </div>
            {results.length > 0 && (
                <div className="absolute z-50 bg-white border border-gray-200 rounded-md shadow-xl max-h-48 overflow-y-auto w-full mt-1 left-0">
                    {results.map(u => (
                        <div key={u.id} onClick={() => submitInvite(u.id)} className="p-2 hover:bg-blue-50 border-b border-gray-50 last:border-0 cursor-pointer text-xs font-semibold text-gray-700 flex justify-between items-center transition-colors">
                            {u.username}
                            <span className="text-[9px] bg-blue-100 text-blue-600 px-1 py-0.5 rounded opacity-0 hover:opacity-100 transition-opacity">Select</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
