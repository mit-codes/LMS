import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, UserPlus, BookOpen, Calendar, 
  CreditCard, Settings, Bell, HelpCircle, ChevronLeft,
  Search, LogOut, GraduationCap, Menu, X, CheckCircle, 
  Clock, CreditCard as CreditCardIcon, ChevronDown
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
          className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:relative z-50 h-full
        ${collapsed ? 'w-[72px]' : 'w-[260px]'} 
        transition-all duration-300 ease-in-out
        bg-white border-r border-border flex flex-col
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-border/50">
          {!collapsed ? (
            <div className="flex items-center gap-3 w-full">
              <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-glow shrink-0">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-sm text-primary leading-tight truncate">Toptel Skill Academy</h1>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Admin Portal</p>
              </div>
              <button 
                onClick={() => setMobileOpen(false)}
                className="lg:hidden ml-auto p-1 rounded hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-glow mx-auto">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {adminNavItems.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/10 text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                } ${collapsed ? 'justify-center' : ''}`
              }
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-3 border-t border-border/50">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-200 w-full"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && <span>Collapse Menu</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-border/50 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearch} className="relative max-w-md w-full hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, inquiries..."
                className="w-full h-9 pl-10 pr-4 rounded-xl border border-border/50 bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
              />
            </form>
          </div>
          <div className="flex items-center gap-2 lg:gap-4">
            <div className="relative" ref={notificationRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl hover:bg-muted transition-colors group"
              >
                <Bell className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full animate-pulse" />
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-border shadow-modal z-50 animate-scale-in">
                  <div className="p-4 border-b border-border">
                    <p className="font-semibold text-sm">Notifications</p>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-muted-foreground text-sm">
                        No new notifications
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((n, i) => (
                        <div key={n._id || i} className="flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors border-b border-border/50 last:border-0">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            {n.type === 'payment' ? <CreditCardIcon className="w-4 h-4 text-primary" /> :
                             n.type === 'attendance' ? <CheckCircle className="w-4 h-4 text-green-600" /> :
                             <Clock className="w-4 h-4 text-orange-500" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{n.title || 'Notification'}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <div className="p-3 border-t border-border text-center">
                      <button className="text-xs text-primary font-medium hover:underline">View All Notifications</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <button className="p-2 rounded-xl hover:bg-muted transition-colors group hidden sm:flex">
              <HelpCircle className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            </button>
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-3 pl-3 lg:pl-4 border-l border-border/50 hover:bg-muted/50 rounded-xl py-1.5 pr-2 transition-colors"
              >
                <div className="text-right hidden md:block">
                  <p className="text-sm font-semibold text-foreground">{user?.name || 'Admin'}</p>
                  <p className="text-xs text-muted-foreground">System Administrator</p>
                </div>
                <Avatar alt={user?.name || 'Admin'} className="h-9 w-9 ring-2 ring-primary/10" />
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-border shadow-modal z-50 animate-scale-in overflow-hidden">
                  <div className="p-4 border-b border-border/50">
                    <p className="text-sm font-semibold">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-muted-foreground">{user?.email || 'admin@toptel.com'}</p>
                  </div>
                  <div className="py-1">
                    <button
                      onClick={() => { navigate('/admin/settings'); setShowProfileMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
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
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-surface">
          <div className={`transition-all duration-700 opacity-100`}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
