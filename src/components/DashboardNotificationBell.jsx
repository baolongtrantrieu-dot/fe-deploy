import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Package, ShoppingBag, ThumbsUp, MessageCircle, CheckCheck, AlertTriangle } from 'lucide-react';
import { useSystemNotification } from '../context/SystemNotificationContext';

const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const ts = new Date(dateInput).getTime();
  if (Number.isNaN(ts)) return '';
  const seconds = Math.floor((Date.now() - ts) / 1000);
  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
};

const getNotificationIcon = (type) => {
  switch (type) {
    case 'order_request':
      return { Icon: ShoppingBag, bg: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400' };
    case 'order':
      return { Icon: Package, bg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400' };
    case 'forum_react':
      return { Icon: ThumbsUp, bg: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400' };
    case 'forum_reply':
    case 'forum_comment':
      return { Icon: MessageCircle, bg: 'bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400' };
    case 'forum_report':
      return { Icon: AlertTriangle, bg: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400' };
    default:
      return { Icon: Bell, bg: 'bg-primary/10 text-primary' };
  }
};

const DashboardNotificationBell = () => {
  const { activeNotifications, unreadCount, markAsRead, markAllAsRead } = useSystemNotification();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="relative text-gray-300 hover:text-white p-2 hover:bg-neutral-800 rounded-full transition-colors cursor-pointer"
        title="Thông báo"
        aria-label="Thông báo"
      >
        <Bell size={22} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full font-bold shadow">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full pt-2 z-50 w-80 sm:w-96">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden text-gray-800 dark:text-gray-200">
            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2 bg-gray-50/70 dark:bg-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                Thông báo {unreadCount > 0 ? `(${unreadCount} mới)` : ''}
              </p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck size={14} /> Đọc tất cả
                </button>
              )}
            </div>

            <div className="max-h-[360px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
              {activeNotifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">
                  <Bell size={28} className="mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                  Chưa có thông báo nào.
                </div>
              ) : (
                activeNotifications.map(n => {
                  const { Icon, bg } = getNotificationIcon(n.type);
                  return (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        markAsRead(n.id);
                        setIsOpen(false);
                        navigate(n.url || '/');
                      }}
                      className={`w-full text-left flex items-start gap-3 p-3.5 transition-colors cursor-pointer ${
                        n.isRead
                          ? 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/60'
                          : 'bg-emerald-50/60 dark:bg-emerald-900/20 hover:bg-emerald-50 dark:hover:bg-emerald-900/30'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${bg}`}>
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm line-clamp-2 ${n.isRead ? 'text-gray-800 dark:text-gray-200 font-medium' : 'text-gray-900 dark:text-white font-bold'}`}>
                          {n.title}
                        </p>
                        {n.content && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">{n.content}</p>
                        )}
                        <p className="text-[11px] text-gray-400 mt-1">{formatRelativeTime(n.date)}</p>
                      </div>
                      {!n.isRead && (
                        <span className="w-2.5 h-2.5 rounded-full bg-primary mt-2 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardNotificationBell;
