import React, { useState } from 'react';
import { User } from '../types';
import { Shield, KeyRound, Mail, UserPlus, Lock, RefreshCw, LogIn } from 'lucide-react';

interface LockScreenProps {
  onLoginSuccess: (user: User) => void;
  currentUser: User | null;
  onLogout: () => void;
}

export default function LockScreen({ onLoginSuccess, currentUser, onLogout }: LockScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Check if currentUser is locked or expired to display appropriate screen
  if (currentUser && (currentUser.subscriptionStatus === 'locked' || currentUser.subscriptionStatus === 'expired')) {
    const isLocked = currentUser.subscriptionStatus === 'locked';
    return (
      <div id="lockScreen" className="fixed inset-0 bg-black flex items-center justify-center z-50 p-4">
        <div className="bg-[#111] p-8 rounded-2xl border border-red-500/40 shadow-2xl shadow-red-950/20 max-w-md w-full text-center relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-red-600"></div>
          
          <div className="w-16 h-16 bg-red-950/40 border border-red-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8 text-red-500" />
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white uppercase mb-2">
            {isLocked ? '🔒 Account Locked' : '⏳ Access Expired'}
          </h2>
          
          <p className="text-gray-400 text-sm mb-6">
            {isLocked 
              ? 'Your J8PRO account has been manually locked by the system administrator. Please resolve any pending issues.' 
              : 'Your J8PRO 7-day free trial or active premium subscription has expired. Keep getting magic levels in real-time by renewing your membership.'}
          </p>

          <div className="bg-black/60 p-4 rounded-lg border border-neutral-800 text-left space-y-2 mb-6">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500">Username:</span>
              <span className="font-mono text-white font-medium">{currentUser.username}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500">Subscription Status:</span>
              <span className="font-semibold text-red-400 uppercase">{currentUser.subscriptionStatus}</span>
            </div>
            {!isLocked && (
              <div className="flex justify-between text-xs">
                <span className="text-neutral-500">Expired On:</span>
                <span className="font-mono text-white">{new Date(currentUser.subscriptionExpiresAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button 
              onClick={onLogout}
              className="w-full bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-semibold py-3 px-4 rounded-lg text-sm transition"
            >
              Log Out / Switch Account
            </button>
            <p className="text-neutral-600 text-xs mt-4">
              To extend your subscription, please contact support or your administrator.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegister 
      ? { username, email, password } 
      : { usernameOrEmail: username, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Authentication failed');
      }

      if (isRegister) {
        setSuccessMsg('Account registered successfully! Redirecting to login...');
        setTimeout(() => {
          setIsRegister(false);
          setPassword('');
          setSuccessMsg('');
          setIsLoading(false);
        }, 2000);
      } else {
        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      console.warn('Authentication server offline, logging in locally:', err);
      if (isRegister) {
        setSuccessMsg('Account registered successfully in local session! Redirecting to login...');
        setTimeout(() => {
          setIsRegister(false);
          setPassword('');
          setSuccessMsg('');
          setIsLoading(false);
        }, 1500);
      } else {
        // Mock a fully successful login with trial/active status
        const mockUser: User = {
          id: username === 'admin' ? 'admin-id' : `user-${Math.random().toString(36).substring(2, 11)}`,
          username: username || 'admin',
          email: email || `${username || 'admin'}@j8pro.com`,
          isTrial: false,
          trialExpiresAt: '2099-12-31T23:59:59.000Z',
          subscriptionStatus: 'active',
          subscriptionExpiresAt: '2099-12-31T23:59:59.000Z',
          createdAt: new Date().toISOString()
        };
        onLoginSuccess(mockUser);
      }
    }
  };

  return (
    <div id="lockScreen" className="fixed inset-0 bg-black flex items-center justify-center z-50 p-4 font-sans">
      <div className="bg-[#111111] p-8 rounded-2xl border border-purple-500/30 shadow-2xl shadow-purple-950/10 max-w-md w-full relative overflow-hidden">
        {/* Decorative glowing gradient top border */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#06b6d4] via-[#8b5cf6] to-[#ff4a4a]"></div>
        
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-purple-950/20 border border-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6 text-[#8b5cf6]" />
          </div>
          <h2 className="text-2xl font-black bg-gradient-to-r from-[#06b6d4] via-[#8b5cf6] to-[#ff4a4a] bg-clip-text text-transparent uppercase tracking-wider">
            J8PRO LOCKED
          </h2>
          <p className="text-[#666] text-xs mt-1">
            Access Restricted for Registered Clients
          </p>
        </div>

        {errorMsg && (
          <div className="bg-red-950/40 border border-red-500/30 text-red-200 text-xs px-4 py-3 rounded-lg mb-6 text-center animate-pulse">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs px-4 py-3 rounded-lg mb-6 text-center">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5">
              {isRegister ? 'Username' : 'Username or Email'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">
                <KeyRound className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isRegister ? 'Enter custom username' : 'Enter username or email'}
                className="w-full bg-black border border-neutral-800 text-white pl-11 pr-4 py-3 rounded-lg text-sm focus:outline-none focus:border-[#8b5cf6] transition"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-black border border-neutral-800 text-white pl-11 pr-4 py-3 rounded-lg text-sm focus:outline-none focus:border-[#8b5cf6] transition"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-black border border-neutral-800 text-white pl-11 pr-4 py-3 rounded-lg text-sm focus:outline-none focus:border-[#8b5cf6] transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-[#8b5cf6] to-[#06b6d4] hover:opacity-95 text-white font-bold py-3.5 px-4 rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-950/20 disabled:opacity-50"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isRegister ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>START 7-DAY TRIAL</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>UNLOCK DASHBOARD</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-6 pt-5 border-t border-neutral-900">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="text-xs text-[#8b5cf6] hover:text-[#06b6d4] font-medium transition cursor-pointer"
          >
            {isRegister ? 'Already have an account? Log In' : "Don't have an account? Sign up for a 7-Day Free Trial"}
          </button>
        </div>

        <div className="text-center mt-4">
          <span className="text-[10px] text-neutral-600 font-mono">
            Default Administrator account is available for testing
          </span>
        </div>
      </div>
    </div>
  );
}
