import { useState, useEffect, useRef, memo, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserPlus, BookOpen, Calendar,
  CreditCard, Settings, Bell, HelpCircle, ChevronLeft,
  Search, LogOut, GraduationCap, Menu, X, CheckCircle,
  Clock, CreditCard as CreditCardIcon, ArrowUpRight, Receipt
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import useUIStore from '@/store/uiStore';
import { Avatar } from '@/components/ui/avatar';

const adminNavItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/crm', icon: UserPlus, label: 'CRM' },
  { to: '/admin/students', icon: Users, label: 'Students' },
  { to: '/admin/batches', icon: BookOpen, label: 'Batches' },
  { to: '/admin/faculty', icon: GraduationCap, label: 'Faculty' },
  { to: '/admin/attendance', icon: Calendar, label: 'Attendance' },
  { to: '/admin/fees', icon: CreditCard, label: 'Fees' },
  { to: '/admin/expenses', icon: Receipt, label: 'Expenses' },
  { to: '/admin/revenue', icon: ArrowUpRight, label: 'Revenue' },
];

/* ── Sidebar – isolated, memoized, no location dependency ── */
const Sidebar = memo(function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 260 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`
        fixed lg:relative z-50 h-full bg-white flex flex-col rounded-2xl border border-border/10 shadow-sidebar
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        overflow-hidden
      `}
    >
      {/* Logo */}
      <div className={`h-[60px] flex items-center ${collapsed ? 'justify-center px-3' : 'px-4'} border-b border-border/10 shrink-0`}>
        {!collapsed ? (
          <div className="flex items-center gap-3 w-full">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-heading font-bold text-sm text-foreground leading-tight">Toptel</p>
              <p className="text-[10px] text-muted-foreground/45 uppercase tracking-wider">Skill Academy</p>
            </div>
            <button
              onClick={onMobileClose}
              className="lg:hidden ml-auto p-1 rounded-lg hover:bg-muted/60 text-muted-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
        )}
      </div>

      {/* Navigation – uses NavLink isActive callback, no location dependency */}
      <nav className="flex-1 py-5 px-2.5 overflow-y-auto scrollbar-none">
        <div className="space-y-0.5">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onMobileClose}
                className={({ isActive }) => `
                  group flex items-center gap-3 ${collapsed ? 'justify-center px-2.5' : 'px-3'} py-2.5 rounded-xl text-sm
                  transition-all duration-200 ease-apple
                  ${isActive
                    ? 'bg-primary text-white font-semibold shadow-sm'
                    : 'text-muted-foreground/60 hover:bg-muted/40 hover:text-foreground font-medium'
                  }
                `}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`${collapsed ? 'w-[22px] h-[22px]' : 'w-[18px] h-[18px]'} shrink-0 transition-all duration-200 ${isActive ? 'text-white' : 'text-muted-foreground/40 group-hover:text-foreground/60'}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Bottom – Collapse only */}
      <div className="border-t border-border/10 py-2.5 px-2.5 shrink-0">
        <button
          onClick={onToggle}
          className="hidden lg:flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground/40 hover:bg-muted/40 hover:text-foreground transition-all duration-200 ease-apple"
        >
          <ChevronLeft className={`w-[18px] h-[18px] shrink-0 transition-transform duration-300 ease-apple ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  );
});

export default function AdminLayout() {
  const collapsed = useUIStore(s => s.adminSidebarCollapsed);
  const toggleCollapsed = useUIStore(s => s.toggleAdminSidebar);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications').then(r => r.data),
    refetchInterval: 30000,
  });

  const notifications = notifData || [];

  useEffect(() => {
    function handleClickOutside(e) {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMobileClose = useCallback(() => setMobileOpen(false), []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/admin/students?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <div className="flex h-screen bg-[#f0f2f5] overflow-hidden p-3 gap-3">
      {/* Mobile Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar – memoized, won't re-render on route change */}
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onMobileClose={handleMobileClose}
      />

      {/* ── MAIN CONTENT ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-white rounded-2xl border border-border/10 shadow-sidebar">
        {/* Top Bar */}
        <header className="h-[60px] flex items-center justify-between px-5 border-b border-border/10 sticky top-0 z-30 shrink-0 bg-white rounded-t-2xl">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-muted/60 transition-colors"
            >
              <Menu className="w-[18px] h-[18px] text-foreground" />
            </button>
            <form onSubmit={handleSearch} className="relative max-w-xs w-full hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/35" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, batches..."
                className="w-full h-9 pl-10 pr-3 rounded-xl bg-[#f0f2f5] border-0 text-sm placeholder:text-muted-foreground/35 focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all duration-200"
              />
            </form>
          </div>
          <div className="flex items-center gap-1">
            <button className="p-2 rounded-xl hover:bg-[#f0f2f5] transition-colors hidden sm:flex">
              <HelpCircle className="w-[18px] h-[18px] text-muted-foreground/45 hover:text-foreground transition-colors" />
            </button>
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl hover:bg-[#f0f2f5] transition-all duration-200"
              >
                <Bell className="w-[18px] h-[18px] text-muted-foreground/45 hover:text-foreground transition-colors" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-primary rounded-full ring-2 ring-white" />
                )}
              </button>
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-border/30 shadow-floating z-50 overflow-hidden"
                  >
                    <div className="p-4 border-b border-border/10">
                      <p className="font-semibold text-sm">Notifications</p>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center">
                          <div className="w-10 h-10 rounded-full bg-muted/40 flex items-center justify-center mx-auto mb-2">
                            <Bell className="w-4 h-4 text-muted-foreground/35" />
                          </div>
                          <p className="text-sm text-muted-foreground/50">No new notifications</p>
                        </div>
                      ) : (
                        notifications.slice(0, 5).map((n, i) => (
                          <div key={n._id || i} className="flex items-start gap-3 p-4 hover:bg-muted/20 transition-colors border-b border-border/10 last:border-0">
                            <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
                              {n.type === 'payment' ? <CreditCardIcon className="w-4 h-4 text-primary" /> :
                                n.type === 'attendance' ? <CheckCircle className="w-4 h-4 text-green-600" /> :
                                  <Clock className="w-4 h-4 text-orange-500" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{n.title || 'Notification'}</p>
                              <p className="text-xs text-muted-foreground/60 mt-0.5">{n.message}</p>
                              <p className="text-[10px] text-muted-foreground/40 mt-0.5">{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2.5 pl-3 ml-1.5 border-l border-border/15 hover:bg-[#f0f2f5] rounded-xl py-1.5 pr-2 transition-all duration-200"
              >
                <p className="text-sm font-medium text-foreground leading-tight hidden md:block">{user?.name || 'Admin'}</p>
                <Avatar alt={user?.name || 'Admin'} size="xs" />
              </button>
              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-border/30 shadow-floating z-50 overflow-hidden"
                  >
                    <div className="p-4 border-b border-border/10">
                      <p className="text-sm font-semibold">{user?.name || 'Admin'}</p>
                      <p className="text-xs text-muted-foreground/60 mt-0.5">{user?.email || ''}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { navigate('/admin/settings'); setShowProfileMenu(false); }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-muted-foreground hover:bg-muted/40 transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                        Settings
                      </button>
                      <button
                        onClick={() => { handleLogout(); setShowProfileMenu(false); }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content – only this re-renders on route change */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#f0f2f5]">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
