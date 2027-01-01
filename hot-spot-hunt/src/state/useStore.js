import { create } from 'zustand'

export const reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const useStore = create((set) => ({
  ready: false,
  autoSpin: !reducedMotion,
  selected: null, // { type: 'hotSpot' | 'traveller', id }
  setReady: () => set({ ready: true }),
  toggleSpin: () => set((s) => ({ autoSpin: !s.autoSpin })),
  select: (type, id) => set({ selected: { type, id }, autoSpin: false }),
  clearSelection: () => set({ selected: null }),
}))
