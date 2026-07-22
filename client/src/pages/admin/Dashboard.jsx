import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users, Calendar, IndianRupee, UserPlus, TrendingUp,
  Plus, CheckCircle, CreditCard, BarChart3, ChevronRight,
  Activity, Target, Zap, ArrowUpRight, ArrowDownRight,
  Clock, Download
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarStack } from '@/components/ui/avatar';
import { SemiCircleProgress } from '@/components/ui/progress';
import { SkeletonDashboard } from '@/components/ui/skeleton';
import Sparkline from '@/components/ui/sparkline';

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

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 }
  }
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }
};

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
  });

  const { data: upcomingDemos } = useQuery({
    queryKey: ['upcoming-demos'],
    queryFn: () => api.get('/dashboard/upcoming-demos').then(r => r.data),
  });

  const { data: enrollmentTrends, isLoading: enrollmentLoading } = useQuery({
    queryKey: ['enrollment-trends'],
    queryFn: () => api.get('/dashboard/enrollment-trends').then(r => r.data || []),
  });

  if (isLoading) {
    return <SkeletonDashboard />;
  }

  const statsData = [
    { label: 'Total Inquiries', value: stats?.leads?.total || 0, subtext: `${stats?.leads?.conversionRate || 0}% conversion`, change: '+12%', positive: true, icon: Users },
    { label: "Today's Demos", value: stats?.todayActivities?.demosScheduled || 0, subtext: 'Scheduled demos', change: '+3', positive: true, icon: Calendar },
    { label: 'Active Students', value: stats?.admissions?.activeStudents || 0, subtext: `${stats?.admissions?.thisMonth || 0} this month`, change: '+8%', positive: true, icon: UserPlus },
    { label: 'Monthly Revenue', value: formatCurrency(stats?.revenue?.thisMonth || 0), subtext: 'Fees collected', change: '+15%', positive: true, icon: IndianRupee },
  ];

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">{getGreeting()}, Admin</h1>
          <p className="text-sm text-muted-foreground/60 mt-1">Here's your academy's performance overview.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground/60">
          <Calendar className="w-4 h-4" />
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsData.map((stat, index) => (
          <motion.div
            key={stat.label}
            variants={item}
            whileHover={{ y: -4, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
          >
            <Card className={`overflow-hidden group transition-all duration-300 ${index === 0
                ? 'hover:shadow-lg hover:shadow-hero/15'
                : 'hover:shadow-lg hover:shadow-primary/10 hover:border-primary/20'
              }`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 ${index === 0
                      ? 'bg-primary/8 group-hover:bg-hero group-hover:scale-110'
                      : 'bg-primary/8 group-hover:bg-primary/15 group-hover:scale-110'
                    }`}>
                    <stat.icon className={`w-4 h-4 transition-colors duration-300 ${index === 0
                        ? 'text-primary group-hover:text-white'
                        : 'text-primary group-hover:text-primary'
                      }`} />
                  </div>
                  {index === 0 ? (
                    <div className="w-8 h-8 rounded-full bg-primary/8 group-hover:bg-hero flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                      <ArrowUpRight className="w-4 h-4 text-primary group-hover:text-white transition-colors duration-300" />
                    </div>
                  ) : (
                    <Badge variant="trend" className="text-[10px] transition-transform duration-300 group-hover:scale-105">
                      <ArrowUpRight className="w-3 h-3 mr-0.5" />
                      {stat.change}
                    </Badge>
                  )}
                </div>
                <p className={`text-[11px] font-medium mb-1 transition-colors duration-300 ${index === 0
                    ? 'text-muted-foreground/60 group-hover:text-hero/80'
                    : 'text-muted-foreground/60 group-hover:text-foreground/80'
                  }`}>{stat.label}</p>
                <p className={`text-3xl font-display font-bold transition-colors duration-300 ${index === 0
                    ? 'text-foreground group-hover:text-hero'
                    : 'text-foreground group-hover:text-primary'
                  }`}>{stat.value}</p>
                <p className={`text-[11px] mt-2 flex items-center gap-1 transition-colors duration-300 ${index === 0
                    ? 'text-muted-foreground/50 group-hover:text-hero/60'
                    : 'text-muted-foreground/50 group-hover:text-foreground/60'
                  }`}>
                  <span className="inline-block w-1 h-1 rounded-full bg-current" />
                  {stat.subtext}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div variants={item}>
        <Card className="overflow-hidden">
          <CardContent className="p-5">
            <h3 className="font-heading font-semibold text-sm mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { to: '/admin/crm', icon: Plus, label: 'Add Inquiry', color: 'text-primary', bg: 'bg-primary/8 hover:bg-primary/12' },
                { to: '/admin/attendance', icon: CheckCircle, label: 'Mark Attendance', color: 'text-accent', bg: 'bg-accent/10 hover:bg-accent/18' },
                { to: '/admin/fees', icon: CreditCard, label: 'Record Payment', color: 'text-orange-600', bg: 'bg-orange-50 hover:bg-orange-100' },
                { to: '/admin/students', icon: UserPlus, label: 'Create Admission', color: 'text-forest-700', bg: 'bg-forest-50 hover:bg-forest-100' },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`flex items-center gap-3 p-3.5 rounded-xl ${action.bg} transition-all duration-200 ease-apple group hover:shadow-soft`}
                >
                  <action.icon className={`w-5 h-5 ${action.color} group-hover:scale-110 transition-transform duration-200`} />
                  <span className="text-sm font-medium text-foreground">{action.label}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart Area */}
        <motion.div variants={item} className="lg:col-span-2">
          <Card className="overflow-hidden h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                              <h3 className="font-heading font-semibold text-sm flex items-center gap-2">
                                <Activity className="w-4 h-4 text-primary" />
                                Enrollment Trends
                              </h3>
                              <Badge variant="secondary" className="text-xs">Last 6 Months</Badge>
                            </div>
                            {/* Sparkline visualization from API data */}
                            <div className="h-48 flex items-end gap-2 px-2">
                              {enrollmentLoading ? (
                                <div className="flex-1 flex items-center justify-center text-muted-foreground/50 text-sm">
                                  Loading enrollment data...
                                </div>
                              ) : enrollmentTrends?.length > 0 ? (
                                <Sparkline
                                  data={enrollmentTrends}
                                  color="#235347"
                                  height="100%"
                                  width="100%"
                                />
                              ) : (
                                <div className="flex-1 flex items-center justify-center text-muted-foreground/50 text-sm">
                                  No enrollment data available
                                </div>
                              )}
                            </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Upcoming Demos */}
        <motion.div variants={item}>
          <Card className="overflow-hidden h-full">
            <CardContent className="p-5">
              <h3 className="font-heading font-semibold text-sm mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Upcoming Demos
              </h3>
              <div className="space-y-2.5">
                {upcomingDemos?.slice(0, 4).map((lead, i) => {
                  const demoDate = lead.demo?.scheduledDate ? new Date(lead.demo.scheduledDate) : new Date();
                  return (
                    <Link
                      to={`/admin/crm/${lead._id}`}
                      key={lead._id || i}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/30 transition-all duration-200 ease-apple group"
                    >
                      <div className="w-11 h-11 rounded-xl bg-primary/8 flex flex-col items-center justify-center group-hover:bg-primary/12 transition-colors border border-primary/5">
                        <span className="text-[8px] text-primary/50 font-medium uppercase leading-none">{monthNames[demoDate.getMonth()]}</span>
                        <span className="text-sm font-bold text-primary leading-none mt-0.5">{demoDate.getDate()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{lead.name}</p>
                        <p className="text-[11px] text-muted-foreground/55 truncate">{lead.courseInterested?.name || 'N/A'} {lead.demo?.scheduledTime ? `• ${lead.demo.scheduledTime}` : ''}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200" />
                    </Link>
                  );
                })}
                {!upcomingDemos?.length && (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 rounded-full bg-muted/40 flex items-center justify-center mx-auto mb-3">
                      <Calendar className="w-5 h-5 text-muted-foreground/35" />
                    </div>
                    <p className="text-sm text-muted-foreground/55">No upcoming demos</p>
                  </div>
                )}
              </div>
              {upcomingDemos?.length > 0 && (
                <Link to="/admin/crm" className="block mt-3 text-center text-xs text-primary font-medium hover:text-primary-hover transition-colors duration-200">
                  View All →
                </Link>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
