import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserPlus, BookOpen, Calendar,
  CreditCard, Settings, Bell, HelpCircle, ChevronLeft,
  Search, LogOut, GraduationCap, Menu, X, CheckCircle,
  Clock, CreditCard as CreditCardIcon, ChevronDown, Sparkles
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { Avatar } from '@/components/ui/avatar';

const adminNavItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/crm', icon: UserPlus, label: 'CRM Inquiries' },
  { to: '/admin/students', icon: Users, label: 'Students' },
  { to: '/admin/batches', icon: BookOpen, label: 'Batches' },
  { to: '/admin/faculty', icon: GraduationCap, label: 'Faculty' },
  { to: '/admin/attendance', icon: Calendar, label: 'Attendance' },
  { to: '/admin/fees', icon: CreditCard, label: 'Fees' },
];

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const searchInputRef = useRef(null);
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
    <div className="flex h-screen bg-surface overflow-hidden">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:relative z-50 h-full
        ${collapsed ? 'w-[72px]' : 'w-[260px]'}
        transition-all duration-350 ease-apple
        bg-forest-900 flex flex-col
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className={`h-16 flex items-center ${collapsed ? 'justify-center px-2' : 'px-5'} border-b border-white/5`}>
          {!collapsed ? (
            <div className="flex items-center gap-3 w-full">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center shadow-glow-accent shrink-0">
                <GraduationCap className="w-5 h-5 text-forest-900" />
              </div>
              <div className="min-w-0">
                <h1 className="font-heading font-bold text-sm text-white leading-tight truncate">Toptel Skill Academy</h1>
                <p className="text-[10px] text-forest-200/60 uppercase tracking-wider">Admin Portal</p>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden ml-auto p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center shadow-glow-accent">
              <GraduationCap className="w-5 h-5 text-forest-900" />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto scrollbar-thin">
          {adminNavItems.map((item, index) => {
            const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`
                  group flex items-center gap-3 ${collapsed ? 'justify-center px-2' : 'px-3'} py-2.5 rounded-xl text-sm font-medium
                  transition-all duration-250 ease-apple
                  animate-fade-in-up stagger-${Math.min(index + 1, 8)}
                  ${isActive
                    ? 'bg-white/12 text-white shadow-sm'
                    : 'text-white/50 hover:bg-white/6 hover:text-white/90'
                  }
                `}
              >
                <item.icon className={`w-[18px] h-[18px] shrink-0 transition-colors duration-200 ${isActive ? 'text-accent' : 'text-white/40 group-hover:text-white/70'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent animate-pulse-soft" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-3 border-t border-white/5">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/40 hover:bg-white/6 hover:text-white/70 transition-all duration-250 ease-apple w-full"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform duration-300 ease-apple ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top Bar */}
        <header className="h-16 glass-card border-b border-border/30 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-muted/60 transition-colors duration-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearch} className="relative max-w-md w-full hidden sm:block">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, inquiries..."
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-border/40 bg-white/50 text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 focus:bg-white transition-all duration-250 ease-apple"
              />
            </form>
          </div>
          <div className="flex items-center gap-1 lg:gap-2">
            {/* Notifications */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 rounded-xl hover:bg-muted/60 transition-all duration-200 group"
              >
                <Bell className="w-[18px] h-[18px] text-muted-foreground/70 group-hover:text-foreground transition-colors" />
                {notifications.length > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full animate-pulse-soft" />
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-border/50 shadow-floating z-50 animate-scale-in overflow-hidden">
                  <div className="p-4 border-b border-border/30">
                    <p className="font-heading font-semibold text-sm">Notifications</p>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                          <Bell className="w-5 h-5 text-muted-foreground/50" />
                        </div>
                        <p className="text-sm text-muted-foreground">No new notifications</p>
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((n, i) => (
                        <div key={n._id || i} className="flex items-start gap-3 p-4 hover:bg-muted/30 transition-colors duration-200 border-b border-border/20 last:border-0">
                          <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
                            {n.type === 'payment' ? <CreditCardIcon className="w-4 h-4 text-primary" /> :
                             n.type === 'attendance' ? <CheckCircle className="w-4 h-4 text-accent" /> :
                             <Clock className="w-4 h-4 text-orange-500" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{n.title || 'Notification'}</p>
                            <p className="text-xs text-muted-foreground/70 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-muted-foreground/50 mt-1">{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <div className="p-3 border-t border-border/20 text-center">
                      <button className="text-xs text-primary font-medium hover:underline">View All</button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Help */}
            <button className="p-2.5 rounded-xl hover:bg-muted/60 transition-colors duration-200 group hidden sm:flex">
              <HelpCircle className="w-[18px] h-[18px] text-muted-foreground/70 group-hover:text-foreground transition-colors" />
            </button>

            {/* Profile */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-3 pl-3 lg:pl-4 border-l border-border/30 hover:bg-muted/40 rounded-xl py-1.5 pr-2 transition-all duration-200"
              >
                <div className="text-right hidden md:block">
                  <p className="text-sm font-semibold text-foreground leading-tight">{user?.name || 'Admin'}</p>
                  <p className="text-[11px] text-muted-foreground/70">Administrator</p>
                </div>
                <Avatar alt={user?.name || 'Admin'} size="sm" />
                <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground/60 transition-transform duration-250 ease-apple ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-border/50 shadow-floating z-50 animate-scale-in overflow-hidden">
                  <div className="p-4 border-b border-border/30">
                    <p className="text-sm font-semibold">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-muted-foreground/70">{user?.email || 'admin@toptel.com'}</p>
                  </div>
                  <div className="py-1.5">
                    <button
                      onClick={() => { navigate('/admin/settings'); setShowProfileMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors duration-200"
                    >
                      <Settings className="w-4 h-4" />
                      Settings
                    </button>
                    <button
                      onClick={() => { handleLogout(); setShowProfileMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-200"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-surface">
          <div className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
