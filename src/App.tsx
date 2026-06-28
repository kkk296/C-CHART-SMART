import React, { useState, useEffect } from 'react';
import { User } from './types';
import LockScreen from './components/LockScreen';
import Dashboard from './components/Dashboard';
import AdminPanel from './components/AdminPanel';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>({
    id: 'admin-id',
    username: 'admin',
    email: 'admin@j8pro.com',
    isTrial: false,
    trialExpiresAt: '2099-12-31T23:59:59.000Z',
    subscriptionStatus: 'active',
    subscriptionExpiresAt: '2099-12-31T23:59:59.000Z',
    createdAt: new Date().toISOString()
  });
  const [currentView, setCurrentView] = useState<'dashboard' | 'admin'>('dashboard');
  const [isInitializing, setIsInitializing] = useState(false);

  // ----------------------------------------------------
  // Recover Session and Validate Status on Startup
  // ----------------------------------------------------
  useEffect(() => {
    const checkActiveSession = async () => {
      const storedUserId = localStorage.getItem('j8pro_user_id');
      if (!storedUserId) {
        setIsInitializing(false);
        return;
      }

      try {
        const res = await fetch('/api/me', {
          headers: { 'x-user-id': storedUserId }
        });
        
        // Safely parse JSON to avoid HTML body parsing errors
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.success) {
            setUser(data.user);
          } else if (res.status === 403) {
            // Account is locked or expired; still set user so lock/expire screen is rendered
            setUser(data.user || { 
              id: storedUserId, 
              username: 'User', 
              subscriptionStatus: data.status || 'locked' 
            } as any);
          } else {
            localStorage.removeItem('j8pro_user_id');
          }
        } else {
          console.warn('API returned non-JSON response. Keeping offline state.');
        }
      } catch (err) {
        console.error('Session validation connection failed:', err);
        // Fallback to cached state on poor connection so client isn't blocked
        const storedUser = localStorage.getItem('j8pro_user_data');
        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            localStorage.removeItem('j8pro_user_data');
          }
        }
      } finally {
        setIsInitializing(false);
      }
    };

    checkActiveSession();
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('j8pro_user_id', loggedInUser.id);
    localStorage.setItem('j8pro_user_data', JSON.stringify(loggedInUser));
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('j8pro_user_id');
    localStorage.removeItem('j8pro_user_data');
    setCurrentView('dashboard');
  };

  // ----------------------------------------------------
  // Loading and State Verification
  // ----------------------------------------------------
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-10 h-10 animate-spin text-[#8b5cf6]" />
          <div className="text-center">
            <h3 className="font-extrabold tracking-wider uppercase text-sm text-neutral-200">
              Initializing J8PRO workspace
            </h3>
            <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest mt-1">
              Securing Client Connection Protocols...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 1. If not authenticated, require Login / Sign Up
  if (!user) {
    return (
      <LockScreen 
        onLoginSuccess={handleLoginSuccess} 
        currentUser={null}
        onLogout={handleLogout}
      />
    );
  }

  // 2. If authenticated but locked/expired, block access inside LockScreen
  if (user.subscriptionStatus === 'locked' || user.subscriptionStatus === 'expired') {
    return (
      <LockScreen 
        onLoginSuccess={handleLoginSuccess} 
        currentUser={user}
        onLogout={handleLogout}
      />
    );
  }

  // 3. Authenticated Active Sessions Routing
  if (currentView === 'admin' && user.username === 'admin') {
    return (
      <AdminPanel 
        currentUser={user} 
        onLogout={() => setCurrentView('dashboard')} 
      />
    );
  }

  return (
    <Dashboard 
      currentUser={user} 
      onLogout={handleLogout} 
      onOpenAdmin={() => setCurrentView('admin')}
    />
  );
}
