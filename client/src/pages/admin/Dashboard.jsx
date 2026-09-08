import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users, Calendar, IndianRupee, UserPlus, TrendingUp,
  Plus, CheckCircle, CreditCard, BarChart3, ChevronRight,
  Activity, Target, Zap, ArrowUpRight, ArrowDownRight,
  Clock, Download, Receipt, Wallet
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

  const { data: extendedFeeStudents } = useQuery({
    queryKey: ['extended-fee-students'],
    queryFn: () => api.get('/dashboard/extended-fee-students').then(r => r.data || []),
  });

  const { data: thisWeekInstallmentsData } = useQuery({
    queryKey: ['this-week-installments'],
    queryFn: () => api.get('/dashboard/this-week-installments').then(r => r.data || {}),
  });
  const thisWeekInstallments = thisWeekInstallmentsData?.installments || [];

  if (isLoading) {
    return <SkeletonDashboard />;
  }

  const statsData = [
    { label: 'Active Students', value: stats?.admissions?.activeStudents || 0, subtext: `${stats?.admissions?.thisMonth || 0} this month`, change: '+8%', positive: true, icon: UserPlus },
    { label: 'Fee Collections', value: formatCurrency(stats?.revenue?.thisMonth || 0), subtext: 'Total fees collected', change: '+15%', positive: true, icon: IndianRupee },
    { label: 'Total Expenses', value: formatCurrency(stats?.expenses?.thisMonth || 0), subtext: 'Fixed & Operating', change: '-5%', positive: false, icon: Receipt },
    { label: 'Net Income', value: formatCurrency(stats?.netIncome?.thisMonth || 0), subtext: 'Income minus expenses', change: '+12%', positive: true, icon: Wallet },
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
            <Card className={`overflow-hidden group transition-all duration-300 ${index === 3
              ? 'hover:shadow-lg hover:shadow-hero/15'
              : 'hover:shadow-lg hover:shadow-primary/10 hover:border-primary/20'
              }`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    index === 2
                      ? 'bg-red-50 text-red-600 group-hover:bg-red-100'
                      : index === 3
                        ? 'bg-green-50 text-green-700 group-hover:bg-green-100'
                        : 'bg-primary/8 group-hover:bg-primary/15 group-hover:scale-110 text-primary'
                    }`}>
                    <stat.icon className="w-4 h-4 transition-colors duration-300" />
                  </div>
                  <Badge variant="trend" className={`text-[10px] transition-transform duration-300 group-hover:scale-105 ${
                    index === 2 ? 'bg-red-50 text-red-700 border-red-200' : ''
                  }`}>
                    <ArrowUpRight className="w-3 h-3 mr-0.5" />
                    {stat.change}
                  </Badge>
                </div>
                <p className="text-[11px] font-medium mb-1 text-muted-foreground/60 group-hover:text-foreground/80">{stat.label}</p>
                <p className={`text-3xl font-display font-bold transition-colors duration-300 ${
                  index === 2 ? 'text-red-600' : index === 3 ? 'text-green-700' : 'text-foreground group-hover:text-primary'
                }`}>{stat.value}</p>
                <p className="text-[11px] mt-2 flex items-center gap-1 text-muted-foreground/50 group-hover:text-foreground/60">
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
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { to: '/admin/crm', icon: Plus, label: 'Add Inquiry', color: 'text-primary', bg: 'bg-primary/8 hover:bg-primary/12' },
                { to: '/admin/attendance', icon: CheckCircle, label: 'Mark Attendance', color: 'text-accent', bg: 'bg-accent/10 hover:bg-accent/18' },
                { to: '/admin/fees', icon: CreditCard, label: 'Record Payment', color: 'text-orange-600', bg: 'bg-orange-50 hover:bg-orange-100' },
                { to: '/admin/expenses', icon: Receipt, label: 'Record Expense', color: 'text-red-600', bg: 'bg-red-50 hover:bg-red-100' },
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
      <div className="space-y-5">
        {/* Chart Area */}
        <motion.div variants={item}>
          <Card className="overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-heading font-semibold text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  Enrollment Trends
                </h3>
                <Badge variant="secondary" className="text-xs">Last 6 Months</Badge>
              </div>
              {/* Sparkline chart for enrollment trends */}
              <div className="h-48">
                {enrollmentLoading ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground/50 text-sm">
                    Loading enrollment data...
                  </div>
                ) : enrollmentTrends?.length > 0 ? (
                  <Sparkline
                    data={enrollmentTrends}
                    color="#235347"
                    height={180}
                    dataKey="enrollments"
                    nameKey="month"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground/50 text-sm">
                    No enrollment data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Side-by-Side Widgets: Upcoming Demos, Extended Fee Students & This Week's Fees */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Upcoming Demos */}
          <motion.div variants={item}>
            <Card className="overflow-hidden h-full">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2">
                    <Target className="w-4 h-4 text-primary" />
                    Upcoming Demos
                  </h3>
                  <Badge variant="secondary" className="text-[11px]">
                    {upcomingDemos?.length || 0} Scheduled
                  </Badge>
                </div>
                <div className="space-y-2.5">
                  {upcomingDemos?.slice(0, 4).map((lead, i) => {
                    const demoDate = lead.demo?.scheduledDate ? new Date(lead.demo.scheduledDate) : new Date();
                    return (
                      <Link
                        to={`/admin/crm/${lead._id}`}
                        key={lead._id || i}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/30 transition-all duration-200 ease-apple group border border-transparent hover:border-border/50"
                      >
                        <div className="w-11 h-11 rounded-xl bg-primary/8 flex flex-col items-center justify-center group-hover:bg-primary/12 transition-colors border border-primary/5">
                          <span className="text-[8px] text-primary/60 font-bold uppercase leading-none">{monthNames[demoDate.getMonth()]}</span>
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

          {/* Extended Fee Students */}
          <motion.div variants={item}>
            <Card className="overflow-hidden h-full border-amber-200/50 dark:border-amber-900/30">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-foreground">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Extended Fee Students
                  </h3>
                  <Badge variant="outline" className="text-[11px] border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300">
                    {extendedFeeStudents?.length || 0} Extended
                  </Badge>
                </div>
                <div className="space-y-2.5">
                  {extendedFeeStudents?.slice(0, 4).map((item, i) => {
                    const dueDate = item.dueDate ? new Date(item.dueDate) : new Date();
                    return (
                      <Link
                        to={`/admin/fees?search=${encodeURIComponent(item.student?.name || '')}`}
                        key={item._id || i}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-all duration-200 ease-apple group border border-transparent hover:border-amber-200/60"
                      >
                        <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex flex-col items-center justify-center group-hover:bg-amber-100 dark:group-hover:bg-amber-900/50 transition-colors border border-amber-200/60">
                          <span className="text-[8px] text-amber-600 dark:text-amber-400 font-bold uppercase leading-none">{monthNames[dueDate.getMonth()]}</span>
                          <span className="text-sm font-bold text-amber-700 dark:text-amber-300 leading-none mt-0.5">{dueDate.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm truncate">{item.student?.name || 'Student'}</p>
                            <span className="text-xs font-semibold text-foreground">{formatCurrency(item.amount)}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground/60 truncate">
                            {item.student?.courseName || 'N/A'} • {item.extensionReason || 'Due date extended'}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all duration-200" />
                      </Link>
                    );
                  })}
                  {!extendedFeeStudents?.length && (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 rounded-full bg-amber-50/50 dark:bg-amber-950/30 flex items-center justify-center mx-auto mb-3">
                        <Clock className="w-5 h-5 text-amber-500/50" />
                      </div>
                      <p className="text-sm text-muted-foreground/55">No fee extensions active</p>
                    </div>
                  )}
                </div>
                {extendedFeeStudents?.length > 0 && (
                  <Link to="/admin/fees" className="block mt-3 text-center text-xs text-amber-600 dark:text-amber-400 font-medium hover:underline transition-colors duration-200">
                    Manage Fees →
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* This Week's Installments Due */}
          <motion.div variants={item}>
            <Card className="overflow-hidden h-full border-blue-200/50 dark:border-blue-900/30">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-foreground">
                    <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    This Week's Due Fees
                  </h3>
                  <Badge variant="outline" className="text-[11px] border-blue-300 text-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-300">
                    {thisWeekInstallments?.length || 0} Due
                  </Badge>
                </div>
                <div className="space-y-2.5">
                  {thisWeekInstallments?.slice(0, 4).map((inst, i) => {
                    const dueDate = inst.dueDate ? new Date(inst.dueDate) : new Date();
                    return (
                      <Link
                        to={`/admin/fees?search=${encodeURIComponent(inst.student?.name || '')}`}
                        key={inst._id || i}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-all duration-200 ease-apple group border border-transparent hover:border-blue-200/60"
                      >
                        <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex flex-col items-center justify-center group-hover:bg-blue-100 dark:group-hover:bg-blue-900/50 transition-colors border border-blue-200/60">
                          <span className="text-[8px] text-blue-600 dark:text-blue-400 font-bold uppercase leading-none">{monthNames[dueDate.getMonth()]}</span>
                          <span className="text-sm font-bold text-blue-700 dark:text-blue-300 leading-none mt-0.5">{dueDate.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm truncate">{inst.student?.name || 'Student'}</p>
                            <span className="text-xs font-semibold text-foreground">{formatCurrency(inst.amount)}</span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[11px] text-muted-foreground/60 truncate">
                              Inst. #{inst.installmentNumber} • {inst.student?.courseName || 'N/A'}
                            </span>
                            <Badge variant={inst.status === 'Paid' ? 'success' : inst.status === 'Overdue' ? 'destructive' : inst.isExtended ? 'warning' : 'outline'} className="text-[9px] px-1.5 py-0">
                              {inst.status === 'Paid' ? 'Paid' : inst.isExtended ? 'Extended' : inst.status}
                            </Badge>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all duration-200" />
                      </Link>
                    );
                  })}
                  {!thisWeekInstallments?.length && (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 rounded-full bg-blue-50/50 dark:bg-blue-950/30 flex items-center justify-center mx-auto mb-3">
                        <CreditCard className="w-5 h-5 text-blue-500/50" />
                      </div>
                      <p className="text-sm text-muted-foreground/55">No installments due this week</p>
                    </div>
                  )}
                </div>
                {thisWeekInstallments?.length > 0 && (
                  <Link to="/admin/fees" className="block mt-3 text-center text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline transition-colors duration-200">
                    View Fee Schedule →
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
