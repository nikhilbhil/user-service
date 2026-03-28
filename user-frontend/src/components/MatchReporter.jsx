import React, { useState, useEffect } from 'react';
import api from '../api';

function MatchReporter({ currentUser, onMatchRecorded }) {
  const [friends, setFriends] = useState([]);
  const [selectedFriendId, setSelectedFriendId] = useState('');
  const [matchResult, setMatchResult] = useState('win'); // 'win' or 'loss'
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Fetch the friends list so we can populate the opponent dropdown
  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await api.get('/user/friends', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFriends(res.data);
      } catch (err) {
        console.error("Failed to load friends for match reporter");
      }
    };
    fetchFriends();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFriendId) {
      setStatusMsg({ type: 'error', text: 'Please select an opponent.' });
      return;
    }

    // Determine who gets the win and who gets the loss based on your selection
    const winnerId = matchResult === 'win' ? currentUser.id : parseInt(selectedFriendId);
    const loserId = matchResult === 'win' ? parseInt(selectedFriendId) : currentUser.id;

    try {
      // Assuming your route is at /user/update-stats
      await api.post('/user/update-stats', { winnerId, loserId });
      
      setStatusMsg({ type: 'success', text: 'Match recorded successfully! Stats updated.' });
      
      // Reset the form
      setSelectedFriendId('');
      setMatchResult('win');

      // Trigger the Dashboard to refresh your stats!
      if (onMatchRecorded) {
        onMatchRecorded();
      }
    } catch (err) {
      console.error(err);
      setStatusMsg({ type: 'error', text: 'Failed to record match.' });
    }
  };

  return (
    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200 mt-8">
      <h3 className="text-lg font-bold text-gray-900 mb-4 text-center">Record a Match</h3>
      
      {statusMsg.text && (
        <div className={`mb-4 p-3 text-sm text-center rounded ${statusMsg.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {statusMsg.text}
        </div>
      )}

      {friends.length === 0 ? (
        <p className="text-sm text-gray-500 text-center">You need to add friends before you can record a match!</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mx-auto">
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Opponent</label>
            <select
              value={selectedFriendId}
              onChange={(e) => setSelectedFriendId(e.target.value)}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            >
              <option value="">-- Select a Friend --</option>
              {friends.map(friend => (
                <option key={friend.id} value={friend.id}>
                  {friend.username}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Result</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="win"
                  checked={matchResult === 'win'}
                  onChange={(e) => setMatchResult(e.target.value)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                />
                <span className="ml-2 text-sm text-gray-900 font-medium">I Won</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="loss"
                  checked={matchResult === 'loss'}
                  onChange={(e) => setMatchResult(e.target.value)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                />
                <span className="ml-2 text-sm text-gray-900 font-medium">I Lost</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Submit Match
          </button>
        </form>
      )}
    </div>
  );
}

export default MatchReporter;