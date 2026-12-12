import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'ygg_system_notifications';
const SYNC_EVENT = 'system_notifications_updated';

const SystemNotificationContext = createContext();

export const useSystemNotification = () => {
  const context = useContext(SystemNotificationContext);
  if (!context) {
    throw new Error('useSystemNotification must be used within a SystemNotificationProvider');
  }
  return context;
};

const isLegacyMockNotification = (n) =>
  n &&
  n.id === '1' &&
  n.author === 'System' &&
  n.title === 'Chào mừng bạn đến với Yggdrasil';

const readNotificationsFromStorage = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter(n => !isLegacyMockNotification(n));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
};

const persistNotifications = (list) => {
  try {
    // Keep at most 150 most recent notifications to protect localStorage quota
    const trimmed = list.slice(0, 150);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event(SYNC_EVENT));
    return trimmed;
  } catch {
    return list;
  }
};

const getUserReaderKey = (user) => {
  if (!user) return 'guest';
  return user.id || user.email || user.name || 'guest';
};

const isNotificationForUser = (n, currentUser) => {
  if (!n || n.isActive === false) return false;

  const hasSpecificRecipient = Boolean(n.recipientId || n.recipientEmail || n.recipientName);
  const isBroadcast = !hasSpecificRecipient && (!n.recipientRole || n.recipientRole === 'ALL');

  if (isBroadcast) return true;
  if (!currentUser) return false;

  // Role-based targeting (e.g. Staff receiving new order requests or pending posts)
  if (n.recipientRole && !hasSpecificRecipient) {
    if (Array.isArray(n.recipientRole)) {
      return n.recipientRole.includes(currentUser.role);
    }
    return currentUser.role === n.recipientRole;
  }

  // User-specific targeting
  if (n.recipientId && currentUser.id && n.recipientId === currentUser.id) return true;
  if (
    n.recipientEmail &&
    currentUser.email &&
    n.recipientEmail.toLowerCase() === currentUser.email.toLowerCase()
  ) {
    return true;
  }
  if (
    n.recipientName &&
    currentUser.name &&
    n.recipientName.toLowerCase() === currentUser.name.toLowerCase()
  ) {
    return true;
  }

  return false;
};

const isNotificationReadBy = (n, readerKey) => {
  if (Array.isArray(n.readBy)) {
    return n.readBy.includes(readerKey);
  }
  return Boolean(n.isRead);
};

export const SystemNotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState(() => readNotificationsFromStorage());

  // Sync across tabs & same-tab updates
  useEffect(() => {
    const syncData = (e) => {
      if (e.type === SYNC_EVENT || e.key === STORAGE_KEY) {
        setNotifications(readNotificationsFromStorage());
      }
    };
    window.addEventListener('storage', syncData);
    window.addEventListener(SYNC_EVENT, syncData);
    return () => {
      window.removeEventListener('storage', syncData);
      window.removeEventListener(SYNC_EVENT, syncData);
    };
  }, []);

  const addNotification = useCallback((notification) => {
    const latest = readNotificationsFromStorage();
    const nowIso = notification.date || new Date().toISOString();
    const newId = notification.id || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const newNotification = {
      ...notification,
      id: newId,
      date: nowIso,
      isRead: false,
      readBy: [],
      isActive: notification.isActive !== undefined ? notification.isActive : true,
    };

    let updated;
    if (notification.dedupeKey) {
      const existingIndex = latest.findIndex(n => n.dedupeKey === notification.dedupeKey);
      if (existingIndex !== -1) {
        const filtered = latest.filter((_, idx) => idx !== existingIndex);
        updated = [newNotification, ...filtered];
      } else {
        updated = [newNotification, ...latest];
      }
    } else {
      updated = [newNotification, ...latest];
    }

    const saved = persistNotifications(updated);
    setNotifications(saved);
    return newNotification;
  }, []);

  const updateNotification = useCallback((id, updatedData) => {
    const latest = readNotificationsFromStorage();
    const updated = latest.map(n => (n.id === id ? { ...n, ...updatedData } : n));
    const saved = persistNotifications(updated);
    setNotifications(saved);
  }, []);

  const deleteNotification = useCallback((id) => {
    const latest = readNotificationsFromStorage();
    const updated = latest.filter(n => n.id !== id);
    const saved = persistNotifications(updated);
    setNotifications(saved);
  }, []);

  const toggleNotificationActive = useCallback((id) => {
    const latest = readNotificationsFromStorage();
    const updated = latest.map(n => (n.id === id ? { ...n, isActive: !n.isActive } : n));
    const saved = persistNotifications(updated);
    setNotifications(saved);
  }, []);

  const readerKey = getUserReaderKey(user);

  const markAsRead = useCallback((id) => {
    const latest = readNotificationsFromStorage();
    const key = getUserReaderKey(user);
    const updated = latest.map(n => {
      if (n.id !== id) return n;
      const existingReadBy = Array.isArray(n.readBy) ? n.readBy : [];
      const nextReadBy = existingReadBy.includes(key) ? existingReadBy : [...existingReadBy, key];
      return { ...n, readBy: nextReadBy, isRead: true };
    });
    const saved = persistNotifications(updated);
    setNotifications(saved);
  }, [user]);

  const markAllAsRead = useCallback(() => {
    const latest = readNotificationsFromStorage();
    const key = getUserReaderKey(user);
    const updated = latest.map(n => {
      if (!isNotificationForUser(n, user)) return n;
      const existingReadBy = Array.isArray(n.readBy) ? n.readBy : [];
      const nextReadBy = existingReadBy.includes(key) ? existingReadBy : [...existingReadBy, key];
      return { ...n, readBy: nextReadBy, isRead: true };
    });
    const saved = persistNotifications(updated);
    setNotifications(saved);
  }, [user]);

  // Active notifications visible to the current user, sorted newest first with computed per-user isRead
  const activeNotifications = useMemo(() => {
    return notifications
      .filter(n => isNotificationForUser(n, user))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map(n => ({
        ...n,
        isRead: isNotificationReadBy(n, readerKey),
      }));
  }, [notifications, user, readerKey]);

  const unreadCount = useMemo(
    () => activeNotifications.filter(n => !n.isRead).length,
    [activeNotifications]
  );

  const broadcastNotifications = useMemo(
    () => notifications.filter(n => !n.isSystemAuto),
    [notifications]
  );

  const value = {
    notifications,
    broadcastNotifications,
    activeNotifications,
    unreadCount,
    addNotification,
    updateNotification,
    deleteNotification,
    toggleNotificationActive,
    markAsRead,
    markAllAsRead,
  };

  return (
    <SystemNotificationContext.Provider value={value}>
      {children}
    </SystemNotificationContext.Provider>
  );
};
