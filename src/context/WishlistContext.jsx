import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNotification } from './NotificationContext';
import { useAuth } from './AuthContext';

const LEGACY_STORAGE_KEY = 'wishlist';
const SYNC_EVENT = 'wishlist_updated';

const WishlistContext = createContext();

export const useWishlist = () => {
  return useContext(WishlistContext);
};

const getStorageKey = (user) => {
  if (!user) return null;
  const userKey = user.id || user.email;
  return userKey ? `wishlist_${userKey}` : null;
};

const readWishlistForUser = (user) => {
  const key = getStorageKey(user);
  if (!key) return [];
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const persistWishlistForUser = (user, items) => {
  const key = getStorageKey(user);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore quota error
  }
};

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [wishlistItems, setWishlistItems] = useState(() => readWishlistForUser(user));

  // Xóa key 'wishlist' dùng chung cũ (nếu còn tồn tại) để tránh rò rỉ dữ liệu khi chưa đăng nhập
  useEffect(() => {
    try {
      if (localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Cập nhật danh sách yêu thích ngay khi đăng nhập / đăng xuất / đổi tài khoản
  useEffect(() => {
    setWishlistItems(readWishlistForUser(user));
  }, [user]);

  // Đồng bộ theo thời gian thực giữa các tab cho cùng tài khoản đang đăng nhập
  useEffect(() => {
    const currentKey = getStorageKey(user);
    const syncWishlist = (e) => {
      if (e.type === SYNC_EVENT || (currentKey && e.key === currentKey)) {
        setWishlistItems(readWishlistForUser(user));
      }
    };
    window.addEventListener('storage', syncWishlist);
    window.addEventListener(SYNC_EVENT, syncWishlist);
    return () => {
      window.removeEventListener('storage', syncWishlist);
      window.removeEventListener(SYNC_EVENT, syncWishlist);
    };
  }, [user]);

  const isInWishlist = useCallback(
    (productId) => {
      if (!user) return false;
      return wishlistItems.some((item) => item.id === productId);
    },
    [user, wishlistItems]
  );

  const addToWishlist = useCallback((product) => {
    if (!user) return;
    const latest = readWishlistForUser(user);
    if (!latest.some((item) => item.id === product.id)) {
      const next = [...latest, product];
      persistWishlistForUser(user, next);
      setWishlistItems(next);
      showNotification({ type: 'success', message: 'Đã thêm vào danh sách yêu thích!' });
    }
  }, [user, showNotification]);

  const removeFromWishlist = useCallback((productId) => {
    if (!user) return;
    const latest = readWishlistForUser(user);
    const next = latest.filter((item) => item.id !== productId);
    persistWishlistForUser(user, next);
    setWishlistItems(next);
    showNotification({ type: 'success', message: 'Đã xóa khỏi danh sách yêu thích!' });
  }, [user, showNotification]);

  const toggleWishlist = useCallback((product) => {
    if (!user) return;
    const latest = readWishlistForUser(user);
    if (latest.some((item) => item.id === product.id)) {
      const next = latest.filter((item) => item.id !== product.id);
      persistWishlistForUser(user, next);
      setWishlistItems(next);
      showNotification({ type: 'success', message: 'Đã xóa khỏi danh sách yêu thích!' });
    } else {
      const next = [...latest, product];
      persistWishlistForUser(user, next);
      setWishlistItems(next);
      showNotification({ type: 'success', message: 'Đã thêm vào danh sách yêu thích!' });
    }
  }, [user, showNotification]);

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems: user ? wishlistItems : [],
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};
