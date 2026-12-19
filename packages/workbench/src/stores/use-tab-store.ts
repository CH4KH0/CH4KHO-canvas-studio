import { nanoid } from "nanoid";
import { create } from "zustand";

export type AppTab = { id: string; path: string; revision: number };

type TabState = {
    tabs: AppTab[];
    activeId: string;
    openTab: (path?: string) => string;
    closeTab: (id: string) => void;
    setActive: (id: string) => void;
    updatePath: (id: string, path: string) => void;
    refreshTab: (id?: string) => void;
};

const initialTab: AppTab = { id: nanoid(), path: `${window.location.pathname}${window.location.search}${window.location.hash}`, revision: 0 };

export const useTabStore = create<TabState>((set) => ({
    tabs: [initialTab],
    activeId: initialTab.id,
    openTab: (path = "/") => {
        const id = nanoid();
        set((state) => ({ tabs: [...state.tabs, { id, path, revision: 0 }], activeId: id }));
        return id;
    },
    closeTab: (id) => set((state) => {
        if (state.tabs.length <= 1) return state;
        const index = state.tabs.findIndex((tab) => tab.id === id);
        const tabs = state.tabs.filter((tab) => tab.id !== id);
        const activeId = id === state.activeId ? tabs[Math.min(Math.max(index, 0), tabs.length - 1)].id : state.activeId;
        return { tabs, activeId };
    }),
    setActive: (activeId) => set({ activeId }),
    updatePath: (id, path) => set((state) => state.tabs.some((tab) => tab.id === id && tab.path !== path)
        ? { tabs: state.tabs.map((tab) => tab.id === id ? { ...tab, path } : tab) }
        : state),
    refreshTab: (id) => set((state) => {
        const target = id ?? state.activeId;
        return { tabs: state.tabs.map((tab) => tab.id === target ? { ...tab, revision: tab.revision + 1 } : tab) };
    }),
}));
