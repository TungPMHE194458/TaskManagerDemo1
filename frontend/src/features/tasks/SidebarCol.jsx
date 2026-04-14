import React, { useEffect, useState } from 'react';
import { TaskAPI } from '../../api/taskServices';
import axiosClient from '../../api/axiosClient';

function UserProfileModal({ onClose }) {
    const [profile, setProfile] = useState({ firstName: '', lastName: '', password: '', confirmPassword: '' });
    const [showPasswordChange, setShowPasswordChange] = useState(false);

    useEffect(() => {
        TaskAPI.getProfile().then(res => {
            if (res) {
                setProfile(prev => ({
                    ...prev,
                    firstName: res.firstName || '',
                    lastName: res.lastName || ''
                }));
            }
        });
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        if (profile.password && profile.password !== profile.confirmPassword) {
            alert("Passwords do not match!");
            return;
        }
        try {
            const payload = { firstName: profile.firstName, lastName: profile.lastName };
            if (profile.password) payload.password = profile.password;
            await TaskAPI.updateProfile(payload);
            alert('Profile updated successfully!');
            onClose();
        } catch(err) {
            alert('Error updating profile');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="font-bold text-gray-800">User Settings</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold">✕</button>
                </div>
                <form onSubmit={handleSave} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">First Name</label>
                        <input required className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" value={profile.firstName} onChange={e => setProfile({...profile, firstName: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Last Name</label>
                        <input required className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" value={profile.lastName} onChange={e => setProfile({...profile, lastName: e.target.value})} />
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                        {!showPasswordChange ? (
                            <button type="button" onClick={() => setShowPasswordChange(true)} className="text-xs text-blue-600 hover:text-blue-800 font-bold underline">
                                Change Password
                            </button>
                        ) : (
                            <>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">New Password</label>
                                <input type="password" placeholder="New password" className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500 mb-3" value={profile.password} onChange={e => setProfile({...profile, password: e.target.value})} />
                                
                                <label className="block text-xs font-semibold text-gray-500 mb-1">Confirm Password</label>
                                <input type="password" placeholder="Re-type new password" className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" value={profile.confirmPassword} onChange={e => setProfile({...profile, confirmPassword: e.target.value})} />
                            </>
                        )}
                    </div>
                    <div className="pt-2 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-bold shadow-sm transition-colors">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function CreateTaskModal({ onClose, onCreated }) {
    const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', deadline: '' });

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newTask.title.trim()) return;
        await TaskAPI.createTask({ ...newTask, parentTaskId: null });
        onCreated();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="font-bold text-gray-800">Create New Project</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold">✕</button>
                </div>
                <form onSubmit={handleCreate} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Project Title</label>
                        <input autoFocus required className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" placeholder="e.g. Website Redesign" value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Description</label>
                        <textarea className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500 resize-none h-24" placeholder="What is this project about?" value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} />
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Priority</label>
                            <select className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" value={newTask.priority} onChange={e => setNewTask({...newTask, priority: e.target.value})}>
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Deadline</label>
                            <input type="datetime-local" className="w-full border border-gray-300 rounded p-2 text-sm outline-none focus:border-blue-500" value={newTask.deadline} onChange={e => setNewTask({...newTask, deadline: e.target.value})} />
                        </div>
                    </div>
                    <div className="pt-2 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-bold shadow-sm transition-colors">Create Project</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function InvitationsDropdown({ invitations, onAction }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = React.useRef(null);

    const toggleOpen = (e) => {
        e.stopPropagation();
        setIsOpen(!isOpen);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={toggleOpen} 
                className={`p-2 rounded-lg transition-all duration-200 relative ${isOpen ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'}`}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
                </svg>
            </button>
            {isOpen && (
                <div className="absolute top-full mt-2 w-72 bg-white border border-gray-100 rounded-xl shadow-xl left-0 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center">
                        <span className="font-bold text-gray-700 text-sm">Invitations</span>
                        {invitations.length > 0 && <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-3 py-0.5 rounded-full">{invitations.length}</span>}
                    </div>
                    <div className="max-h-64 overflow-y-auto w-full">
                        {invitations.length === 0 ? (
                            <div className="p-4 text-center text-xs text-gray-400 font-medium">No pending invitations.</div>
                        ) : (
                            invitations.map(inv => (
                                <div key={inv.id} className="p-3 border-b border-gray-50 hover:bg-gray-50 w-full text-left transition-colors">
                                    <div className="font-semibold text-gray-800 text-sm truncate">{inv.title}</div>
                                    <div className="text-[10px] text-gray-400 mb-2 mt-0.5">Invited by <b>{inv.owner?.username || 'System'}</b></div>
                                    <div className="flex gap-2">
                                        <button onClick={() => onAction(inv.id, 'accept')} className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-1.5 rounded text-xs transition-colors">Accept</button>
                                        <button onClick={() => onAction(inv.id, 'reject')} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-1.5 rounded text-xs transition-colors">Decline</button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function SidebarCol({ onSelectRoot, activeRootId, user, onViewChange, currentView, refreshTrigger, onRefresh }) {
    const [roots, setRoots] = useState([]);
    const [invitations, setInvitations] = useState([]);
    
    const count = invitations.length;
    const [showProfileModal, setShowProfileModal] = useState(false);
    
    // Search & Filter state
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterPriority, setFilterPriority] = useState('');
    
    // Create new project state
    const [isCreatingRoot, setIsCreatingRoot] = useState(false);

    const isAdmin = user?.roles?.includes('ADMIN');

    const loadInvitations = () => {
        TaskAPI.getInvitations().then(res => setInvitations(res || []));
    };

    useEffect(() => {
        TaskAPI.getMyTasks().then(res => setRoots(res || []));
        loadInvitations();
    }, [refreshTrigger]);

    const handleInvitationAction = async (taskId, action) => {
        await TaskAPI.respondInvitation(taskId, action);
        loadInvitations();
        refreshRoots();
    };

    const logout = () => {
        localStorage.removeItem('token');
        window.location.reload();
    };

    const refreshRoots = () => TaskAPI.getMyTasks().then(res => setRoots(res || []));

    const filteredRoots = roots.filter(r => {
        if (searchQuery && !r.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        
        const effectiveStatus = r.status || 'TODO';
        const effectivePriority = r.priority || 'MEDIUM';

        if (filterStatus && effectiveStatus !== filterStatus) return false;
        if (filterPriority && effectivePriority !== filterPriority) return false;
        return true;
    });

    return (
        <div className="flex flex-col h-full w-full text-sm relative">
            {/* BRAND */}
            <div className="p-5 font-bold tracking-tight text-xl flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                    <img src="/wetask_logo.png" alt="WeTask Logo" className="w-8 h-8 object-contain" />
                    <span className="bg-gradient-to-br from-blue-600 to-indigo-700 text-transparent bg-clip-text font-black text-xl tracking-tighter">
                        WeTask
                    </span>
                </div>
                <div className="flex items-center gap-4 relative">
                    <div className="relative">
                        <InvitationsDropdown invitations={invitations} onAction={handleInvitationAction} />
                        {count > 0 && (
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full pointer-events-none ring-2 ring-white animate-pulse">
                                {count}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* SEARCH */}
            <div className="px-4 py-3">
                <div className="relative">
                    <input type="text" placeholder="Search tasks..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none transition-all shadow-sm" />
                    <span className="absolute left-2.5 top-2 opacity-40">🔍</span>
                </div>
                <div className="flex gap-2 mt-2">
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-full text-[10px] p-1 border border-gray-200 rounded bg-white font-semibold text-gray-500 outline-none">
                        <option value="">All Statuses</option>
                        <option value="TODO">TODO</option>
                        <option value="IN_PROGRESS">IN PROG</option>
                        <option value="DONE">DONE</option>
                    </select>
                    <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="w-full text-[10px] p-1 border border-gray-200 rounded bg-white font-semibold text-gray-500 outline-none">
                        <option value="">All Priorities</option>
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                    </select>
                </div>
            </div>

            <nav className="flex-1 px-3 space-y-6 mt-2 overflow-y-auto">
                {/* MENU BLOCK */}
                <div>
                    <div className="px-2 font-semibold text-[11px] uppercase tracking-wider text-gray-400 mb-2">Main Menu</div>
                    <button 
                        onClick={() => onViewChange('tasks')}
                        className={`w-full text-left px-2 py-1.5 rounded-md flex items-center gap-2 font-medium mt-1 ${currentView === 'tasks' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100 text-gray-600'}`}
                    >
                        <span>📋</span> My Tasks
                    </button>
                    {isAdmin && (
                        <button 
                            onClick={() => onViewChange('admin')}
                            className={`w-full text-left px-2 py-1.5 rounded-md flex items-center gap-2 font-medium mt-1 ${currentView === 'admin' ? 'bg-purple-50 text-purple-700' : 'hover:bg-gray-100 text-gray-600'}`}
                        >
                            <span>🛡️</span> Admin Panel
                        </button>
                    )}
                </div>

                {/* DYNAMIC SUBTASKS FOLDERS */}
                <div>
                    <div className="px-2 font-semibold text-[11px] uppercase tracking-wider text-gray-400 mb-2 flex justify-between items-center group">
                        Folders
                        <span onClick={() => setIsCreatingRoot(true)} className="cursor-pointer text-blue-500 opacity-0 group-hover:opacity-100 hover:text-blue-700 transition-opacity">
                            + Add Folders
                        </span>
                    </div>
                    {isCreatingRoot && (
                        <CreateTaskModal 
                            onClose={() => setIsCreatingRoot(false)} 
                            onCreated={() => { refreshRoots(); onRefresh(); }}
                        />
                    )}

                    <ul className="space-y-0.5 pr-2 custom-scrollbar max-h-96 overflow-y-auto">
                        {[...filteredRoots].sort((a,b) => {
                             const pMap = { HIGH: 1, MEDIUM: 2, LOW: 3 };
                             return (pMap[a.priority] || 4) - (pMap[b.priority] || 4);
                        }).map(t => (
                            <li key={t.id}>
                                <button 
                                    onClick={() => onSelectRoot(t.id)} 
                                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 font-semibold transition-all border ${activeRootId === t.id && currentView === 'tasks' ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-100' : 'hover:bg-gray-100 text-gray-600 border-transparent'}`}
                                >
                                    <span className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ring-2 ring-offset-2 ${
                                        t.status === 'DONE' ? 'bg-green-500 ring-green-100' : 
                                        t.status === 'IN_PROGRESS' ? 'bg-yellow-500 ring-yellow-100' : 
                                        'bg-gray-400 ring-gray-100'
                                    }`}></span>
                                    <span className="truncate max-w-[85%]">{t.title}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </nav>

            {/* PERSISTENT FOOTER FOR PROFILE & LOGOUT */}
            <div className="mt-auto p-4 border-t border-gray-200 flex items-center justify-between bg-white text-sm shrink-0">
                 <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setShowProfileModal(true)}>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 text-blue-700 font-bold flex items-center justify-center group-hover:ring-2 group-hover:ring-blue-300 transition-all uppercase">
                          {user?.username?.substring(0,2) || '??'}
                      </div>
                      <span className="font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">My Profile</span>
                 </div>
                 <button onClick={logout} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-2 rounded transition-colors tooltip" title="Log Out">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                 </button>
            </div>

            {/* Profile Modal */}
            {showProfileModal && <UserProfileModal onClose={() => setShowProfileModal(false)} />}
        </div>
    );
}
