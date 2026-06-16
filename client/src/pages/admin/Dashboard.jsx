import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Users, Calendar, IndianRupee, UserPlus, TrendingUp,
  Plus, CheckCircle, CreditCard, BarChart3, ChevronRight,
  Activity, Target, Zap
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
  { key: 'leads', icon: Users, color: 'from-blue-500 to-blue-600', bgColor: 'bg-blue-50', iconColor: 'text-blue-600' },
  { key: 'demos', icon: Calendar, color: 'from-orange-400 to-orange-500', bgColor: 'bg-orange-50', iconColor: 'text-orange-500' },
  { key: 'students', icon: UserPlus, color: 'from-emerald-500 to-emerald-600', bgColor: 'bg-emerald-50', iconColor: 'text-emerald-600' },
  { key: 'revenue', icon: IndianRupee, color: 'from-violet-500 to-violet-600', bgColor: 'bg-violet-50', iconColor: 'text-violet-600' },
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
          <div className="w-12 h-12 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground animate-pulse">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statsData = [
    { label: 'Total Inquiries', value: `${stats?.leads?.total || 0} Leads`, change: `${stats?.leads?.conversionRate || 0}%`, changeType: 'positive' },
    { label: "Scheduled Demos", value: `${stats?.todayActivities?.demosScheduled || 0} Today's Demos`, change: `+${stats?.todayActivities?.demosScheduled || 0}`, changeType: 'neutral' },
    { label: 'Enrolled Students', value: `${stats?.admissions?.activeStudents || 0} Active Students`, change: `${stats?.admissions?.thisMonth || 0}`, changeType: 'positive' },
    { label: 'Total Fees Collected', value: `${formatCurrency(stats?.revenue?.thisMonth || 0)} Revenue`, change: '8.1%', changeType: 'positive' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className={`transition-all duration-700 opacity-100 translate-y-0`}>
        <h1 className="text-3xl font-bold text-foreground">{getGreeting()}, Admin</h1>
        <p className="text-muted-foreground mt-1">Here is your academy's performance index for today.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, index) => (
          <Card 
            key={card.key}
            className={`hover-lift cursor-pointer transition-all duration-500 opacity-100 translate-y-0`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl ${card.bgColor} flex items-center justify-center`}>
                  <card.icon className={`w-6 h-6 ${card.iconColor}`} />
                </div>
                <Badge variant="success" className="text-xs font-medium">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {statsData[index].change}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">{statsData[index].label}</p>
                <p className="text-xl font-bold text-foreground">{statsData[index].value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className={`transition-all duration-700 delay-500 opacity-100 translate-y-0`}>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-5 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { to: '/admin/crm', icon: Plus, label: 'New Inquiry', color: 'text-primary', hoverBg: 'hover:bg-primary/5' },
              { to: '/admin/attendance', icon: CheckCircle, label: 'Mark Attendance', color: 'text-emerald-600', hoverBg: 'hover:bg-emerald-50' },
              { to: '/admin/fees', icon: CreditCard, label: 'Collect Payment', color: 'text-orange-500', hoverBg: 'hover:bg-orange-50' },
              { to: '/admin/revenue', icon: BarChart3, label: 'Fee Report', color: 'text-violet-600', hoverBg: 'hover:bg-violet-50' },
            ].map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className={`flex items-center gap-3 p-4 rounded-xl border border-border ${action.hoverBg} transition-all duration-300 group hover:border-primary/20 hover:shadow-sm`}
              >
                <action.icon className={`w-5 h-5 ${action.color} group-hover:scale-110 transition-transform`} />
                <span className="text-sm font-medium">{action.label}</span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart Placeholder */}
        <Card className={`lg:col-span-2 transition-all duration-700 delay-700 opacity-100 translate-y-0`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Enrollment Trends
              </h3>
              <Badge variant="secondary" className="text-xs">Last 6 Months</Badge>
            </div>
            <div className="h-72 flex items-center justify-center bg-gradient-to-br from-surface to-primary/5 rounded-xl border border-border/50">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-primary/30 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Revenue chart will be rendered here</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Demos */}
        <Card className={`transition-all duration-700 delay-900 opacity-100 translate-y-0`}>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-5 flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Upcoming Demos
            </h3>
            <div className="space-y-4">
                {upcomingDemos?.slice(0, 3).map((lead, i) => {
                const demoDate = lead.demo?.scheduledDate ? new Date(lead.demo.scheduledDate) : new Date();
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                return (
                  <Link
                    to={`/admin/crm/${lead._id}`}
                    key={lead._id || i}
                    className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-surface to-transparent border border-border/50 hover:border-primary/20 transition-all duration-300 cursor-pointer group"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex flex-col items-center justify-center group-hover:scale-105 transition-transform">
                      <span className="text-[10px] text-primary/70 font-medium uppercase">{monthNames[demoDate.getMonth()]}</span>
                      <span className="text-lg font-bold text-primary">{demoDate.getDate()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{lead.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.courseInterested?.name || 'N/A'} {lead.demo?.scheduledTime ? `• ${lead.demo.scheduledTime}` : ''}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </Link>
                );
              })}
              {!upcomingDemos?.length && (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No upcoming demos</p>
                </div>
              )}
            </div>
            <Link to="/admin/crm" className="block mt-5 text-center text-sm text-primary font-semibold hover:text-primary/80 transition-colors">
              View All Schedule →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
