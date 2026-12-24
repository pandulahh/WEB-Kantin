"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productId: number;
  slug: string;
  nama: string;
  harga: number;
  foto_url: string | null;
  bisa_preorder: boolean;
  qty: number;
  catatan?: string;
}

interface SavedBuyerProfile {
  nama: string;
  kelas: string;
  email: string;
  whatsapp: string;
}

interface CartState {
  items: CartItem[];
  savedProfile: SavedBuyerProfile | null;
  rememberProfile: boolean;
  lastToast: string | null;
  addItem: (item: Omit<CartItem, "qty">, maxQty?: number) => void;
  updateQty: (productId: number, qty: number, maxQty?: number) => void;
  updateNote: (productId: number, catatan: string) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  setSavedProfile: (profile: SavedBuyerProfile | null, remember: boolean) => void;
  clearToast: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      savedProfile: null,
      rememberProfile: false,
      lastToast: null,

      addItem: (item, maxQty = 5) => {
        const current = get().items;
        const existing = current.find((i) => i.productId === item.productId);
        if (existing) {
          const nextQty = Math.min(maxQty, existing.qty + 1);
          set({
            items: current.map((i) =>
              i.productId === item.productId ? { ...i, qty: nextQty, harga: item.harga } : i
            ),
            lastToast: `${item.nama} ditambahkan`,
          });
        } else {
          set({
            items: [...current, { ...item, qty: 1 }],
            lastToast: `${item.nama} ditambahkan`,
          });
        }
      },

      updateQty: (productId, qty, maxQty = 5) => {
        if (qty <= 0) {
          set({ items: get().items.filter((i) => i.productId !== productId) });
          return;
        }
        const clamped = Math.min(maxQty, qty);
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, qty: clamped } : i
          ),
        });
      },

      updateNote: (productId, catatan) => {
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, catatan } : i
          ),
        });
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.productId !== productId) });
      },

      clearCart: () => set({ items: [] }),

      setSavedProfile: (profile, remember) => {
        set({ savedProfile: remember ? profile : null, rememberProfile: remember });
      },

      clearToast: () => set({ lastToast: null }),
    }),
    {
      name: "bradis-cart-v1",
      partialize: (state) => ({
        items: state.items,
        savedProfile: state.savedProfile,
        rememberProfile: state.rememberProfile,
      }),
    }
  )
);
