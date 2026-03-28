import React, { useState, useEffect } from 'react';
import api from '../api';
import SocialPanel from './SocialPanel';

function Dashboard({ setToken }) {
  const [userData, setUserData] = useState(null);
  const [matches, setMatches] = useState([]);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('friends');

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [userRes, matchRes, reqRes] = await Promise.all([
        api.get('/user/me', { headers }),
        api.get('/user/match-history', { headers }).catch(() => ({ data: [] })),
        api.get('/user/friend-requests', { headers }).catch(() => ({ data: [] }))
      ]);

      setUserData(userRes.data);
      setMatches(Array.isArray(matchRes.data) ? matchRes.data : []);
      setRequests(Array.isArray(reqRes.data) ? reqRes.data : []);
    } catch (err) {
      setError('System sync failed.');
      if (err.response?.status === 401) handleLogout();
    }
  };

  const refreshRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await api.get('/user/friend-requests', { headers: { Authorization: `Bearer ${token}` } });
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchData();
    
    // HEARTBEAT: Increased frequency to 30 seconds for better accuracy
    const triggerHeartbeat = () => {
        const token = localStorage.getItem('token');
        if (token) api.post('/user/heartbeat', {}, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    };

    triggerHeartbeat(); // Run immediately
    const interval = setInterval(triggerHeartbeat, 30000); 
    
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  const handleBellClick = () => {
    setActiveTab('requests');
    document.getElementById('social-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      <div className="bg-indigo-600 px-8 py-12 text-center shadow-lg flex flex-col items-center justify-center">
        <div className="flex items-center gap-6">
          <div>
            <h2 className="text-3xl font-black text-white mb-1 uppercase tracking-tight">
              {userData?.username || 'Player'}
            </h2>
            <p className="text-indigo-100 text-xs font-bold opacity-70 tracking-widest uppercase">{userData?.email}</p>
          </div>

          <div 
            onClick={handleBellClick}
            className="relative p-3 bg-white/10 rounded-2xl border border-white/10 hover:bg-white/20 transition-all cursor-pointer active:scale-90"
          >
            <span className="text-2xl">🔔</span>
            {requests.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-5 w-5 bg-red-600 border-2 border-indigo-600 text-[10px] text-white items-center justify-center font-black">
                  {requests.length}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      
      <div className="max-w-5xl mx-auto px-6 py-10">
        {userData && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12 -mt-16">
            <div className="bg-white rounded-2xl p-6 text-center shadow-md border border-gray-100">
              <span className="block text-4xl font-black text-indigo-600 mb-1">{userData.rating || 0}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Rating</span>
            </div>
            <div className="bg-white rounded-2xl p-6 text-center shadow-md border border-gray-100">
              <span className="block text-4xl font-black text-emerald-500 mb-1">{userData.wins || 0}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Wins</span>
            </div>
            <div className="bg-white rounded-2xl p-6 text-center shadow-md border border-gray-100">
              <span className="block text-4xl font-black text-rose-500 mb-1">{userData.losses || 0}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Losses</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h3 className="text-sm font-black text-gray-900 mb-6 uppercase tracking-[0.2em] border-b pb-4 italic">Recent Activity</h3>
            <div className="space-y-3">
              {matches.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-4xl mb-2 opacity-20 text-gray-400">📊</div>
                  <p className="text-sm text-gray-400 font-bold uppercase tracking-widest italic">No Recent Activity</p>
                  <p className="text-[10px] text-gray-300 uppercase mt-1">Your match history will appear here</p>
                </div>
              ) : (
                matches.map(m => (
                  <div key={m.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${m.result === 'Victory' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{m.result}</span>
                    <p className="text-xs font-bold text-gray-700">vs {m.result === 'Victory' ? m.loser_name : m.winner_name}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div id="social-section" className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <SocialPanel 
                externalTab={activeTab} 
                setExternalTab={setActiveTab} 
                onActionComplete={refreshRequests} 
            />
          </div>
        </div>

        <div className="text-center mt-12 pt-8 border-t border-gray-200">
          <button onClick={handleLogout} className="px-8 py-2 border border-red-100 bg-red-50 text-red-500 rounded-full text-xs font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all">Sign Out</button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;