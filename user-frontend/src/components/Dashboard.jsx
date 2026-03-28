import React, { useState, useEffect } from 'react';
import api from '../api';
import SocialPanel from './SocialPanel';

function Dashboard({ setToken }) {
  const [userData, setUserData] = useState(null);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [userRes, matchRes] = await Promise.all([
        api.get('/user/me', { headers }),
        api.get('/user/match-history', { headers }).catch(() => ({ data: [] }))
      ]);

      setUserData(userRes.data);
      setMatches(Array.isArray(matchRes.data) ? matchRes.data : []);
    } catch (err) {
      setError('Could not sync dashboard data.');
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, [setToken]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-indigo-600 px-8 py-10 text-center shadow-md">
        <h2 className="text-3xl font-bold text-white mb-2">
          {userData ? `Welcome, ${userData.username}` : 'Loading...'}
        </h2>
        <p className="text-indigo-100 text-lg">{userData?.email}</p>
      </div>
      
      <div className="max-w-5xl mx-auto px-6 py-10">
        {userData && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            <div className="bg-white rounded-xl p-6 text-center shadow-sm border border-gray-100">
              <span className="block text-4xl font-bold text-indigo-600 mb-1">{userData.rating || 0}</span>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Rating</span>
            </div>
            <div className="bg-white rounded-xl p-6 text-center shadow-sm border border-gray-100">
              <span className="block text-4xl font-bold text-green-600 mb-1">{userData.wins || 0}</span>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Wins</span>
            </div>
            <div className="bg-white rounded-xl p-6 text-center shadow-sm border border-gray-100">
              <span className="block text-4xl font-bold text-red-600 mb-1">{userData.losses || 0}</span>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Losses</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">Recent Matches</h3>
            {matches.length === 0 ? (
              <p className="text-center py-10 text-gray-400 text-sm italic">No matches recorded.</p>
            ) : (
              <div className="space-y-3">
                {matches.map((match) => (
                  <div key={match.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${match.result === 'Victory' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {match.result}
                      </span>
                      <p className="text-sm text-gray-700 font-medium">vs {match.result === 'Victory' ? match.loser_name : match.winner_name}</p>
                    </div>
                    <span className="text-xs text-gray-400">{new Date(match.played_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <SocialPanel />
          </div>
        </div>

        <div className="text-center mt-12 pt-8 border-t border-gray-200">
  <button 
    onClick={handleLogout} 
    className="inline-flex items-center justify-center px-6 py-2.5 border border-red-200 text-sm font-bold rounded-lg text-red-600 bg-red-50 hover:bg-red-600 hover:text-white transition-all duration-200 shadow-sm active:scale-95 uppercase tracking-wider"
  >
    Sign Out
  </button>
</div>
      </div>
    </div>
  );
}

export default Dashboard;