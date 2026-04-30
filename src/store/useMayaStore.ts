import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MayaItem } from '../types';
import { CategoryType } from '../theme';

interface MayaStore {
  items: MayaItem[];
  isProcessing: boolean;

  addItem: (item: MayaItem) => void;
  updateItem: (id: string, updates: Partial<MayaItem>) => void;
  dismissItem: (id: string) => void;
  markDone: (id: string) => void;
  getItemsByCategory: (category: CategoryType) => MayaItem[];
  getTodayItems: () => MayaItem[];
  getPendingCount: () => number;
  setProcessing: (val: boolean) => void;
  loadItems: () => Promise<void>;
  persistItems: () => Promise<void>;
}

export const useMayaStore = create<MayaStore>((set, get) => ({
  items: [],
  isProcessing: false,

  addItem: (item) => {
    set((state) => ({ items: [item, ...state.items] }));
    get().persistItems();
  },

  updateItem: (id, updates) => {
    set((state) => ({
      items: state.items.map((i) =>
        i.id === id ? { ...i, ...updates, updatedAt: new Date() } : i
      ),
    }));
    get().persistItems();
  },

  dismissItem: (id) => {
    get().updateItem(id, { status: 'dismissed' });
  },

  markDone: (id) => {
    get().updateItem(id, { status: 'done' });
  },

  getItemsByCategory: (category) => {
    return get().items.filter(
      (i) => i.category === category && i.status !== 'dismissed'
    );
  },

  getTodayItems: () => {
    const today = new Date().toDateString();
    return get().items.filter(
      (i) => new Date(i.createdAt).toDateString() === today && i.status !== 'dismissed'
    );
  },

  getPendingCount: () => {
    return get().items.filter(
      (i) => i.status === 'pending' || i.status === 'ready'
    ).length;
  },

  setProcessing: (val) => set({ isProcessing: val }),

  loadItems: async () => {
    try {
      const stored = await AsyncStorage.getItem('maya-items');
      if (stored) {
        const parsed = JSON.parse(stored).map((item: any) => ({
          ...item,
          createdAt: new Date(item.createdAt),
          updatedAt: new Date(item.updatedAt),
        }));
        set({ items: parsed });
      }
    } catch (e) {
      console.error('Failed to load items:', e);
    }
  },

  persistItems: async () => {
    try {
      await AsyncStorage.setItem('maya-items', JSON.stringify(get().items));
    } catch (e) {
      console.error('Failed to persist items:', e);
    }
  },
}));
