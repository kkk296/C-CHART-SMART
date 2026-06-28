import fs from 'fs';
import path from 'path';
import { User, SubscriptionStatus } from '../src/types';

const DB_PATH = path.join(process.cwd(), 'users.json');

// Ensure database file exists
function initDb() {
  if (!fs.existsSync(DB_PATH)) {
    // Seed with a default admin user
    const adminUser: User = {
      id: 'admin-id',
      username: 'admin',
      email: 'admin@j8pro.com',
      passwordHash: 'J8PRO', // Simple password matching original HTML secret
      isTrial: false,
      trialExpiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(), // 10 years
      subscriptionStatus: 'active',
      subscriptionExpiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(), // 10 years
      createdAt: new Date().toISOString(),
    } as any; // Allow passwordHash for server-only storage
    fs.writeFileSync(DB_PATH, JSON.stringify([adminUser], null, 2), 'utf-8');
  }
}

initDb();

export function getUsers(): any[] {
  try {
    initDb();
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading database:', err);
    return [];
  }
}

export function saveUsers(users: any[]): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing database:', err);
  }
}

export function registerUser(username: string, email: string, password: string): { success: boolean; message: string; user?: any } {
  const users = getUsers();
  
  const lowerUsername = username.trim().toLowerCase();
  const lowerEmail = email.trim().toLowerCase();

  const userExists = users.find(u => u.username.toLowerCase() === lowerUsername || u.email.toLowerCase() === lowerEmail);
  if (userExists) {
    return { success: false, message: 'Username or Email already registered' };
  }

  const now = Date.now();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  const trialExpiry = new Date(now + sevenDays).toISOString();

  const newUser = {
    id: 'user_' + Math.random().toString(36).substr(2, 9),
    username: username.trim(),
    email: email.trim(),
    passwordHash: password, // For simplicity and robustness, store as plain text or simple hash
    isTrial: true,
    trialExpiresAt: trialExpiry,
    subscriptionStatus: 'trial' as SubscriptionStatus,
    subscriptionExpiresAt: trialExpiry,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  // Return user without passwordHash
  const { passwordHash, ...userResponse } = newUser;
  return { success: true, message: 'Registration successful! 7 days free trial active.', user: userResponse };
}

export function loginUser(usernameOrEmail: string, password: string): { success: boolean; message: string; user?: any } {
  const users = getUsers();
  const query = usernameOrEmail.trim().toLowerCase();

  const user = users.find(u => u.username.toLowerCase() === query || u.email.toLowerCase() === query);
  if (!user) {
    return { success: false, message: 'Invalid username or email' };
  }

  if (user.passwordHash !== password) {
    return { success: false, message: 'Incorrect password' };
  }

  // Check and update their status before completing login
  const updatedUser = verifyUserExpiry(user);
  if (updatedUser.subscriptionStatus === 'locked' || updatedUser.subscriptionStatus === 'expired') {
    // Save updated status
    const index = users.findIndex(u => u.id === user.id);
    users[index] = updatedUser;
    saveUsers(users);
  }

  const { passwordHash, ...userResponse } = updatedUser;
  return { success: true, message: 'Login successful', user: userResponse };
}

// Check and update expiry status for a single user
export function verifyUserExpiry(user: any): any {
  // If already locked, keep as locked
  if (user.subscriptionStatus === 'locked') {
    return user;
  }

  const now = new Date();
  const trialExpiry = new Date(user.trialExpiresAt);
  const subExpiry = new Date(user.subscriptionExpiresAt);

  if (user.isTrial) {
    if (now > trialExpiry) {
      user.subscriptionStatus = 'expired';
    } else {
      user.subscriptionStatus = 'trial';
    }
  } else {
    if (now > subExpiry) {
      user.subscriptionStatus = 'expired';
    } else {
      user.subscriptionStatus = 'active';
    }
  }

  return user;
}

// Scans all users in DB and updates expired ones
export function checkAndExpireAllUsers(): number {
  const users = getUsers();
  let updatedCount = 0;

  const updatedUsers = users.map(user => {
    const oldStatus = user.subscriptionStatus;
    const checkedUser = verifyUserExpiry(user);
    if (checkedUser.subscriptionStatus !== oldStatus) {
      updatedCount++;
    }
    return checkedUser;
  });

  if (updatedCount > 0) {
    saveUsers(updatedUsers);
  }

  return updatedCount;
}

// Admin overrides
export function extendSubscription(userId: string, days: number, status: SubscriptionStatus = 'active'): { success: boolean; message: string; user?: any } {
  const users = getUsers();
  const index = users.findIndex(u => u.id === userId);
  
  if (index === -1) {
    return { success: false, message: 'User not found' };
  }

  const user = users[index];
  const now = Date.now();
  const currentExpiry = new Date(user.subscriptionExpiresAt).getTime();
  
  // Extend from current expiry if it's in the future, otherwise from now
  const baseTime = currentExpiry > now ? currentExpiry : now;
  const extensionTime = days * 24 * 60 * 60 * 1000;
  const newExpiry = new Date(baseTime + extensionTime).toISOString();

  user.subscriptionExpiresAt = newExpiry;
  user.subscriptionStatus = status;
  user.isTrial = false; // Upgrade to subscriber

  users[index] = user;
  saveUsers(users);

  const { passwordHash, ...userResponse } = user;
  return { success: true, message: `Subscription extended by ${days} days!`, user: userResponse };
}

export function manualLockUnlock(userId: string, lock: boolean): { success: boolean; message: string; user?: any } {
  const users = getUsers();
  const index = users.findIndex(u => u.id === userId);

  if (index === -1) {
    return { success: false, message: 'User not found' };
  }

  const user = users[index];
  
  if (lock) {
    user.subscriptionStatus = 'locked';
  } else {
    // Recalculate their active status based on dates
    user.subscriptionStatus = 'active';
    const checkedUser = verifyUserExpiry(user);
    users[index] = checkedUser;
  }

  saveUsers(users);

  const { passwordHash, ...userResponse } = users[index];
  return { success: true, message: `User account successfully ${lock ? 'locked' : 'unlocked'}.`, user: userResponse };
}

export function deleteUser(userId: string): { success: boolean; message: string } {
  let users = getUsers();
  const exists = users.some(u => u.id === userId);
  if (!exists) {
    return { success: false, message: 'User not found' };
  }

  users = users.filter(u => u.id !== userId);
  saveUsers(users);
  return { success: true, message: 'User deleted successfully' };
}
