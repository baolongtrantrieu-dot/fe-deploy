import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Check, XCircle, Clock, Package } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { useNotification } from '../../context/NotificationContext';

const StaffOrders = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'orders-all';
  const orderIdFromUrl = searchParams.get('orderId');

  const { orders: ordersList, updateOrderStatus } = useOrders();
  const { showNotification } = useNotification();
  const [selectedManagerOrderId, setSelectedManagerOrderId] = useState(orderIdFromUrl || null);

  useEffect(() => {
    if (orderIdFromUrl) {
      setSelectedManagerOrderId(orderIdFromUrl);
    }
  }, [orderIdFromUrl]);

  const counts = useMemo(() => ({
    all: ordersList.length,
    pending: ordersList.filter(o => o.status === 'Chờ xác nhận').length,
    shipping: ordersList.filter(o => o.status === 'Đang giao' || o.status === 'Đang giao hàng' || o.status === 'Đang đóng gói').length,
    completed: ordersList.filter(o => o.status === 'Hoàn thành' || o.status === 'Đã giao thành công').length,
    cancelled: ordersList.filter(o => o.status === 'Đã hủy').length,
  }), [ordersList]);

  const filteredOrders = useMemo(() => {
    return ordersList.filter(o => {
      if (currentTab === 'orders-pending') return o.status === 'Chờ xác nhận';
      if (currentTab === 'orders-shipping') return o.status === 'Đang giao' || o.status === 'Đang giao hàng' || o.status === 'Đang đóng gói';
      if (currentTab === 'orders-completed') return o.status === 'Hoàn thành' || o.status === 'Đã giao thành công';
      if (currentTab === 'orders-cancelled') return o.status === 'Đã hủy';
      return true; // orders-all
    });
  }, [ordersList, currentTab]);

  const tabs = [
    { id: 'orders-all', label: 'Tất cả', count: counts.all },
    { id: 'orders-pending', label: 'Chờ xác nhận', count: counts.pending, highlight: counts.pending > 0 },
    { id: 'orders-shipping', label: 'Đang xử lý & Giao', count: counts.shipping },
    { id: 'orders-completed', label: 'Hoàn thành', count: counts.completed },
    { id: 'orders-cancelled', label: 'Đã hủy', count: counts.cancelled },
  ];

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleCloseDetail = () => {
    setSelectedManagerOrderId(null);
    if (searchParams.has('orderId')) {
      setSearchParams({ tab: currentTab });
    }
  };

  const handleUpdateOrderStatus = (orderId, newStatus) => {
    updateOrderStatus(orderId, newStatus);
    showNotification({
      type: 'success',
      message: newStatus === 'Đang đóng gói'
        ? `Đã xác nhận đơn hàng ${orderId} và thông báo tới khách hàng!`
        : `Đã cập nhật trạng thái đơn ${orderId} sang "${newStatus}".`
    });
    if (currentTab === 'orders-pending' && newStatus !== 'Chờ xác nhận') {
      handleCloseDetail();
    }
  };

  const handleCancelOrder = (orderId) => {
    showNotification({
      type: 'confirm',
      title: 'Hủy đơn hàng',
      message: `Bạn có chắc chắn muốn hủy đơn hàng ${orderId}?`,
      onConfirm: () => {
        handleUpdateOrderStatus(orderId, 'Đã hủy');
      }
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">Quản Lý Giao Dịch Đơn Hàng</h1>
          <p className="text-sm text-gray-500 mt-0.5">Xử lý các yêu cầu xác nhận đơn hàng, giao hàng và hoàn trả</p>
        </div>
        {counts.pending > 0 && (
          <button
            onClick={() => handleSelectTab('orders-pending')}
            className="inline-flex items-center gap-2 bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-bold text-sm px-4 py-2 rounded-full transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Clock size={16} />
            {counts.pending} đơn hàng chờ xác nhận
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(tab => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                isActive
                  ? 'bg-white/20 text-white'
                  : tab.highlight
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Order List Table (8/12 width) */}
        <div className="xl:col-span-8 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600 dark:text-gray-400">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 font-bold">
                <tr>
                  <th className="px-5 py-4 whitespace-nowrap w-[130px]">Mã đơn hàng</th>
                  <th className="px-5 py-4 min-w-[180px]">Khách hàng</th>
                  <th className="px-5 py-4 whitespace-nowrap w-[140px]">Ngày giao dịch</th>
                  <th className="px-5 py-4 whitespace-nowrap w-[150px]">Tổng tiền</th>
                  <th className="px-5 py-4 whitespace-nowrap w-[160px]">Trạng thái giao</th>
                  <th className="px-5 py-4 text-right whitespace-nowrap w-[120px]">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-12 text-center text-gray-500">
                      <Package size={36} className="mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                      <p className="font-medium">Không có đơn hàng nào trong mục này.</p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(o => (
                    <tr 
                      key={o.id} 
                      className={`hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors ${
                        selectedManagerOrderId === o.id ? 'bg-primary/5 dark:bg-primary/10' : ''
                      }`}
                    >
                      <td className="px-5 py-4 font-bold text-gray-900 dark:text-white text-base whitespace-nowrap">{o.id}</td>
                      <td className="px-5 py-4 font-semibold text-gray-800 dark:text-gray-200 min-w-[180px]">
                        <div>{o.customerName || o.customer}</div>
                        {o.customerPhone && (
                          <div className="text-xs text-gray-400 font-normal mt-0.5">{o.customerPhone}</div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-gray-500 font-medium whitespace-nowrap">{o.date}</td>
                      <td className="px-5 py-4 font-bold text-primary text-base whitespace-nowrap">{(o.total || 0).toLocaleString('vi-VN')} đ</td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-md text-xs font-bold ${
                          o.status === 'Chờ xác nhận' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                          o.status === 'Đang đóng gói' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300' :
                          o.status === 'Đang giao hàng' || o.status === 'Đang giao' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' :
                          o.status === 'Đã giao thành công' || o.status === 'Hoàn thành' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                          'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => setSelectedManagerOrderId(o.id)}
                            className="bg-primary/10 hover:bg-primary text-primary hover:text-white p-2 rounded-lg transition-colors cursor-pointer"
                            title="Xem chi tiết đơn hàng"
                          >
                            <Eye size={14} />
                          </button>
                          {o.status === 'Chờ xác nhận' && (
                            <>
                              <button 
                                onClick={() => handleUpdateOrderStatus(o.id, 'Đang đóng gói')}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg transition-colors cursor-pointer"
                                title="Xác nhận đơn hàng"
                              >
                                <Check size={14} />
                              </button>
                              <button 
                                onClick={() => handleCancelOrder(o.id)}
                                className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white p-2 rounded-lg transition-colors cursor-pointer"
                                title="Hủy đơn hàng"
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Selected Order Details (4/12 width) */}
        <div className="xl:col-span-4">
          {selectedManagerOrderId ? (
            (() => {
              const o = ordersList.find(order => order.id === selectedManagerOrderId);
              if (!o) return null;
              return (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md border border-gray-200 dark:border-gray-700 space-y-6 sticky top-24">
                  <div className="flex justify-between items-start border-b border-gray-100 dark:border-gray-700 pb-4">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900 dark:text-white">Chi tiết đơn {o.id}</h3>
                      <span className="text-xs text-gray-400">Ngày đặt: {o.date}</span>
                    </div>
                    <button 
                      onClick={handleCloseDetail}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-semibold border border-gray-200 dark:border-gray-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  {/* Customer Info */}
                  <div className="space-y-2 text-sm">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Thông tin khách hàng</h4>
                    <p className="text-gray-800 dark:text-gray-200"><span className="font-bold">Người nhận:</span> {o.customerName || o.customer}</p>
                    {o.customerEmail && (
                      <p className="text-gray-800 dark:text-gray-200"><span className="font-bold">Email:</span> {o.customerEmail}</p>
                    )}
                    <p className="text-gray-800 dark:text-gray-200"><span className="font-bold">Điện thoại:</span> {o.customerPhone || 'Chưa cung cấp'}</p>
                    <p className="text-gray-800 dark:text-gray-200"><span className="font-bold">Địa chỉ giao:</span> {o.shippingAddress || 'Chưa cung cấp'}</p>
                    <p className="text-gray-800 dark:text-gray-200"><span className="font-bold">Thanh toán:</span> {o.paymentMethod || 'Thanh toán khi nhận hàng (COD)'}</p>
                  </div>

                  {/* Items */}
                  <div className="space-y-3.5 border-t border-b border-gray-100 dark:border-gray-700 py-4">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Sản phẩm đã mua</h4>
                    <div className="space-y-3 max-h-48 overflow-y-auto">
                      {Array.isArray(o.items) ? (
                        o.items.map((item, index) => (
                          <div key={index} className="flex justify-between items-center text-sm gap-2">
                            <span className="text-gray-800 dark:text-gray-200 font-medium line-clamp-1 flex-1">
                              {item.quantity}x {item.name}
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white shrink-0">
                              {((item.price || 0) * (item.quantity || 1)).toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">{o.items}</p>
                      )}
                    </div>
                    <div className="flex justify-between items-center pt-2 font-bold text-base">
                      <span className="text-gray-900 dark:text-white">Tổng cộng:</span>
                      <span className="text-primary">{(o.total || 0).toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>

                  {/* Status Update Actions */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Cập nhật trạng thái</h4>
                    
                    {/* Big Confirmation buttons */}
                    {o.status === 'Chờ xác nhận' && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleUpdateOrderStatus(o.id, 'Đang đóng gói')}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Check size={18} /> Xác Nhận Đơn Hàng
                        </button>
                        <button 
                          onClick={() => handleCancelOrder(o.id)}
                          className="px-4 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400 font-bold py-3 rounded-xl transition-all border border-red-200 dark:border-red-800 flex items-center justify-center gap-1 cursor-pointer"
                          title="Hủy đơn hàng"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5">Chọn trạng thái khác:</label>
                      <select 
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white text-sm rounded-xl block p-3 outline-none font-bold"
                      >
                        <option value="Chờ xác nhận">Chờ xác nhận</option>
                        <option value="Đang đóng gói">Đang đóng gói</option>
                        <option value="Đang giao hàng">Đang giao hàng</option>
                        <option value="Đã giao thành công">Đã giao thành công</option>
                        <option value="Đã hủy">Đã hủy</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-8 border border-dashed border-gray-200 dark:border-gray-700 text-center text-gray-500">
              Chọn một đơn hàng từ danh sách bên trái để xem chi tiết biên nhận và thực hiện cập nhật trạng thái.
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default StaffOrders;
