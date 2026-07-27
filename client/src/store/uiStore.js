import { create } from 'zustand';

const useUIStore = create((set, get) => ({
  /* lazy init from localStorage for backward compat — one read, not a useEffect */
  adminSidebarCollapsed: (() => {
    try { return JSON.parse(localStorage.getItem('adminSidebarCollapsed')) ?? false; }
    catch { return false; }
  })(),

  studentSidebarCollapsed: (() => {
    try { return JSON.parse(localStorage.getItem('studentSidebarCollapsed')) ?? false; }
    catch { return false; }
  })(),

  toggleAdminSidebar: () => {
    const next = !get().adminSidebarCollapsed;
    try { localStorage.setItem('adminSidebarCollapsed', JSON.stringify(next)); } catch {}
    set({ adminSidebarCollapsed: next });
  },

  toggleStudentSidebar: () => {
    const next = !get().studentSidebarCollapsed;
    try { localStorage.setItem('studentSidebarCollapsed', JSON.stringify(next)); } catch {}
    set({ studentSidebarCollapsed: next });
  },
}));

export default useUIStore;
