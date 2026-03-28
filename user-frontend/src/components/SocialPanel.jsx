import React, { useState, useEffect } from 'react';
import api from '../api';

function SocialPanel({ externalTab, setExternalTab, onActionComplete }) {
  const [activeTab, setActiveTab] = useState('friends');
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (externalTab) setActiveTab(externalTab);
  }, [externalTab]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      if (activeTab === 'friends') {
        const res = await api.get('/user/friends', { headers });
        setFriends(res.data);
      } else if (activeTab === 'requests') {
        const res = await api.get('/user/friend-requests', { headers });
        setRequests(res.data);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => { 
    fetchData(); 
    setStatusMsg({ type: '', text: '' });
    if (setExternalTab) setExternalTab(null);

    // AUTO-REFRESH: Re-fetch every 10 seconds to update status dots
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await api.get(`/user/search?q=${searchQuery}`);
      setSearchResults(res.data);
      if (res.data.length === 0) setStatusMsg({ type: 'error', text: 'No players found.' });
      else setStatusMsg({ type: '', text: '' });
    } catch (err) { setStatusMsg({ type: 'error', text: 'Search error.' }); }
  };

  const handleAction = async (endpoint, method, successMsg) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (method === 'delete') await api.delete(endpoint, config);
      else await api.post(endpoint, {}, config);
      
      setStatusMsg({ type: 'success', text: successMsg });
      fetchData();
      if (onActionComplete) onActionComplete(); 
      
    } catch (err) { setStatusMsg({ type: 'error', text: err.response?.data || 'Action failed.' }); }
  };

  return (
    <div className="bg-white flex flex-col h-full">
      <div className="flex border-b border-gray-100">
        {['friends', 'requests', 'search'].map(tab => (
          <button 
            key={tab} 
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider transition-all ${activeTab === tab ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/30' : 'text-gray-400 hover:text-gray-600'}`}
          >
            {tab} {tab === 'requests' && requests.length > 0 && <span className="ml-1 text-red-500">({requests.length})</span>}
          </button>
        ))}
      </div>

      {statusMsg.text && (
        <div className={`p-2 text-xs font-medium text-center ${statusMsg.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
          {statusMsg.text}
        </div>
      )}

      <div className="p-6 min-h-[400px]">
        {activeTab === 'friends' && (
          <div className="space-y-2">
            {friends.length === 0 ? <p className="text-center text-gray-400 text-sm py-10 italic">No friends yet.</p> :
              friends.map(f => {
                // Check if active in the last 2 minutes for tighter precision
                const isOnline = f.last_seen && (new Date() - new Date(f.last_seen) < 120000);
                return (
                  <div key={f.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500 shadow-[0_0_8px_#10b981]' : 'bg-gray-300'}`}></div>
                        {isOnline && <div className="absolute inset-0 w-3 h-3 rounded-full bg-green-500 animate-ping opacity-20"></div>}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-800 leading-none mb-1">{f.username}</span>
                        <span className="text-[9px] font-black uppercase text-gray-400">{isOnline ? 'Active Now' : 'Away'}</span>
                      </div>
                    </div>
                    <button onClick={() => handleAction(`/user/remove-friend/${f.id}`, 'delete', 'Friend Removed.')} className="text-[10px] text-red-500 font-bold hover:underline uppercase">Remove</button>
                  </div>
                );
              })
            }
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="space-y-4">
            {requests.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm text-gray-400 italic font-medium tracking-tight">No Request Pending.</p>
              </div>
            ) : (
              requests.map((r) => (
                <div key={r.id} className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-col gap-3 shadow-sm transition-all hover:bg-indigo-50">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-tighter">
                      <span className="text-indigo-600 font-black">{r.username}</span> sent you a request
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleAction(`/user/accept-request/${r.id}`, 'post', 'Friend Request Accepted')} 
                      className="flex-1 bg-indigo-600 text-white text-[10px] font-black py-2 rounded-lg uppercase tracking-widest shadow-sm hover:bg-indigo-700 transition-colors"
                    >
                      Accept
                    </button>
                    <button 
                      onClick={() => handleAction(`/user/remove-friend/${r.id}`, 'delete', 'Request Declined')} 
                      className="flex-1 bg-white border border-gray-200 text-gray-500 text-[10px] font-bold py-2 rounded-lg uppercase tracking-widest hover:bg-gray-50 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div>
            <form onSubmit={handleSearch} className="flex gap-2 mb-6">
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} 
                placeholder="Username..." 
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" 
              />
              <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-md text-xs font-bold uppercase">Search</button>
            </form>
            <div className="space-y-2">
              {searchResults.map(u => (
                <div key={u.id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg shadow-sm">
                  <span className="text-sm font-bold text-gray-800">{u.username}</span>
                  <button onClick={() => handleAction(`/user/send-request/${u.id}`, 'post', 'Request sent!')} className="text-[10px] font-bold text-indigo-600 border border-indigo-200 px-3 py-1 rounded uppercase">Add Friend</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SocialPanel;