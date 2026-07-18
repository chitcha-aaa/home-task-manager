import { create } from 'zustand'

interface HouseholdState {
  currentHouseholdId: string | null
  setCurrentHouseholdId: (id: string | null) => void
}

export const useHouseholdStore = create<HouseholdState>((set) => ({
  currentHouseholdId: null,
  setCurrentHouseholdId: (id) => set({ currentHouseholdId: id }),
}))
