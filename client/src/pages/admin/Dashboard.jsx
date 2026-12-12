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
            <Card className="overflow-hidden group transition-all duration-300 hover:shadow-lg hover:border-amber-400/50 border-t-2 border-t-amber-500 bg-white">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    index === 0 ? 'bg-amber-50 text-amber-600 border border-amber-200/70 group-hover:bg-amber-100' :
                    index === 1 ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/70 group-hover:bg-emerald-100' :
                    index === 2 ? 'bg-rose-50 text-rose-600 border border-rose-200/70 group-hover:bg-rose-100' :
                    'bg-indigo-50 text-indigo-600 border border-indigo-200/70 group-hover:bg-indigo-100'
                  }`}>
                    <stat.icon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <Badge variant="outline" className={`text-[10px] font-semibold transition-transform duration-300 group-hover:scale-105 ${
                    index === 0 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                    index === 1 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    index === 2 ? 'bg-rose-50 text-rose-700 border-rose-200' :
                    'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}>
                    <ArrowUpRight className="w-3 h-3 mr-0.5" />
                    {stat.change}
                  </Badge>
                </div>
                <p className="text-[11px] font-medium mb-1 text-slate-500 group-hover:text-slate-700">{stat.label}</p>
                <p className="text-3xl font-display font-bold text-slate-900 group-hover:text-amber-600 transition-colors duration-300">{stat.value}</p>
                <p className="text-[11px] mt-2 flex items-center gap-1.5 text-slate-400">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500" />
                  {stat.subtext}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div variants={item}>
        <Card className="overflow-hidden bg-white">
          <CardContent className="p-5">
            <h3 className="font-heading font-semibold text-sm mb-4 flex items-center gap-2 text-slate-900">
              <Zap className="w-4 h-4 text-amber-500" />
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { to: '/admin/crm', icon: Plus, label: 'Add Inquiry', color: 'text-amber-600', bg: 'bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/50' },
                { to: '/admin/attendance', icon: CheckCircle, label: 'Mark Attendance', color: 'text-emerald-600', bg: 'bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/50' },
                { to: '/admin/fees', icon: CreditCard, label: 'Record Payment', color: 'text-indigo-600', bg: 'bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-200/50' },
                { to: '/admin/expenses', icon: Receipt, label: 'Record Expense', color: 'text-rose-600', bg: 'bg-rose-50/70 hover:bg-rose-100/70 border border-rose-200/50' },
                { to: '/admin/students', icon: UserPlus, label: 'Create Admission', color: 'text-amber-700', bg: 'bg-slate-50 hover:bg-amber-50 border border-slate-200/60' },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`flex items-center gap-3 p-3.5 rounded-xl ${action.bg} transition-all duration-200 ease-apple group hover:shadow-sm`}
                >
                  <action.icon className={`w-5 h-5 ${action.color} group-hover:scale-110 transition-transform duration-200`} />
                  <span className="text-sm font-medium text-slate-800">{action.label}</span>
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
          <Card className="overflow-hidden bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-slate-900">
                  <Activity className="w-4 h-4 text-amber-500" />
                  Enrollment Trends
                </h3>
                <Badge variant="secondary" className="text-xs bg-slate-100 text-slate-700 border border-slate-200">Last 6 Months</Badge>
              </div>
              {/* Sparkline chart for enrollment trends */}
              <div className="h-48">
                {enrollmentLoading ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                    Loading enrollment data...
                  </div>
                ) : enrollmentTrends?.length > 0 ? (
                  <Sparkline
                    data={enrollmentTrends}
                    color="#f59e0b"
                    height={180}
                    dataKey="enrollments"
                    nameKey="month"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm">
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
            <Card className="overflow-hidden h-full bg-white border border-slate-200/80">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-slate-900">
                    <Target className="w-4 h-4 text-emerald-600" />
                    Upcoming Demos
                  </h3>
                  <Badge variant="outline" className="text-[11px] bg-emerald-50 text-emerald-700 border-emerald-200">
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
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/60 hover:bg-emerald-50/60 transition-all duration-200 ease-apple group border border-slate-200/50 hover:border-emerald-300"
                      >
                        <div className="w-11 h-11 rounded-xl bg-emerald-100/70 flex flex-col items-center justify-center group-hover:bg-emerald-200/80 transition-colors border border-emerald-300/40 shrink-0">
                          <span className="text-[8px] text-emerald-800 font-bold uppercase leading-none">{monthNames[demoDate.getMonth()]}</span>
                          <span className="text-sm font-bold text-emerald-900 leading-none mt-0.5">{demoDate.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-slate-900 truncate">{lead.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{lead.courseInterested?.name || 'N/A'} {lead.demo?.scheduledTime ? `• ${lead.demo.scheduledTime}` : ''}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all duration-200" />
                      </Link>
                    );
                  })}
                  {!upcomingDemos?.length && (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                        <Calendar className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-sm text-slate-500">No upcoming demos</p>
                    </div>
                  )}
                </div>
                {upcomingDemos?.length > 0 && (
                  <Link to="/admin/crm" className="block mt-3 text-center text-xs text-emerald-600 font-medium hover:underline transition-colors duration-200">
                    View All →
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Extended Fee Students */}
          <motion.div variants={item}>
            <Card className="overflow-hidden h-full bg-white border border-slate-200/80">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-slate-900">
                    <Clock className="w-4 h-4 text-amber-600" />
                    Extended Fee Students
                  </h3>
                  <Badge variant="outline" className="text-[11px] border-amber-300 text-amber-800 bg-amber-50">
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
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/60 hover:bg-amber-50/70 transition-all duration-200 ease-apple group border border-slate-200/50 hover:border-amber-300"
                      >
                        <div className="w-11 h-11 rounded-xl bg-amber-100/70 flex flex-col items-center justify-center group-hover:bg-amber-200/80 transition-colors border border-amber-300/40 shrink-0">
                          <span className="text-[8px] text-amber-800 font-bold uppercase leading-none">{monthNames[dueDate.getMonth()]}</span>
                          <span className="text-sm font-bold text-amber-900 leading-none mt-0.5">{dueDate.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm text-slate-900 truncate">{item.student?.name || 'Student'}</p>
                            <span className="text-xs font-semibold text-amber-700">{formatCurrency(item.amount)}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.student?.courseName || 'N/A'} • {item.extensionReason || 'Due date extended'}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all duration-200" />
                      </Link>
                    );
                  })}
                  {!extendedFeeStudents?.length && (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                        <Clock className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-sm text-slate-500">No fee extensions active</p>
                    </div>
                  )}
                </div>
                {extendedFeeStudents?.length > 0 && (
                  <Link to="/admin/fees" className="block mt-3 text-center text-xs text-amber-600 font-medium hover:underline transition-colors duration-200">
                    Manage Fees →
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* This Week's Installments Due */}
          <motion.div variants={item}>
            <Card className="overflow-hidden h-full bg-white border border-slate-200/80">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-semibold text-sm flex items-center gap-2 text-slate-900">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    This Week's Due Fees
                  </h3>
                  <Badge variant="outline" className="text-[11px] border-indigo-300 text-indigo-800 bg-indigo-50">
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
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/60 hover:bg-indigo-50/60 transition-all duration-200 ease-apple group border border-slate-200/50 hover:border-indigo-300"
                      >
                        <div className="w-11 h-11 rounded-xl bg-indigo-100/70 flex flex-col items-center justify-center group-hover:bg-indigo-200/80 transition-colors border border-indigo-300/40 shrink-0">
                          <span className="text-[8px] text-indigo-800 font-bold uppercase leading-none">{monthNames[dueDate.getMonth()]}</span>
                          <span className="text-sm font-bold text-indigo-900 leading-none mt-0.5">{dueDate.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-sm text-slate-900 truncate">{inst.student?.name || 'Student'}</p>
                            <span className="text-xs font-semibold text-indigo-700">{formatCurrency(inst.amount)}</span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[11px] text-slate-500 truncate">
                              Inst. #{inst.installmentNumber} • {inst.student?.courseName || 'N/A'}
                            </span>
                            <Badge variant={inst.status === 'Paid' ? 'success' : inst.status === 'Overdue' ? 'destructive' : inst.isExtended ? 'warning' : 'outline'} className="text-[9px] px-1.5 py-0">
                              {inst.status === 'Paid' ? 'Paid' : inst.isExtended ? 'Extended' : inst.status}
                            </Badge>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all duration-200" />
                      </Link>
                    );
                  })}
                  {!thisWeekInstallments?.length && (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                        <CreditCard className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-sm text-slate-500">No installments due this week</p>
                    </div>
                  )}
                </div>
                {thisWeekInstallments?.length > 0 && (
                  <Link to="/admin/fees" className="block mt-3 text-center text-xs text-indigo-600 font-medium hover:underline transition-colors duration-200">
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
