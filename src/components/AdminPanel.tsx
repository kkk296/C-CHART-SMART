import React, { useState, useEffect } from 'react';
import { User, SubscriptionStatus } from '../types';
import { Users, Search, Calendar, Lock, Unlock, Trash2, CalendarPlus, Check, Sparkles, RefreshCw, LogOut } from 'lucide-react';

interface AdminPanelProps {
  currentUser: User;
  onLogout: () => void;
}

export default function AdminPanel({ currentUser, onLogout }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [extendingUserId, setExtendingUserId] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState(30);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'x-user-id': currentUser.id }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
      } else {
        showStatus('error', data.message || 'Failed to fetch users');
      }
    } catch (err) {
      showStatus('error', 'Network error fetching users');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg({ type: '', text: '' }), 4000);
  };

  const handleExtend = async (userId: string) => {
    try {
      const res = await fetch('/api/admin/extend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({ userId, days: Number(extendDays) })
      });
      const data = await res.json();
      if (data.success) {
        showStatus('success', data.message);
        setExtendingUserId(null);
        fetchUsers();
      } else {
        showStatus('error', data.message);
      }
    } catch (err) {
      showStatus('error', 'Network error extending subscription');
    }
  };

  const handleToggleLock = async (userId: string, currentStatus: SubscriptionStatus) => {
    const lock = currentStatus !== 'locked';
    try {
      const res = await fetch('/api/admin/lock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({ userId, lock })
      });
      const data = await res.json();
      if (data.success) {
        showStatus('success', data.message);
        fetchUsers();
      } else {
        showStatus('error', data.message);
      }
    } catch (err) {
      showStatus('error', 'Network error changing lock state');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action is irreversible.')) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'x-user-id': currentUser.id }
      });
      const data = await res.json();
      if (data.success) {
        showStatus('success', data.message);
        fetchUsers();
      } else {
        showStatus('error', data.message);
      }
    } catch (err) {
      showStatus('error', 'Network error deleting user');
    }
  };

  const handleTriggerDailyCheck = async () => {
    try {
      const res = await fetch('/api/admin/trigger-expiry-check', {
        method: 'POST',
        headers: { 'x-user-id': currentUser.id }
      });
      const data = await res.json();
      if (data.success) {
        showStatus('success', data.message);
        fetchUsers();
      } else {
        showStatus('error', data.message);
      }
    } catch (err) {
      showStatus('error', 'Network error triggering expiry check');
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-black text-white min-h-screen font-sans">
      {/* Top Admin Header */}
      <header className="bg-[#111111] border-b border-neutral-800 py-4 px-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-red-950/40 p-2 rounded-lg border border-red-500/30">
            <Users className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wider uppercase text-white">
              J8PRO Admin panel
            </h1>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-mono">
              System & Subscriber Administration
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleTriggerDailyCheck}
            className="flex items-center gap-2 bg-[#1a1a1a] hover:bg-[#252525] border border-neutral-800 text-xs font-semibold py-2 px-4 rounded-lg cursor-pointer transition text-[#8b5cf6]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Trigger Expiry Check</span>
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 bg-red-950/20 hover:bg-red-950/40 border border-red-900/40 text-xs font-semibold py-2 px-4 rounded-lg cursor-pointer text-red-400 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Close Admin</span>
          </button>
        </div>
      </header>

      <main className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Status Message */}
        {statusMsg.text && (
          <div className={`p-4 rounded-lg border text-sm text-center ${
            statusMsg.type === 'success' 
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200' 
              : 'bg-red-950/40 border-red-500/30 text-red-200'
          }`}>
            {statusMsg.text}
          </div>
        )}

        {/* Search and Metadata */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-[#111] p-4 rounded-xl border border-neutral-800">
          <div className="relative w-full md:w-96">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search clients by username or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black border border-neutral-800 rounded-lg pl-11 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8b5cf6] transition"
            />
          </div>

          <div className="flex gap-6 text-sm">
            <div className="text-center md:text-right">
              <span className="text-neutral-500 block text-xs uppercase font-mono">Total Clients</span>
              <span className="text-xl font-bold text-white">{users.length}</span>
            </div>
            <div className="text-center md:text-right border-l border-neutral-800 pl-6">
              <span className="text-neutral-500 block text-xs uppercase font-mono">Active Trials</span>
              <span className="text-xl font-bold text-amber-500">{users.filter(u => u.subscriptionStatus === 'trial').length}</span>
            </div>
            <div className="text-center md:text-right border-l border-neutral-800 pl-6">
              <span className="text-neutral-500 block text-xs uppercase font-mono">Locked Accounts</span>
              <span className="text-xl font-bold text-red-500">{users.filter(u => u.subscriptionStatus === 'locked').length}</span>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-[#111] rounded-xl border border-neutral-800 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-neutral-500 flex flex-col items-center gap-3">
              <RefreshCw className="w-8 h-8 animate-spin text-[#8b5cf6]" />
              <p className="text-sm">Retrieving active system directory...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center text-neutral-500">
              No clients matched your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-[#181818] text-neutral-400 text-xs uppercase tracking-wider border-b border-neutral-800">
                    <th className="py-4 px-6 font-semibold">User details</th>
                    <th className="py-4 px-6 font-semibold">Registration Date</th>
                    <th className="py-4 px-6 font-semibold">Account Status</th>
                    <th className="py-4 px-6 font-semibold">Expiry Date</th>
                    <th className="py-4 px-6 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900">
                  {filteredUsers.map((user) => {
                    const isTrial = user.isTrial;
                    const status = user.subscriptionStatus;
                    const isUserAdmin = user.username === 'admin';

                    let statusBadge = (
                      <span className="bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">
                        Active
                      </span>
                    );
                    if (status === 'locked') {
                      statusBadge = (
                        <span className="bg-red-950/50 border border-red-500/30 text-red-400 text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">
                          Locked
                        </span>
                      );
                    } else if (status === 'expired') {
                      statusBadge = (
                        <span className="bg-zinc-900 border border-neutral-700 text-neutral-400 text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">
                          Expired
                        </span>
                      );
                    } else if (status === 'trial') {
                      statusBadge = (
                        <span className="bg-amber-950/50 border border-amber-500/30 text-amber-400 text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">
                          Trial
                        </span>
                      );
                    }

                    return (
                      <tr key={user.id} className="hover:bg-[#151515] transition">
                        <td className="py-4 px-6">
                          <div className="font-bold text-white text-base flex items-center gap-2">
                            {user.username}
                            {isUserAdmin && (
                              <span className="text-[10px] bg-[#8b5cf6] text-white px-1.5 py-0.5 rounded font-black uppercase">
                                System Master
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-neutral-400 font-mono mt-0.5">{user.email}</div>
                          <div className="text-[10px] text-neutral-600 font-mono mt-1">ID: {user.id}</div>
                        </td>
                        <td className="py-4 px-6 text-neutral-300 font-mono text-xs">
                          {new Date(user.createdAt || Date.now()).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-6">
                          {statusBadge}
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-white text-xs font-mono font-medium">
                            {new Date(user.subscriptionExpiresAt).toLocaleDateString()}
                          </div>
                          <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
                            {new Date(user.subscriptionExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2">
                          {/* Exclude controls for self-admin */}
                          {!isUserAdmin && (
                            <div className="flex items-center justify-end gap-2.5">
                              {extendingUserId === user.id ? (
                                <div className="flex items-center gap-2 bg-[#1c1c1c] p-1.5 rounded-lg border border-[#8b5cf6]/40">
                                  <input
                                    type="number"
                                    value={extendDays}
                                    onChange={(e) => setExtendDays(Number(e.target.value))}
                                    className="w-16 bg-black border border-neutral-800 rounded px-2 py-1 text-xs font-mono text-center"
                                    min="1"
                                    placeholder="Days"
                                  />
                                  <button
                                    onClick={() => handleExtend(user.id)}
                                    className="bg-[#8b5cf6] hover:bg-[#7c4ee4] text-white p-1 rounded transition cursor-pointer"
                                    title="Confirm Extension"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setExtendingUserId(null)}
                                    className="text-neutral-500 hover:text-white px-1 text-xs"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setExtendingUserId(user.id);
                                    setExtendDays(30);
                                  }}
                                  className="flex items-center gap-1.5 bg-[#161616] hover:bg-[#202020] border border-neutral-800 text-xs py-1.5 px-3 rounded-lg text-amber-500 transition cursor-pointer"
                                  title="Add Premium Days"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                  <span>Extend</span>
                                </button>
                              )}

                              <button
                                onClick={() => handleToggleLock(user.id, status)}
                                className={`flex items-center gap-1.5 border text-xs py-1.5 px-3 rounded-lg transition cursor-pointer ${
                                  status === 'locked' 
                                    ? 'bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-900/40 text-emerald-400' 
                                    : 'bg-red-950/20 hover:bg-red-950/40 border-red-900/40 text-red-400'
                                }`}
                                title={status === 'locked' ? 'Unlock Account' : 'Lock Account'}
                              >
                                {status === 'locked' ? (
                                  <>
                                    <Unlock className="w-3.5 h-3.5" />
                                    <span>Unlock</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Lock</span>
                                  </>
                                )}
                              </button>

                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-1.5 bg-neutral-900 hover:bg-red-950 hover:text-red-400 border border-neutral-800 hover:border-red-900/50 text-neutral-500 rounded-lg transition cursor-pointer"
                                title="Delete Client Account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
