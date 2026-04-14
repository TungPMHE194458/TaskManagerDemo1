import React, { useEffect, useState, useRef } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskMainCol({ taskId, onDrillDown, onBack, rootId, refreshTrigger, onRefresh }) {
    const [task, setTask] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputMsg, setInputMsg] = useState('');
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [isEditingDesc, setIsEditingDesc] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [isAddingSub, setIsAddingSub] = useState(false);
    const [newSubTask, setNewSubTask] = useState({ title: '', description: '', priority: 'MEDIUM', status: 'TODO', deadline: '' });
    const [myUsername, setMyUsername] = useState('');
    
    // Pagination for messages
    const [page, setPage] = useState(0);
    const [isLastPage, setIsLastPage] = useState(false);

    const fileRef = useRef(null);

    useEffect(() => {
        setMessages([]);
        setPage(0);
        setIsLastPage(false);
        fetchData();
        TaskAPI.getProfile().then(res => setMyUsername(res?.username || ''));
    }, [taskId, refreshTrigger]);

    const fetchData = async () => {
        setTask(await TaskAPI.getTask(taskId));
        const res = await TaskAPI.getMessages(taskId, 0, 20);
        setMessages(res?.content || []);
        setIsLastPage(res?.last || false);
    };

    const loadMore = async () => {
        const nextPage = page + 1;
        const res = await TaskAPI.getMessages(taskId, nextPage, 20);
        setMessages(prev => [...prev, ...(res?.content || [])]);
        setPage(nextPage);
        setIsLastPage(res?.last || false);
    };

    const handleSendMessage = async (e) => {
        if (e.key !== 'Enter' || !inputMsg.trim() || e.shiftKey) return;
        e.preventDefault();
        await TaskAPI.sendMessage(taskId, inputMsg);
        setInputMsg('');
        const res = await TaskAPI.getMessages(taskId, 0, 20);
        setMessages(res?.content || []);
        setPage(0); // Reset pagination on new message
        setIsLastPage(res?.last || false);
        // Messages don't strictly need onRefresh usually, but good to have if we have unread counts
    };

    const handleDeleteMessage = async (msgId) => {
        if(!confirm('Delete this message?')) return;
        await TaskAPI.deleteMessage(taskId, msgId);
        const res = await TaskAPI.getMessages(taskId, 0, 20);
        setMessages(res?.content || []);
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        await TaskAPI.uploadFile(taskId, file);
        onRefresh();
        alert('File uploaded successfully! Check Properties Panel.');
    };

    const handleUpdate = async (field, value) => {
        await TaskAPI.updateTask(taskId, { ...task, [field]: value });
        onRefresh();
        fetchData();
    };

    const handleCreateSub = async (e) => {
        if (!newSubTask.title.trim()) return setIsAddingSub(false);
        await TaskAPI.createTask({ ...newSubTask, parentTaskId: taskId });
        setNewSubTask({ title: '', description: '', priority: 'MEDIUM', deadline: '' });
        setIsAddingSub(false);
        onRefresh();
        fetchData();
    };

    if (!task) return null;
    const canEdit = task.capabilities?.canEditTask;

    return (
        <div className="flex flex-col h-full bg-white relative">
            {/* Nav Header */}
            <div className="px-8 py-5 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-4 group w-full">
                    <span 
                        onClick={() => {
                            if (task.parentTaskId) onBack(task.parentTaskId, task.parentTaskId);
                            else onBack(null, null);
                        }} 
                        className="text-xl font-light text-gray-400 cursor-pointer hover:text-gray-600 shrink-0" 
                        title="Go back"
                    >←</span>
                    {isEditingTitle && canEdit ? (
                        <div className="flex-1">
                            <input 
                                autoFocus
                                value={editTitle}
                                onChange={e => setEditTitle(e.target.value)}
                                className="text-3xl font-bold text-gray-800 tracking-tight outline-none border-b-2 border-blue-500 bg-blue-50 w-full mb-2 p-1"
                            />
                            <div className="flex gap-2">
                                <button onClick={() => { setIsEditingTitle(false); handleUpdate('title', editTitle); }} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded shadow-sm">Save</button>
                                <button onClick={() => setIsEditingTitle(false)} className="px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-semibold rounded shadow-sm">Cancel</button>
                            </div>
                        </div>
                    ) : (
                        <h1 onClick={() => { setEditTitle(task.title); setIsEditingTitle(true); }} className="text-3xl font-bold text-gray-800 tracking-tight cursor-pointer hover:bg-gray-50 rounded px-1 transition-colors">{task.title}</h1>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pb-10">
                {/* Meta block */}
                <div className="px-8 py-6 mb-2">
                    <span className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        task.status === 'DONE' 
                        ? 'bg-green-100 text-green-700 border-green-200' 
                        : task.status === 'IN_PROGRESS' 
                        ? 'bg-yellow-100 text-yellow-700 border-yellow-200' 
                        : 'bg-gray-100 text-gray-500 border-gray-200'
                    }`}>
                        {(task.status || 'TODO').replace('_', ' ')}
                    </span>
                    <div className="grid grid-cols-2 mt-6 max-w-lg gap-8 border-b border-gray-100 pb-6">
                        <div>
                            <p className="text-xs text-gray-400 mb-1.5 font-bold uppercase tracking-tight">Priority</p>
                            <span className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-tighter border ${
                                task.priority === 'HIGH' ? 'bg-red-100 text-red-600 border-red-200' : 
                                task.priority === 'MEDIUM' ? 'bg-orange-100 text-orange-600 border-orange-200' : 
                                'bg-indigo-100 text-indigo-600 border-indigo-200'
                            }`}>
                                {(task.priority || 'MEDIUM').toLowerCase()}
                            </span>
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 mb-1">Deadline</p>
                            <span className="text-sm font-bold text-gray-800">{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}</span>
                        </div>
                    </div>
                </div>

                {/* Description */}
                <div className="px-8 mb-8 group">
                    <h3 className="font-semibold text-lg text-gray-800 mb-2 flex items-center justify-between pointer-events-none">
                        Description
                        {canEdit && !isEditingDesc && <span className="text-xs text-blue-500 opacity-0 group-hover:opacity-100 cursor-pointer pointer-events-auto" onClick={() => { setEditDesc(task.description || ''); setIsEditingDesc(true); }}>Edit</span>}
                    </h3>
                    {isEditingDesc && canEdit ? (
                        <div>
                            <textarea 
                                autoFocus
                                value={editDesc}
                                onChange={e => setEditDesc(e.target.value)}
                                className="w-full h-32 border border-blue-300 rounded p-3 outline-none focus:ring-2 focus:ring-blue-100 bg-gray-50 text-[15px] mb-2 shadow-inner" 
                            />
                            <div className="flex gap-2 justify-end">
                                <button onClick={() => setIsEditingDesc(false)} className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-semibold rounded shadow-sm transition-colors">Cancel</button>
                                <button onClick={() => { setIsEditingDesc(false); handleUpdate('description', editDesc); }} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded shadow-sm transition-colors">Save</button>
                            </div>
                        </div>
                    ) : (
                        <p onClick={() => { setEditDesc(task.description || ''); setIsEditingDesc(true); }} className="text-gray-600 text-[15px] leading-relaxed max-w-2xl whitespace-pre-wrap cursor-pointer hover:bg-gray-50 p-2 -ml-2 rounded min-h-[3rem]">
                            {task.description || <span className="italic text-gray-400">Click to add description...</span>}
                        </p>
                    )}
                </div>

                {/* Embedded Subtasks List */}
                <div className="px-8 mb-8">
                    <div className="flex items-center justify-between mb-3 border-b border-gray-100 pb-2">
                        <h3 className="font-semibold text-lg text-gray-800">Subtasks</h3>
                    </div>
                    {task.subTasks && task.subTasks.length > 0 && (
                        <ul className="space-y-1">
                            {task.subTasks.map(child => (
                                <li key={child.id} onClick={() => onDrillDown(child.id)} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded group border border-transparent hover:border-gray-100 cursor-pointer">
                                    <div className={`w-4 h-4 rounded-sm border-2 ${child.status === 'DONE' ? 'bg-green-500 border-green-500' : 'border-gray-300 bg-white'}`}></div>
                                    <span className={`text-[15px] font-medium ${child.status === 'DONE' ? 'text-gray-400' : 'text-gray-700'}`}>{child.title}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {canEdit && (
                         <div className="mt-3">
                             {isAddingSub ? (
                               <div className="border border-blue-200 rounded-lg bg-blue-50/30 p-3 space-y-3 shadow-sm mt-3">
                                   <input 
                                       autoFocus
                                       type="text" 
                                       placeholder="Subtask Title..." 
                                       className="w-full p-2 border border-blue-200 rounded text-sm bg-white outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                                       value={newSubTask.title}
                                       onChange={e => setNewSubTask({...newSubTask, title: e.target.value})}
                                   />
                                   <textarea 
                                       placeholder="Short description..." 
                                       className="w-full p-2 border border-blue-200 rounded text-xs bg-white outline-none focus:ring-1 focus:ring-blue-500 resize-none h-16"
                                       value={newSubTask.description}
                                       onChange={e => setNewSubTask({...newSubTask, description: e.target.value})}
                                   ></textarea>
                                   <div className="flex gap-2">
                                       <select value={newSubTask.priority} onChange={e => setNewSubTask({...newSubTask, priority: e.target.value})} className="border border-blue-200 rounded p-1.5 text-xs bg-white outline-none flex-1 font-semibold text-gray-600">
                                           <option value="LOW">Low Priority</option>
                                           <option value="MEDIUM">Medium Priority</option>
                                           <option value="HIGH">High Priority</option>
                                       </select>
                                       <input type="date" value={newSubTask.deadline} onChange={e => setNewSubTask({...newSubTask, deadline: e.target.value})} className="border border-blue-200 rounded p-1.5 text-xs bg-white outline-none flex-1 text-gray-600" />
                                   </div>
                                   <div className="flex justify-end gap-2 pt-1">
                                       <button onClick={() => {setIsAddingSub(false); setNewSubTask({ title: '', description: '', priority: 'MEDIUM', deadline: '' })}} className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:text-gray-700">Cancel</button>
                                       <button onClick={handleCreateSub} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-sm transition-colors">Create Subtask</button>
                                   </div>
                               </div>
                            ) : (
                                <div onClick={() => setIsAddingSub(true)} className="cursor-pointer text-gray-500 hover:text-gray-800 flex items-center gap-2 p-2 w-max text-sm font-medium transition-colors">
                                     <span className="text-lg leading-none">+</span> Add subtask
                                </div>
                            )}
                         </div>
                    )}
                </div>

                {/* Chat Integration */}
                <div className="px-8">
                     <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
                        <h3 className="font-semibold text-lg text-gray-800">Activity / Discussion</h3>
                    </div>
                    
                    {/* Chat Input at Top */}
                    {canEdit ? (
                        <div className="border border-gray-200 rounded-lg p-2 bg-gray-50/50 mb-6 focus-within:bg-white focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 transition-all shadow-sm">
                            <textarea 
                                className="w-full bg-transparent resize-none p-2 outline-none text-[15px] min-h-[60px]" 
                                placeholder="Write a message... (Press Enter to send)"
                                value={inputMsg}
                                onChange={e => setInputMsg(e.target.value)}
                                onKeyDown={handleSendMessage}
                            ></textarea>
                            <div className="flex justify-end items-center px-2 pb-1 text-gray-400">
                                <button className="font-bold text-blue-600 px-3 py-1 hover:bg-blue-50 rounded text-sm transition-colors" onClick={() => handleSendMessage({key: 'Enter', preventDefault: () => {}})}>Send</button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-sm p-4 bg-red-50 text-red-600 rounded-lg mb-6 border border-red-100 font-semibold flex items-center gap-2">
                            <span>🔒</span> Chat disabled for VIEW-ONLY role.
                        </div>
                    )}

                    {/* Chat Feed (Sorted Newest-First) */}
                    <div className="space-y-4 px-2 pb-4 flex flex-col">
                        {messages.map(msg => {
                            const isMine = msg.sender.username === myUsername;
                            return (
                                <div key={msg.id} className={`flex gap-3 w-full group ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex shrink-0 items-center justify-center text-white font-bold text-[11px] shadow-sm mt-1">
                                         {msg.sender.username.substring(0,2).toUpperCase()}
                                    </div>
                                    <div className={`flex flex-col max-w-[75%] ${isMine ? 'items-end' : 'items-start'}`}>
                                        <div className="flex items-baseline gap-2 mb-1 px-1">
                                            {isMine && !msg.isDeleted && <span onClick={() => handleDeleteMessage(msg.id)} className="text-[10px] text-red-500 hover:text-red-700 font-bold cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">Delete</span>}
                                            <span className="font-bold text-[11px] text-gray-500">{msg.sender.username}</span>
                                            <span className="text-[10px] text-gray-400">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                        </div>
                                        <div className={`px-4 py-2.5 rounded-2xl text-[14px] leading-relaxed shadow-sm ${msg.isDeleted ? 'bg-gray-200 text-gray-500 italic rounded-tr-sm rounded-tl-sm' : isMine ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-gray-100 text-gray-800 rounded-tl-sm border border-gray-200/60'}`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        
                        {/* Load More Button at Bottom */}
                        {!isLastPage && messages.length > 0 && (
                            <button 
                                onClick={loadMore} 
                                className="w-full py-2 mt-4 text-xs font-bold text-gray-400 hover:text-blue-600 bg-gray-50 hover:bg-blue-50 rounded-lg transition-colors border border-dashed border-gray-200 hover:border-blue-200"
                            >
                                ↓ Load Older Messages
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
