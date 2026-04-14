import React, { useEffect, useState, useRef } from 'react';
import { TaskAPI } from '../../api/taskServices';

function TaskNode({ task, activeTaskId, onSelectTask, level = 0 }) {
    const [expanded, setExpanded] = useState(false);
    const [children, setChildren] = useState(task.subTasks || []);

    useEffect(() => {
        if(task.subTasks) setChildren(task.subTasks);
    }, [task.subTasks]);

    const handleExpand = async (e) => {
        e.stopPropagation();
        if (!expanded) {
            if (!children || children.length === 0) {
                const res = await TaskAPI.getSubtasks(task.id);
                if (res) setChildren(res);
            }
        }
        setExpanded(!expanded);
    };

    return (
        <div className="w-full">
            <div 
                onClick={() => onSelectTask(task.id)}
                className={`group cursor-pointer px-3 py-2.5 rounded-lg border transition-all flex items-start gap-2 relative overflow-hidden ${activeTaskId === task.id ? 'bg-white border-blue-200 shadow-sm ring-1 ring-blue-500/10' : 'bg-transparent border-transparent hover:bg-white hover:border-gray-200 hover:shadow-sm'}`}
            >
                <div style={{ width: `${level * 16}px` }} className="shrink-0"></div>
                
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                        <h4 className={`text-sm tracking-tight truncate ${task.status === 'DONE' ? 'text-gray-400' : 'font-bold text-gray-800'}`}>
                            {task.title}
                        </h4>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter shrink-0 ${
                            task.status === 'DONE' ? 'bg-green-100 text-green-700 border border-green-200' : 
                            task.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' : 
                            'bg-gray-100 text-gray-400 border border-gray-200'
                        }`}>
                            {(task.status || 'TODO').replace('_', ' ')}
                        </span>
                    </div>
                </div>
                
                <button 
                    onClick={handleExpand}
                    className="opacity-0 group-hover:opacity-100 px-1.5 py-1 hover:bg-blue-100 rounded text-blue-600 transition-all font-bold text-[16px] leading-none shrink-0"
                    title={expanded ? "Collapse" : "Expand Subtasks"}
                >
                    {expanded ? '−' : '+'}
                </button>
            </div>
            
            {expanded && children && children.length > 0 && (
                <div className="mt-1 space-y-1">
                    {children.map(c => <TaskNode key={c.id} task={c} activeTaskId={activeTaskId} onSelectTask={onSelectTask} level={level + 1} />)}
                </div>
            )}
        </div>
    );
}

export default function TaskListCol({ rootId, onSelectTask, activeTaskId, onBack, onDrillDown, refreshTrigger, onRefresh }) {
    const [subTasks, setSubTasks] = useState([]);
    const [rootTask, setRootTask] = useState(null);
    const [isCreating, setIsCreating] = useState(false);
    const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', status: 'TODO', deadline: '' });
    const inputRef = useRef(null);

    useEffect(() => {
        if (!rootId) {
            TaskAPI.getMyTasks().then(res => setSubTasks(res || []));
            setRootTask(null);
            setIsCreating(false);
            return;
        }
        fetchListContext();
        setIsCreating(false);
    }, [rootId, refreshTrigger]);

    useEffect(() => {
        if (isCreating && inputRef.current) inputRef.current.focus();
    }, [isCreating]);

    const fetchListContext = async () => {
        const root = await TaskAPI.getTask(rootId);
        setRootTask(root);
        const children = await TaskAPI.getSubtasks(rootId);
        setSubTasks(children || []);
    };

    const handleCreateTask = async (e) => {
        if (!newTask.title.trim()) {
            setIsCreating(false);
            return;
        }
        await TaskAPI.createTask({
             ...newTask,
             parentTaskId: rootId // works for null too (root task)
        });
        setNewTask({ title: '', description: '', priority: 'MEDIUM', status: 'TODO', deadline: '' });
        setIsCreating(false);
        onRefresh();
        if (rootId) fetchListContext(); 
        else TaskAPI.getMyTasks().then(res => setSubTasks(res || []));
    };

    // if (!rootId) return <div className="p-10 text-gray-400 text-center text-sm font-medium mt-10">Select a Folder</div>;

    const canCreate = rootId ? rootTask?.capabilities?.canEditTask : true; // Can always create root tasks

    return (
        <div className="flex flex-col h-full bg-[#fdfdfd]">
            {/* Header Column 2 */}
            <div className="p-4 border-b border-gray-100 bg-white sticky top-0 z-10 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                    {rootId && <span onClick={() => onBack(rootTask?.parentTaskId || null, rootTask?.parentTaskId ? rootId : null)} className="text-gray-400 cursor-pointer hover:bg-gray-100 p-1 rounded transition-colors" title="Go up one level">←</span>}
                    <span className="text-gray-900 font-extrabold text-sm tracking-tight">{rootId ? (rootTask?.title || "Loading...") : 'My Workspace'}</span>
                </div>
                <span className="bg-gray-100 text-gray-500 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase">{subTasks.length} {rootId ? 'Tasks' : 'Projects'}</span>
            </div>

            {/* List Loop */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                {subTasks.map(child => (
                    <TaskNode 
                        key={child.id} 
                        task={child} 
                        activeTaskId={activeTaskId} 
                        onSelectTask={onSelectTask} 
                    />
                ))}
            </div>

            {/* Add New sticky action */}
            {canCreate && (
                <div className="p-3 bg-white border-t border-gray-100">
                   {isCreating ? (
                       <div className="border border-blue-200 rounded-lg bg-blue-50/30 p-3 space-y-3 shadow-sm">
                           <input 
                               ref={inputRef}
                               type="text" 
                               placeholder="Subtask Title..." 
                               className="w-full p-2 border border-blue-200 rounded text-sm bg-white outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                               value={newTask.title}
                               onChange={e => setNewTask({...newTask, title: e.target.value})}
                           />
                           <textarea 
                               placeholder="Description..." 
                               className="w-full p-2 border border-blue-200 rounded text-xs bg-white outline-none focus:ring-1 focus:ring-blue-500 resize-none h-16"
                               value={newTask.description}
                               onChange={e => setNewTask({...newTask, description: e.target.value})}
                           ></textarea>
                           <div className="flex gap-2">
                               <select value={newTask.priority} onChange={e => setNewTask({...newTask, priority: e.target.value})} className="border border-blue-200 rounded p-1.5 text-xs bg-white outline-none flex-1 font-semibold text-gray-600">
                                   <option value="LOW">Low Priority</option>
                                   <option value="MEDIUM">Medium Priority</option>
                                   <option value="HIGH">High Priority</option>
                               </select>
                               <input type="datetime-local" value={newTask.deadline} onChange={e => setNewTask({...newTask, deadline: e.target.value})} className="border border-blue-200 rounded p-1.5 text-xs bg-white outline-none flex-1 text-gray-600" />
                           </div>
                           <div className="flex justify-end gap-2 pt-1">
                               <button onClick={() => {setIsCreating(false); setNewTask({ title: '', description: '', priority: 'MEDIUM', deadline: '' })}} className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:text-gray-700">Cancel</button>
                               <button onClick={handleCreateTask} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-sm transition-colors">Create Subtask</button>
                           </div>
                       </div>
                   ) : (
                       <button onClick={() => setIsCreating(true)} className="w-full py-2 hover:bg-gray-50 border border-dashed border-gray-300 text-gray-500 rounded-lg text-sm font-medium flex justify-center items-center gap-2 transition-colors">
                           <span>+</span> Add Subtask
                       </button>
                   )}
                </div>
            )}
            
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
            `}</style>
        </div>
    );
}
