import React, { useState, useEffect } from 'react';
import SidebarCol from '../features/tasks/SidebarCol';
import TaskListCol from '../features/tasks/TaskListCol';
import TaskMainCol from '../features/tasks/TaskMainCol';
import TaskPropsCol from '../features/tasks/TaskPropsCol';
import { TaskAPI } from '../api/taskServices';

function AdminUserManager() {
    const [users, setUsers] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newUser, setNewUser] = useState({ username: '', password: '', firstName: '', lastName: '', roles: ['USER'] });

    useEffect(() => { loadUsers(); }, []);
    const loadUsers = () => TaskAPI.getAllUsers().then(res => setUsers(res || []));

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this user?')) return;
        await TaskAPI.deleteUser(id);
        loadUsers();
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            await TaskAPI.addUser(newUser);
            setShowAddModal(false);
            setNewUser({ username: '', password: '', firstName: '', lastName: '', roles: ['USER'] });
            loadUsers();
        } catch (err) {
            alert('Error adding user. Check constraints (e.g. username length, password complexity).');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border shadow-sm">
                <div>
                    <h3 className="text-xl font-bold text-gray-800">User Management</h3>
                    <p className="text-sm text-gray-400">Manage all registered users and their system roles.</p>
                </div>
                <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg shadow-lg shadow-blue-200 transition-all">+ Add User</button>
            </div>

            <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b text-gray-500 font-bold uppercase text-[10px] tracking-widest">
                        <tr>
                            <th className="px-6 py-4">ID</th>
                            <th className="px-6 py-4">Username</th>
                            <th className="px-6 py-4">Full Name</th>
                            <th className="px-6 py-4">Roles</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {users.map(u => (
                            <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                                <td className="px-6 py-4 font-mono text-gray-400">#{u.id}</td>
                                <td className="px-6 py-4 font-bold text-gray-800">{u.username}</td>
                                <td className="px-6 py-4 text-gray-600">{u.firstName} {u.lastName}</td>
                                <td className="px-6 py-4">
                                    <div className="flex gap-1">
                                        {u.roles?.map(r => (
                                            <span key={r} className={`px-2 py-0.5 rounded text-[10px] font-bold ${r === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>{r}</span>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button onClick={() => handleDelete(u.id)} className="text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors">Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <form onSubmit={handleAdd} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in slide-in-from-bottom-4">
                        <div className="px-8 py-6 border-b bg-gray-50/50">
                            <h3 className="text-xl font-bold text-gray-800">Register New User</h3>
                        </div>
                        <div className="p-8 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">First Name</label>
                                    <input required className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={newUser.firstName} onChange={e => setNewUser({...newUser, firstName: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Last Name</label>
                                    <input required className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={newUser.lastName} onChange={e => setNewUser({...newUser, lastName: e.target.value})} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Username</label>
                                <input required className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Password</label>
                                <input type="password" required className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">System Role</label>
                                <select className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none" value={newUser.roles[0]} onChange={e => setNewUser({...newUser, roles: [e.target.value]})}>
                                    <option value="USER">Standard User</option>
                                    <option value="ADMIN">System Admin</option>
                                </select>
                            </div>
                        </div>
                        <div className="px-8 py-6 bg-gray-50 flex justify-end gap-3">
                            <button type="button" onClick={() => setShowAddModal(false)} className="px-6 py-2 text-sm font-bold text-gray-500 hover:text-gray-700">Cancel</button>
                            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-2 rounded-lg shadow-lg shadow-blue-100 transition-all">Create Account</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

function AdminTaskManager() {
    const [tasks, setTasks] = useState([]);
    useEffect(() => { loadTasks(); }, []);
    const loadTasks = () => TaskAPI.getAllTasks().then(res => setTasks(res || []));

    const handleDelete = async (id) => {
        if (!confirm('Permanently delete this project and all its subtasks?')) return;
        await TaskAPI.deleteTask(id);
        loadTasks();
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border shadow-sm">
                <h3 className="text-xl font-bold text-gray-800">Global Task Repository</h3>
                <p className="text-sm text-gray-400 font-medium">Monitoring {tasks.length} tasks across all organizational projects.</p>
            </div>

            <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b text-gray-500 font-bold uppercase text-[10px] tracking-widest">
                        <tr>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Title</th>
                            <th className="px-6 py-4">Owner</th>
                            <th className="px-6 py-4">Deadline</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {tasks.map(t => (
                            <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
                                <td className="px-6 py-4">
                                     <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-tight border ${t.status === 'DONE' ? 'bg-green-100 text-green-700 border-green-200' : t.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                                        {t.status ? t.status.replace('_', ' ') : 'TODO'}
                                     </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="font-bold text-gray-800 mb-0.5">{t.title}</div>
                                    <div className="text-[10px] text-gray-400 truncate max-w-xs">{t.description || 'No description'}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-700 uppercase">
                                            {t.owner?.username?.substring(0,2) || '??'}
                                        </div>
                                        <span className="font-medium text-gray-700">{t.owner?.username || 'Orphaned'}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-500 font-medium">
                                    {t.deadline ? new Date(t.deadline).toLocaleDateString() : '—'}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button onClick={() => handleDelete(t.id)} className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-all">Force Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function AdminView() {
    const [subView, setSubView] = useState('users');

    return (
        <div className="col-span-3 h-full bg-gray-50/50 flex flex-col overflow-y-auto p-12 custom-scrollbar">
            <div className="max-w-6xl mx-auto w-full">
                <div className="mb-10">
                    <h2 className="text-4xl font-black text-gray-900 tracking-tight mb-2">System Administration</h2>
                    <p className="text-gray-500 font-medium">Global oversight and infrastructure management.</p>
                </div>

                <div className="flex gap-4 mb-8">
                    <button 
                        onClick={() => setSubView('users')}
                        className={`px-8 py-3 rounded-xl font-bold text-sm transition-all border ${subView === 'users' ? 'bg-white text-blue-600 border-blue-200 shadow-md ring-4 ring-blue-50' : 'bg-transparent text-gray-500 border-transparent hover:bg-gray-100'}`}
                    >
                        👥 Users Console
                    </button>
                    <button 
                        onClick={() => setSubView('tasks')}
                        className={`px-8 py-3 rounded-xl font-bold text-sm transition-all border ${subView === 'tasks' ? 'bg-white text-indigo-600 border-indigo-200 shadow-md ring-4 ring-indigo-50' : 'bg-transparent text-gray-500 border-transparent hover:bg-gray-100'}`}
                    >
                        🗂️ Task Inspector
                    </button>
                </div>

                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    {subView === 'users' ? <AdminUserManager /> : <AdminTaskManager />}
                </div>
            </div>
        </div>
    );
}

export default function DashboardLayout({ user }) {
    // State management coordinating the 4 columns
    const [selectedRootId, setSelectedRootId] = useState(null); // Triggers Col 2
    const [selectedTaskId, setSelectedTaskId] = useState(null); // Triggers Col 3 & 4
    const [showMobileProps, setShowMobileProps] = useState(false);
    const [view, setView] = useState('tasks'); // 'tasks' or 'admin'
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleRefresh = () => setRefreshTrigger(prev => prev + 1);

    const handleSelectRoot = (id) => {
        setView('tasks');
        setSelectedRootId(id);
        setSelectedTaskId(id); // Now selecting a "folder" also selects it for details
    };

    const handleDrillDown = (childId) => {
        setSelectedRootId(childId); // Enter the subtask
        setSelectedTaskId(childId); // And show its details
    };

    const handleBack = (parentId, currentRootId) => {
        setSelectedRootId(parentId);
        setSelectedTaskId(currentRootId);
    };

    const isMobileCol1 = !selectedRootId && !selectedTaskId;
    const isMobileCol2 = !!selectedRootId && !selectedTaskId;
    const isMobileCol3 = !!selectedTaskId && !showMobileProps;
    const isMobileCol4 = !!selectedTaskId && showMobileProps;

    const isAdmin = user?.roles?.includes('ADMIN');

    return (
        <div className="flex h-[100dvh] bg-white text-gray-800 font-sans overflow-hidden w-full">
            {/* GRID LAYOUT FOR DESKTOP, ONE COL FOR MOBILE */}
            <div className="w-full h-full flex flex-col md:grid md:grid-cols-[14rem_16rem_1fr_20rem] xl:grid-cols-[15rem_17rem_1fr_23rem] md:divide-x md:divide-gray-200">
                
                {/* COLUMN 1: Navigation Sidebar */}
                <div className={`${isMobileCol1 ? 'flex' : 'hidden'} md:flex w-full h-full bg-gray-50/50 flex-col relative z-30`}>
                    <SidebarCol 
                        onSelectRoot={handleSelectRoot} 
                        activeRootId={selectedRootId} 
                        user={user} 
                        onViewChange={(v) => {
                            if (v === 'tasks') {
                                setSelectedRootId(null);
                                setSelectedTaskId(null);
                            }
                            setView(v);
                        }} 
                        currentView={view} 
                        refreshTrigger={refreshTrigger}
                        onRefresh={handleRefresh}
                    />
                </div>

                {/* Main Content Area (Col 2, 3, 4) */}
                {view === 'admin' && isAdmin ? (
                    <AdminView />
                ) : (
                    <>
                        {/* COLUMN 2: Contextual Master List */}
                        <div className={`${isMobileCol2 ? 'flex' : 'hidden'} md:flex w-full h-full bg-white flex-col overflow-y-auto relative`}>
                            <TaskListCol 
                                rootId={selectedRootId} 
                                onSelectTask={setSelectedTaskId} 
                                activeTaskId={selectedTaskId}
                                onBack={handleBack}
                                onDrillDown={handleDrillDown}
                                refreshTrigger={refreshTrigger}
                                onRefresh={handleRefresh}
                            />
                        </div>

                        {/* COLUMN 3: Main Detailed Task Viewer */}
                        <div className={`${isMobileCol3 ? 'flex' : 'hidden'} md:flex w-full h-full bg-white flex-col overflow-y-auto relative`}>
                            {selectedTaskId ? (
                                <>
                                    <TaskMainCol 
                                        taskId={selectedTaskId} 
                                        onDrillDown={handleDrillDown} 
                                        onBack={handleBack}
                                        rootId={selectedRootId}
                                        refreshTrigger={refreshTrigger}
                                        onRefresh={handleRefresh}
                                    />
                                    <button className="md:hidden fixed bottom-6 right-6 bg-indigo-600 text-white shadow-[0_4px_20px_rgba(79,70,229,0.5)] rounded-full px-5 py-3 font-extrabold z-50 flex items-center gap-2 border-2 border-indigo-200" onClick={() => setShowMobileProps(true)}>
                                        Properties
                                    </button>
                                </>
                            ) : (
                                <div className="m-auto text-gray-400 text-sm flex flex-col items-center">
                                    <span className="text-4xl mb-4">🗂️</span>
                                    Select a task to view its details
                                </div>
                            )}
                        </div>

                        {/* COLUMN 4: Properties & Members Panel */}
                        <div className={`${isMobileCol4 ? 'flex' : 'hidden'} md:flex w-full h-full bg-gray-50/30 flex-col overflow-y-auto p-5 relative`}>
                            {selectedTaskId && (
                                <>
                                    <TaskPropsCol 
                                        taskId={selectedTaskId} 
                                        refreshTrigger={refreshTrigger} 
                                        onRefresh={handleRefresh} 
                                        onClearSelection={() => {
                                            setSelectedRootId(null);
                                            setSelectedTaskId(null);
                                            handleRefresh();
                                        }}
                                    />
                                    <button className="md:hidden fixed bottom-6 right-6 bg-gray-800 text-white shadow-xl rounded-full px-6 py-3 font-extrabold z-50 ring-4 ring-gray-100" onClick={() => setShowMobileProps(false)}>
                                        Done
                                    </button>
                                </>
                            )}
                        </div>
                    </>
                )}

            </div>
        </div>
    );
}
