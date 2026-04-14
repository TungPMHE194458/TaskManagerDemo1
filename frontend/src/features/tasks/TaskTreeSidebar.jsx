import React, { useEffect, useState } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskTreeSidebar({ onSelectTask, activeTaskId }) {
    const [tasks, setTasks] = useState([]);

    useEffect(() => {
        TaskAPI.getMyTasks().then(res => setTasks(res || []));
    }, []);

    const renderTree = (nodes) => {
        if (!nodes || nodes.length === 0) return null;
        return (
            <ul className="pl-4 space-y-1">
                {nodes.map(t => (
                    <li key={t.id} className="pt-1">
                        <div 
                            onClick={() => onSelectTask(t.id)} 
                            className={`cursor-pointer px-2 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 border border-transparent shadow-sm transition-all ${activeTaskId === t.id ? 'bg-blue-600 text-white shadow-blue-500/30' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                        >
                            <span className={`w-2 h-2 rounded-full ${t.status === 'DONE' ? 'bg-green-400' : t.status === 'IN_PROGRESS' ? 'bg-yellow-400' : 'bg-gray-400'}`}></span>
                            <span className="truncate">{t.title}</span>
                        </div>
                        {t.subTasks && t.subTasks.length > 0 && renderTree(t.subTasks)}
                    </li>
                ))}
            </ul>
        );
    };

    if (tasks.length === 0) return <div className="p-4 text-xs text-gray-400">No tasks found.</div>;
    return <div className="p-2">{renderTree(tasks)}</div>;
}
