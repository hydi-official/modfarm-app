// src/store/cartStore.ts
import { create } from 'zustand';
import { Product } from '../assets/data/productsData';

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  selectedSize?: string;
}

interface CartStore {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  total: number;
  
  // Actions
  addItem: (product: Product, size?: string) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  getItemQuantity: (productId: string, size?: string) => number;
}

const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  totalItems: 0,
  subtotal: 0,
  total: 0,

  addItem: (product: Product, size?: string) => {
    const cartItemId = size ? `${product.id}-${size}` : product.id;
    const existingItem = get().items.find(item => item.id === cartItemId);

    if (existingItem) {
      // If item exists, increase quantity
      set(state => {
        const updatedItems = state.items.map(item =>
          item.id === cartItemId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
        
        const totalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
        const subtotal = updatedItems.reduce((sum, item) => {
          const price = item.product.hasDiscount 
            ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
            : item.product.price;
          return sum + (price * item.quantity);
        }, 0);
        
        return {
          items: updatedItems,
          totalItems,
          subtotal,
          total: subtotal + 3.2 // Adding delivery fee
        };
      });
    } else {
      // Add new item
      const newItem: CartItem = {
        id: cartItemId,
        product,
        quantity: 1,
        selectedSize: size
      };

      set(state => {
        const updatedItems = [...state.items, newItem];
        const totalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
        const subtotal = updatedItems.reduce((sum, item) => {
          const price = item.product.hasDiscount 
            ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
            : item.product.price;
          return sum + (price * item.quantity);
        }, 0);
        
        return {
          items: updatedItems,
          totalItems,
          subtotal,
          total: subtotal + 3.2 // Adding delivery fee
        };
      });
    }
  },

  removeItem: (id: string) => {
    set(state => {
      const updatedItems = state.items.filter(item => item.id !== id);
      const totalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
      const subtotal = updatedItems.reduce((sum, item) => {
        const price = item.product.hasDiscount 
          ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
          : item.product.price;
        return sum + (price * item.quantity);
      }, 0);
      
      return {
        items: updatedItems,
        totalItems,
        subtotal,
        total: subtotal + (subtotal > 0 ? 3.2 : 0) // Only add delivery fee if cart has items
      };
    });
  },

  updateQuantity: (id: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }

    set(state => {
      const updatedItems = state.items.map(item =>
        item.id === id ? { ...item, quantity } : item
      );
      
      const totalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
      const subtotal = updatedItems.reduce((sum, item) => {
        const price = item.product.hasDiscount 
          ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
          : item.product.price;
        return sum + (price * item.quantity);
      }, 0);
      
      return {
        items: updatedItems,
        totalItems,
        subtotal,
        total: subtotal + 3.2 // Adding delivery fee
      };
    });
  },

  clearCart: () => {
    set({
      items: [],
      totalItems: 0,
      subtotal: 0,
      total: 0
    });
  },

  getItemQuantity: (productId: string, size?: string) => {
    const cartItemId = size ? `${productId}-${size}` : productId;
    const item = get().items.find(item => item.id === cartItemId);
    return item ? item.quantity : 0;
  }
}));

export default useCartStore;