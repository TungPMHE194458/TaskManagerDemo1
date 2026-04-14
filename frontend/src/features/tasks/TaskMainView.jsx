import React, { useEffect, useState, useRef } from 'react';
import { TaskAPI } from '../../api/taskServices';

export default function TaskMainView({ taskId }) {
    const [task, setTask] = useState(null);
    const [messages, setMessages] = useState([]);
    const [page, setPage] = useState(0);
    const [hasMoreMsgs, setHasMoreMsgs] = useState(true);
    const [inputMsg, setInputMsg] = useState('');
    const chatEndRef = useRef(null);

    useEffect(() => {
        setPage(0);
        setMessages([]);
        fetchTask();
        fetchMessages(0, true);
    }, [taskId]);

    const fetchTask = async () => setTask(await TaskAPI.getTask(taskId));

    const fetchMessages = async (p = 0, reset = false) => {
        const res = await TaskAPI.getMessages(taskId, p, 20);
        if(!res) return;
        const fetched = res.content || [];
        setHasMoreMsgs(!res.last);
        setMessages(prev => reset ? fetched.reverse() : [...fetched.reverse(), ...prev]);
        if(reset) setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    };

    const handleSendMessage = async (e) => {
        if (e.key !== 'Enter' || !inputMsg.trim() || e.shiftKey) return;
        e.preventDefault();
        
        await TaskAPI.sendMessage(taskId, inputMsg);
        setInputMsg('');
        fetchMessages(0, true); 
    };

    if (!task) return null;
    const canEdit = task.capabilities?.canEditTask;

    return (
        <div className="flex flex-col h-full overflow-hidden bg-[#fafcff]">
            <div className="p-8 border-b border-gray-100 bg-white shadow-sm shrink-0 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -mr-10 -mt-10 opacity-60"></div>
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight relative z-10">{task.title}</h1>
                <p className="text-gray-500 mt-3 text-sm leading-relaxed max-w-3xl relative z-10 font-medium">{task.description || "No description provided."}</p>
            </div>

            <div className="flex-1 flex flex-col p-6 overflow-hidden">
                <div className="flex justify-between items-center mb-6 shrink-0 bg-white/50 p-3 rounded-lg backdrop-blur-sm border border-gray-100 shadow-sm">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                         <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"></path></svg> 
                         Team Discussion
                    </h3>
                    {hasMoreMsgs && <button onClick={() => fetchMessages(page + 1)} className="text-blue-600 text-xs font-semibold bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors">Load Older Messages</button>}
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-4 mb-4 pr-3 flex flex-col justify-end custom-scrollbar relative z-10 w-full">
                    {messages.map((msg, i) => {
                        const isMe = msg.sender.username === "admin"; // Using simplified match
                        return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-2 w-full max-w-full overflow-hidden`}>
                            <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-4 shadow-sm relative group min-w-0 break-words ${isMe ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-br-none' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'}`} style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                                <div className="flex justify-between items-baseline mb-1.5 gap-4">
                                    <span className={`font-bold text-[11px] uppercase tracking-wider ${isMe ? 'text-blue-100' : 'text-gray-500'} truncate`}>{msg.sender.username}</span>
                                    <span className={`text-[9px] whitespace-nowrap ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                </div>
                                <div className="text-sm whitespace-pre-wrap break-all leading-relaxed">{msg.content}</div>
                            </div>
                        </div>
                    )})}
                    {messages.length === 0 && <div className="flex flex-col items-center justify-center text-gray-400 h-full gap-3 opacity-60"><svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg><p>No messages yet. Start the conversation!</p></div>}
                    <div ref={chatEndRef} />
                </div>

                <div className="shrink-0 relative z-20">
                {canEdit ? (
                    <div className="relative shadow-lg ring-1 ring-gray-900/5 sm:rounded-xl bg-white focus-within:ring-blue-500 focus-within:ring-2 transition-all p-1">
                        <textarea 
                            disabled={!canEdit}
                            className="w-full border-0 rounded-lg p-4 resize-none focus:ring-0 text-sm bg-transparent outline-none custom-scrollbar" 
                            rows="2" 
                            placeholder="Type a message... (Press Enter to send)"
                            value={inputMsg}
                            onChange={e => setInputMsg(e.target.value)}
                            onKeyDown={handleSendMessage}
                        />
                        <div className="absolute bottom-3 right-3 flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors cursor-pointer" onClick={() => handleSendMessage({key: 'Enter', preventDefault: () => {}})}>
                           <svg className="w-4 h-4 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                        </div>
                    </div>
                ) : (
                    <div className="text-sm p-4 bg-gray-100/80 rounded-xl text-center text-gray-500 font-medium border border-gray-200/60 backdrop-blur-sm">
                        <span className="mr-2">🔕</span> Chat is disabled for viewer roles.
                    </div>
                )}
                </div>
            </div>
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
            `}</style>
        </div>
    );
}
