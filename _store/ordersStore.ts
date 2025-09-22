// src/_store/ordersStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  orderId: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  status: 'preparing' | 'confirmed' | 'out_for_delivery' | 'delivered' | 'cancelled';
  timestamp: number;
  estimatedDelivery?: number;
  deliveryAddress?: string;
  customerNotes?: string;
}

interface OrdersState {
  orders: Order[];
  currentOrder: Order | null;
  addOrder: (order: Omit<Order, 'timestamp'>) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  getOrderById: (orderId: string) => Order | undefined;
  getOrdersByStatus: (status: Order['status']) => Order[];
  removeOrder: (orderId: string) => void;
  clearAllOrders: () => void;
  setCurrentOrder: (order: Order | null) => void;
}

const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      currentOrder: null,

      addOrder: (orderData) => {
        const newOrder: Order = {
          ...orderData,
          timestamp: Date.now(),
        };
        
        set((state) => ({
          orders: [newOrder, ...state.orders],
          currentOrder: newOrder,
        }));
      },

      updateOrderStatus: (orderId, status) => {
        set((state) => ({
          orders: state.orders.map((order) =>
            order.orderId === orderId ? { ...order, status } : order
          ),
          currentOrder: state.currentOrder?.orderId === orderId 
            ? { ...state.currentOrder, status }
            : state.currentOrder,
        }));
      },

      getOrderById: (orderId) => {
        return get().orders.find((order) => order.orderId === orderId);
      },

      getOrdersByStatus: (status) => {
        return get().orders.filter((order) => order.status === status);
      },

      removeOrder: (orderId) => {
        set((state) => ({
          orders: state.orders.filter((order) => order.orderId !== orderId),
          currentOrder: state.currentOrder?.orderId === orderId 
            ? null 
            : state.currentOrder,
        }));
      },

      clearAllOrders: () => {
        set({ orders: [], currentOrder: null });
      },

      setCurrentOrder: (order) => {
        set({ currentOrder: order });
      },
    }),
    {
      name: 'orders-storage',
      partialize: (state) => ({
        orders: state.orders,
      }),
    }
  )
);

export default useOrdersStore;