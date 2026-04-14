import React, { useState, useEffect } from 'react';
import DashboardLayout from './layouts/DashboardLayout';
import axiosClient from './api/axiosClient';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
        axiosClient.get('/users/me')
            .then(res => setUser(res))
            .catch(() => {
                localStorage.removeItem('token');
                setIsAuthenticated(false);
            });
    }
  }, [isAuthenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
        const response = await axiosClient.post('/auth/log-in', { username, password });
        localStorage.setItem('token', response); // Returns just the JWT string unwrapped
        setIsAuthenticated(true);
    } catch (err) {
        alert("Login failed. Check credentials.");
    }
  };

  if (!isAuthenticated) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col gap-5 w-[400px] border border-gray-100 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
                  <div className="flex flex-col items-center mb-4">
                      <img src="/wetask_logo.png" alt="WeTask Logo" className="w-16 h-16 object-contain mb-3" />
                      <h2 className="text-3xl font-black text-gray-800 tracking-tight">WeTask</h2>
                      <p className="text-gray-400 text-sm font-medium">Streamline your collective focus.</p>
                  </div>
                  <div className="space-y-4">
                      <div className="relative">
                          <span className="absolute left-3 top-3.5 opacity-40">👤</span>
                          <input className="w-full border p-3 pl-10 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-100 focus:bg-white outline-none transition-all" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} />
                      </div>
                      <div className="relative">
                          <span className="absolute left-3 top-3.5 opacity-40">🔒</span>
                          <input className="w-full border p-3 pl-10 rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-100 focus:bg-white outline-none transition-all" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
                      </div>
                  </div>
                  <button className="bg-blue-600 text-white font-black py-4 rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200 transition-all mt-2 uppercase tracking-widest text-xs">Authorize Access</button>
                  <div className="text-center mt-4">
                      <p className="text-[10px] text-gray-300 font-bold uppercase tracking-widest leading-none">Powered by Google Deepmind</p> 
                  </div>
              </form>
          </div>
      );
  }

  return (
    <div className="font-sans text-gray-900 bg-gray-100 min-h-screen">
      <DashboardLayout user={user} />
    </div>
  );
}

export default App;
