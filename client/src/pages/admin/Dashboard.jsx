import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users, Calendar, IndianRupee, UserPlus, TrendingUp,
  Plus, CheckCircle, CreditCard, BarChart3, ChevronRight,
  Activity, Target, Zap, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const statCards = [
  { key: 'leads', icon: Users, gradient: 'from-forest-500 to-forest-600', iconBg: 'bg-white/15' },
  { key: 'demos', icon: Calendar, gradient: 'from-accent to-accent/80', iconBg: 'bg-forest-900/10' },
  { key: 'students', icon: UserPlus, gradient: 'from-forest-400 to-forest-500', iconBg: 'bg-white/15' },
  { key: 'revenue', icon: IndianRupee, gradient: 'from-forest-700 to-forest-800', iconBg: 'bg-white/15' },
];

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
  });

  const { data: upcomingDemos } = useQuery({
    queryKey: ['upcoming-demos'],
    queryFn: () => api.get('/dashboard/upcoming-demos').then(r => r.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-[3px] border-primary/15 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground/60 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statsData = [
    { label: 'Total Inquiries', value: stats?.leads?.total || 0, subtext: `${stats?.leads?.conversionRate || 0}% conversion`, change: '+12%', positive: true },
    { label: "Today's Demos", value: stats?.todayActivities?.demosScheduled || 0, subtext: 'Scheduled demos', change: '+3', positive: true },
    { label: 'Active Students', value: stats?.admissions?.activeStudents || 0, subtext: `${stats?.admissions?.thisMonth || 0} this month`, change: '+8%', positive: true },
    { label: 'Monthly Revenue', value: formatCurrency(stats?.revenue?.thisMonth || 0), subtext: 'Fees collected', change: '+15%', positive: true },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="animate-fade-in-up">
        <h1 className="text-3xl font-display font-bold text-gradient-dark">{getGreeting()}, Admin</h1>
        <p className="text-muted-foreground/70 mt-1.5">Here's your academy's performance overview for today.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, index) => (
          <Card
            key={card.key}
            hover
            className={`animate-fade-in-up stagger-${Math.min(index + 1, 8)} overflow-hidden border-0`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-[0.03]`} />
            <CardContent className="p-5 relative">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-soft ${card.iconBg}`}>
                  <card.icon className="w-5 h-5 text-white" />
                </div>
                <Badge variant={statsData[index].positive ? 'success' : 'destructive'} className="text-[10px] font-semibold px-2 py-0.5">
                  {statsData[index].positive ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                  {statsData[index].change}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground/70 mb-1">{statsData[index].label}</p>
                <p className="text-2xl font-display font-bold text-foreground">{statsData[index].value}</p>
                <p className="text-xs text-muted-foreground/50 mt-1">{statsData[index].subtext}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className="animate-fade-in-up stagger-5 overflow-hidden">
        <CardContent className="p-6">
          <h3 className="font-heading font-semibold text-base mb-5 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { to: '/admin/crm', icon: Plus, label: 'New Inquiry', color: 'text-primary', bg: 'bg-primary/8 hover:bg-primary/12' },
              { to: '/admin/attendance', icon: CheckCircle, label: 'Mark Attendance', color: 'text-accent', bg: 'bg-accent/10 hover:bg-accent/18' },
              { to: '/admin/fees', icon: CreditCard, label: 'Collect Payment', color: 'text-orange-600', bg: 'bg-orange-50 hover:bg-orange-100' },
              { to: '/admin/revenue', icon: BarChart3, label: 'Fee Report', color: 'text-forest-700', bg: 'bg-forest-50 hover:bg-forest-100' },
            ].map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className={`flex items-center gap-3 p-4 rounded-xl ${action.bg} transition-all duration-300 ease-apple group hover:shadow-soft`}
              >
                <action.icon className={`w-5 h-5 ${action.color} group-hover:scale-110 transition-transform duration-200`} />
                <span className="text-sm font-medium text-foreground">{action.label}</span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart Placeholder */}
        <Card className="lg:col-span-2 animate-fade-in-up stagger-6 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-heading font-semibold text-base flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                  <Activity className="w-4 h-4 text-primary" />
                </div>
                Enrollment Trends
              </h3>
              <Badge variant="secondary" className="text-xs">Last 6 Months</Badge>
            </div>
            <div className="h-64 flex items-center justify-center rounded-2xl border border-border/30 bg-gradient-to-br from-muted/20 to-muted/40">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-primary/20 mx-auto mb-3" />
                <p className="text-muted-foreground/60 text-sm">Revenue chart will be rendered here</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Demos */}
        <Card className="animate-fade-in-up stagger-7 overflow-hidden">
          <CardContent className="p-6">
            <h3 className="font-heading font-semibold text-base mb-5 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                <Target className="w-4 h-4 text-primary" />
              </div>
              Upcoming Demos
            </h3>
            <div className="space-y-3">
              {upcomingDemos?.slice(0, 4).map((lead, i) => {
                const demoDate = lead.demo?.scheduledDate ? new Date(lead.demo.scheduledDate) : new Date();
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                return (
                  <Link
                    to={`/admin/crm/${lead._id}`}
                    key={lead._id || i}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 transition-all duration-250 ease-apple group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/8 to-primary/4 flex flex-col items-center justify-center group-hover:scale-105 transition-transform duration-200 border border-primary/5">
                      <span className="text-[9px] text-primary/60 font-medium uppercase leading-none">{monthNames[demoDate.getMonth()]}</span>
                      <span className="text-base font-bold text-primary leading-none">{demoDate.getDate()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{lead.name}</p>
                      <p className="text-xs text-muted-foreground/60 truncate">{lead.courseInterested?.name || 'N/A'} {lead.demo?.scheduledTime ? `• ${lead.demo.scheduledTime}` : ''}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200" />
                  </Link>
                );
              })}
              {!upcomingDemos?.length && (
                <div className="text-center py-8">
                  <div className="w-12 h-12 rounded-full bg-muted/40 flex items-center justify-center mx-auto mb-3">
                    <Calendar className="w-5 h-5 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm text-muted-foreground/60">No upcoming demos</p>
                </div>
              )}
            </div>
            {upcomingDemos?.length > 0 && (
              <Link to="/admin/crm" className="block mt-4 text-center text-sm text-primary font-medium hover:text-primary-hover transition-colors duration-200">
                View All →
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
