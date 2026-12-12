import { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { useSystemNotification } from './SystemNotificationContext';

const STORAGE_KEY = 'yggdrasil_orders';
const SYNC_EVENT = 'orders_updated';

const OrderContext = createContext();

export const useOrders = () => useContext(OrderContext);

// Dữ liệu đơn hàng mẫu ban đầu để hệ thống hiển thị sinh động
const initialOrders = [
  {
    id: 'YG-2026-1024',
    customerId: 'u1',
    customerName: 'Customer Yggdrasil',
    customerEmail: 'customer@yggdrasil.com',
    customerPhone: '08357757501',
    shippingAddress: '123 Đường Nông Nghiệp, Quận 1, TP. Hồ Chí Minh',
    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
    date: '19/06/2026 14:30',
    total: 335000,
    status: 'Đang giao hàng',
    items: [
      { id: 106, name: 'Phân trùn quế viên nén tan chậm SFarm', price: 65000, quantity: 2, image: '/product-1.png', category: 'Phân bón hữu cơ' },
      { id: 120, name: 'Phân cá vi sinh dạng nước Alaska', price: 180000, quantity: 1, image: '/product-1.png', category: 'Phân bón hữu cơ' }
    ]
  },
  {
    id: 'YG-2026-1023',
    customerId: 'u1',
    customerName: 'Customer Yggdrasil',
    customerEmail: 'customer@yggdrasil.com',
    customerPhone: '08357757501',
    shippingAddress: '123 Đường Nông Nghiệp, Quận 1, TP. Hồ Chí Minh',
    paymentMethod: 'Chuyển khoản ngân hàng',
    date: '18/06/2026 10:15',
    total: 150000,
    status: 'Đã giao thành công',
    items: [
      { id: 112, name: 'Phân gà Nhật Bản cao cấp dạng viên', price: 150000, quantity: 1, image: '/product-1.png', category: 'Phân bón hữu cơ' }
    ]
  },
  {
    id: 'YG-2026-1022',
    customerName: 'Nguyễn Văn Hùng',
    customerEmail: 'hung.nguyen@gmail.com',
    customerPhone: '0901234567',
    shippingAddress: '456 Lê Lợi, Quận Hải Châu, Đà Nẵng',
    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
    date: '22/06/2026 09:00',
    total: 310000,
    status: 'Chờ xác nhận',
    items: [
      { id: 106, name: 'Phân trùn quế viên nén tan chậm SFarm', price: 65000, quantity: 2, image: '/product-1.png', category: 'Phân bón hữu cơ' },
      { id: 131, name: 'Phân bón NPK 20-20-15 Phú Mỹ', price: 180000, quantity: 1, image: '/product-1.png', category: 'Phân bón vô cơ' }
    ]
  },
  {
    id: 'YG-2026-1021',
    customerName: 'Trần Thị Mai',
    customerEmail: 'mai.tran@yahoo.com',
    customerPhone: '0912345678',
    shippingAddress: '789 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh',
    paymentMethod: 'Chuyển khoản ngân hàng',
    date: '21/06/2026 11:20',
    total: 1200000,
    status: 'Đang giao hàng',
    items: [
      { id: 112, name: 'Phân gà Nhật Bản cao cấp dạng viên', price: 150000, quantity: 3, image: '/product-1.png', category: 'Phân bón hữu cơ' },
      { id: 139, name: 'Phân bón DAP Đình Vũ chất lượng', price: 125000, quantity: 6, image: '/product-1.png', category: 'Phân bón vô cơ' }
    ]
  },
  {
    id: 'YG-2026-1020',
    customerName: 'Lê Hoàng Nam',
    customerEmail: 'nam.le@hotmail.com',
    customerPhone: '0987654321',
    shippingAddress: '22 Bis Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh',
    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
    date: '20/06/2026 16:45',
    total: 235000,
    status: 'Đã giao thành công',
    items: [
      { id: 112, name: 'Phân gà Nhật Bản cao cấp dạng viên', price: 150000, quantity: 1, image: '/product-1.png', category: 'Phân bón hữu cơ' },
      { id: 105, name: 'Phân trùn quế nguyên chất SFarm Pb01', price: 85000, quantity: 1, image: '/product-1.png', category: 'Phân bón hữu cơ' }
    ]
  },
  {
    id: 'YG-2026-1019',
    customerName: 'Hoàng Kim Chi',
    customerEmail: 'chi.hoang@gmail.com',
    customerPhone: '0956789012',
    shippingAddress: '15 Trần Hưng Đạo, TP. Quy Nhơn, Bình Định',
    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
    date: '18/06/2026 14:00',
    total: 130000,
    status: 'Đã hủy',
    items: [
      { id: 106, name: 'Phân trùn quế viên nén tan chậm SFarm', price: 65000, quantity: 2, image: '/product-1.png', category: 'Phân bón hữu cơ' }
    ]
  }
];

const readOrdersFromStorage = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialOrders));
      return initialOrders;
    }
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : initialOrders;
  } catch {
    return initialOrders;
  }
};

const persistOrders = (list) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch (err) {
    console.error('Failed to persist orders:', err);
  }
};

const generateNextOrderId = (existingOrders) => {
  let maxNumber = 1024;
  existingOrders.forEach(order => {
    const match = typeof order.id === 'string' && order.id.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  });
  return `YG-2026-${maxNumber + 1}`;
};

const buildStatusNotification = (order, newStatus) => {
  const totalStr = (order.total || 0).toLocaleString('vi-VN');
  switch (newStatus) {
    case 'Đang đóng gói':
      return {
        title: `Đơn hàng #${order.id} đã được xác nhận`,
        content: `Nhân viên đã xác nhận đơn hàng trị giá ${totalStr} ₫ của bạn và đang chuẩn bị đóng gói.`
      };
    case 'Đang giao hàng':
    case 'Đang giao':
      return {
        title: `Đơn hàng #${order.id} đang được giao`,
        content: `Đơn hàng của bạn đang trên đường giao đến ${order.shippingAddress || 'địa chỉ nhận hàng'}.`
      };
    case 'Đã giao thành công':
    case 'Hoàn thành':
      return {
        title: `Đơn hàng #${order.id} đã giao thành công`,
        content: `Đơn hàng trị giá ${totalStr} ₫ đã hoàn tất. Cảm ơn bạn đã tin tưởng mua sắm tại Yggdrasil!`
      };
    case 'Đã hủy':
      return {
        title: `Đơn hàng #${order.id} đã bị hủy`,
        content: `Đơn hàng #${order.id} đã được cập nhật sang trạng thái Đã hủy.`
      };
    default:
      return {
        title: `Cập nhật đơn hàng #${order.id}`,
        content: `Trạng thái đơn hàng của bạn vừa chuyển sang: ${newStatus}.`
      };
  }
};

export const OrderProvider = ({ children }) => {
  const { addNotification } = useSystemNotification();
  const [orders, setOrders] = useState(() => readOrdersFromStorage());

  // Đồng bộ đơn hàng theo thời gian thực giữa các tab (Customer <-> Staff <-> Manager)
  useEffect(() => {
    const syncOrders = (e) => {
      if (e.type === SYNC_EVENT || e.key === STORAGE_KEY) {
        setOrders(readOrdersFromStorage());
      }
    };
    window.addEventListener('storage', syncOrders);
    window.addEventListener(SYNC_EVENT, syncOrders);
    return () => {
      window.removeEventListener('storage', syncOrders);
      window.removeEventListener(SYNC_EVENT, syncOrders);
    };
  }, []);

  // Thêm đơn hàng mới từ giỏ hàng
  const addOrder = useCallback((orderData) => {
    const latestOrders = readOrdersFromStorage();
    const newOrder = {
      id: generateNextOrderId(latestOrders),
      status: 'Chờ xác nhận',
      createdAt: Date.now(),
      date: new Date().toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }),
      ...orderData
    };

    const updatedOrders = [newOrder, ...latestOrders];
    persistOrders(updatedOrders);
    setOrders(updatedOrders);

    // Đồng bộ thống kê đơn hàng vào CustomerContext nếu có khách hàng tương ứng
    try {
      const savedCustomers = localStorage.getItem('yggdrasil_customers');
      if (savedCustomers && newOrder.customerEmail) {
        const parsedCustomers = JSON.parse(savedCustomers);
        let changed = false;
        const nextCustomers = parsedCustomers.map(c => {
          if (c.email?.toLowerCase() === newOrder.customerEmail.toLowerCase()) {
            changed = true;
            return {
              ...c,
              ordersCount: (c.ordersCount || 0) + 1,
              totalSpent: (c.totalSpent || 0) + (newOrder.total || 0)
            };
          }
          return c;
        });
        if (changed) {
          localStorage.setItem('yggdrasil_customers', JSON.stringify(nextCustomers));
          window.dispatchEvent(new Event('customers_updated'));
        }
      }
    } catch {
      // ignore customer sync errors
    }

    const totalItemsCount = Array.isArray(newOrder.items)
      ? newOrder.items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 1), 0)
      : 1;

    // 1. Gửi thông báo cho Staff về yêu cầu đơn hàng mới cần xác nhận
    addNotification({
      type: 'order_request',
      title: `Đơn hàng mới cần xác nhận #${newOrder.id}`,
      content: `${newOrder.customerName} vừa đặt đơn hàng trị giá ${(newOrder.total || 0).toLocaleString('vi-VN')} ₫ (${totalItemsCount} sản phẩm).`,
      url: `/staff/orders?tab=orders-pending&orderId=${newOrder.id}`,
      recipientRole: 'Staff',
      author: newOrder.customerName || 'Khách hàng',
      isSystemAuto: true,
      meta: { orderId: newOrder.id, status: newOrder.status }
    });

    // 2. Gửi thông báo đặt hàng hoàn tất cho chính khách hàng đặt đơn
    if (newOrder.customerId || newOrder.customerEmail) {
      addNotification({
        type: 'order',
        title: `Đặt hàng thành công #${newOrder.id}`,
        content: `Đơn hàng trị giá ${(newOrder.total || 0).toLocaleString('vi-VN')} ₫ đã được đặt hoàn tất và đang chờ nhân viên xác nhận.`,
        url: `/orders?orderId=${newOrder.id}`,
        recipientId: newOrder.customerId || null,
        recipientEmail: newOrder.customerEmail || null,
        author: 'Yggdrasil',
        isSystemAuto: true,
        meta: { orderId: newOrder.id, status: newOrder.status }
      });
    }

    return newOrder;
  }, [addNotification]);

  // Cập nhật trạng thái đơn hàng (sử dụng bởi Staff / Manager)
  const updateOrderStatus = useCallback((orderId, newStatus) => {
    const latestOrders = readOrdersFromStorage();
    const targetOrder = latestOrders.find(o => o.id === orderId);
    if (!targetOrder) return;

    const statusChanged = targetOrder.status !== newStatus;
    const updatedOrders = latestOrders.map(o =>
      o.id === orderId ? { ...o, status: newStatus } : o
    );
    persistOrders(updatedOrders);
    setOrders(updatedOrders);

    if (statusChanged && (targetOrder.customerId || targetOrder.customerEmail || targetOrder.customerName)) {
      const { title, content } = buildStatusNotification(targetOrder, newStatus);
      addNotification({
        type: 'order',
        title,
        content,
        url: `/orders?orderId=${targetOrder.id}`,
        recipientId: targetOrder.customerId || null,
        recipientEmail: targetOrder.customerEmail || null,
        recipientName: (!targetOrder.customerId && !targetOrder.customerEmail) ? targetOrder.customerName : null,
        author: 'Yggdrasil',
        isSystemAuto: true,
        meta: { orderId: targetOrder.id, status: newStatus }
      });
    }
  }, [addNotification]);

  const pendingOrdersCount = useMemo(
    () => orders.filter(o => o.status === 'Chờ xác nhận').length,
    [orders]
  );

  return (
    <OrderContext.Provider value={{ orders, pendingOrdersCount, addOrder, updateOrderStatus }}>
      {children}
    </OrderContext.Provider>
  );
};
