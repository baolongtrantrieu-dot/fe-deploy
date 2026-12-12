import { Link } from 'react-router-dom';
import { MessageSquare, CheckCircle, ShoppingCart, Clock, Check, Eye, ArrowRight } from 'lucide-react';
import { useForum } from '../../context/ForumContext';
import { useOrders } from '../../context/OrderContext';
import { useNotification } from '../../context/NotificationContext';
import { motion } from 'framer-motion';

const StaffOverview = () => {
  const { pendingPosts, posts } = useForum();
  const { orders, updateOrderStatus } = useOrders();
  const { showNotification } = useNotification();

  const totalPostsCount = posts.length + pendingPosts.length;
  const pendingPostsCount = pendingPosts.length;
  const pendingOrders = orders.filter(o => o.status === 'Chờ xác nhận');

  const handleQuickConfirm = (orderId) => {
    updateOrderStatus(orderId, 'Đang đóng gói');
    showNotification({
      type: 'success',
      message: `Đã xác nhận đơn hàng ${orderId} và thông báo tới khách hàng!`
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Tổng Quan Nhân Viên</h1>
          <p className="text-base text-gray-500 mt-1">Theo dõi yêu cầu xác nhận đơn hàng và kiểm duyệt diễn đàn</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Link
          to="/staff/orders?tab=orders-pending"
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-amber-200/70 dark:border-amber-800/50 p-6 flex items-center gap-5 transition-transform hover:-translate-y-1"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock size={26} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Đơn Chờ Xác Nhận</p>
            <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">{pendingOrders.length}</h3>
          </div>
        </Link>

        <Link
          to="/staff/orders?tab=orders-all"
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/50 p-6 flex items-center gap-5 transition-transform hover:-translate-y-1"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShoppingCart size={26} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tổng Đơn Hàng</p>
            <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">{orders.length}</h3>
          </div>
        </Link>

        <Link
          to="/staff/forum/posts"
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/50 p-6 flex items-center gap-5 transition-transform hover:-translate-y-1"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <CheckCircle size={26} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Bài Chờ Duyệt</p>
            <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">{pendingPostsCount}</h3>
          </div>
        </Link>

        <Link
          to="/staff/forum/posts"
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/50 p-6 flex items-center gap-5 transition-transform hover:-translate-y-1"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <MessageSquare size={26} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tổng Bài Viết</p>
            <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">{totalPostsCount}</h3>
          </div>
        </Link>
      </div>

      {/* Pending Orders Request Queue */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <Clock size={20} className="text-amber-500" />
              Yêu Cầu Đơn Hàng Cần Xác Nhận ({pendingOrders.length})
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Các đơn hàng mới từ khách hàng đang chờ nhân viên duyệt</p>
          </div>
          <Link
            to="/staff/orders?tab=orders-pending"
            className="text-sm font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Xem tất cả <ArrowRight size={15} />
          </Link>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-sm">
            <CheckCircle size={40} className="mx-auto text-emerald-500 mb-2" />
            Hiện không có đơn hàng nào đang chờ xác nhận.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {pendingOrders.slice(0, 5).map(order => (
              <div key={order.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-gray-900 dark:text-white">{order.id}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-bold">
                      Chờ xác nhận
                    </span>
                    <span className="text-xs text-gray-400">{order.date}</span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    <span className="font-semibold">{order.customerName}</span>
                    {order.customerPhone ? ` • ${order.customerPhone}` : ''}
                    {' • '}
                    <span className="font-bold text-primary">{(order.total || 0).toLocaleString('vi-VN')} ₫</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/staff/orders?tab=orders-pending&orderId=${order.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
                  >
                    <Eye size={14} /> Chi tiết
                  </Link>
                  <button
                    onClick={() => handleQuickConfirm(order.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                  >
                    <Check size={14} /> Xác nhận ngay
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default StaffOverview;
