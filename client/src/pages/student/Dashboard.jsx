import { useQuery } from '@tanstack/react-query';
import { Calendar, IndianRupee, BookOpen, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress, SemiCircleProgress } from '@/components/ui/progress';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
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

export default function StudentDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => api.get('/students/my/dashboard').then(r => r.data),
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

  const batchName = stats?.batch?.name || null;

  const statCards = [
    { label: 'Student ID', value: stats?.student?.studentId || 'N/A', icon: BookOpen, color: 'text-primary', bg: 'bg-primary/8' },
    {
      label: 'Attendance',
      value: `${stats?.attendance?.percentage || 0}%`,
      subtext: `${stats?.attendance?.totalSessions || 0} sessions`,
      icon: Calendar,
      color: 'text-accent',
      bg: 'bg-accent/10',
      isProgress: true,
      progress: stats?.attendance?.percentage || 0,
    },
    { label: 'Pending Fees', value: formatCurrency(stats?.fees?.pendingFee || 0), icon: IndianRupee, color: 'text-orange-600', bg: 'bg-orange-50' },
    {
      label: batchName ? 'Batch' : 'Status',
      value: batchName || stats?.student?.status || 'N/A',
      icon: BookOpen,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
  ];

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
          <h1 className="text-2xl font-display font-bold text-foreground">
            Welcome back, <span className="text-primary">{stats?.student?.name?.split(' ')[0] || 'Student'}</span>
          </h1>
          <p className="text-sm text-muted-foreground/60 mt-1">Here's your learning dashboard overview.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground/60">
          <Calendar className="w-4 h-4" />
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
        </div>
      </motion.div>

      {/* Stats Cards — first row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <motion.div key={card.label} variants={item} className="flex">
            <Card className={`flex flex-col overflow-hidden w-full ${index === 0 ? 'bg-gradient-to-br from-hero to-hero-deeper border-0' : ''}`}>
              <CardContent className="flex flex-col flex-1 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${index === 0 ? 'bg-white/15' : card.bg}`}>
                    <card.icon className={`w-4 h-4 ${index === 0 ? 'text-white' : card.color}`} />
                  </div>
                  <p className={`text-[11px] font-medium ${index === 0 ? 'text-white/60' : 'text-muted-foreground/60'}`}>{card.label}</p>
                </div>
                {card.isProgress ? (
                  <div className="space-y-2 mt-auto">
                    <div className="flex items-baseline gap-2">
                      <p className={`text-2xl font-display font-bold ${index === 0 ? 'text-white' : 'text-foreground'}`}>{card.value}</p>
                      {card.subtext && (
                        <span className={`text-[11px] ${index === 0 ? 'text-white/50' : 'text-muted-foreground/50'}`}>{card.subtext}</span>
                      )}
                    </div>
                    <Progress value={card.progress} className="h-1.5" />
                  </div>
                ) : (
                  <div className="mt-auto">
                    <p className={`text-2xl font-display font-bold truncate ${index === 0 ? 'text-white' : 'text-foreground'}`}>{card.value}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Info — second row: equal-height cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Attendance Overview with Gauge */}
        <motion.div variants={item} className="flex">
          <Card className="flex flex-col overflow-hidden w-full">
            <CardContent className="flex flex-col flex-1 p-6">
              <h3 className="font-heading font-semibold text-sm mb-5 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Attendance Overview
              </h3>
              {stats?.attendance?.totalSessions > 0 ? (
                <div className="flex flex-col items-center justify-center flex-1">
                  <SemiCircleProgress value={stats.attendance.percentage || 0} size={130} strokeWidth={10} />
                  <div className="grid grid-cols-2 gap-4 mt-5 w-full">
                    <div className="text-center p-3 rounded-xl bg-muted/30">
                      <p className="text-xs text-muted-foreground/60 mb-1">Total Sessions</p>
                      <p className="text-lg font-display font-bold text-foreground">{stats.attendance.totalSessions}</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-muted/30">
                      <p className="text-xs text-muted-foreground/60 mb-1">Present</p>
                      <p className="text-lg font-display font-bold text-primary">{stats.attendance.presentCount}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1 text-muted-foreground/50">
                  <Calendar className="w-10 h-10 mb-3" />
                  <p className="text-sm font-medium">No attendance yet</p>
                  <p className="text-xs mt-1">Attendance will appear once marked.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Fee Summary */}
        <motion.div variants={item} className="flex">
          <Card className="flex flex-col overflow-hidden w-full">
            <CardContent className="flex flex-col flex-1 p-6">
              <h3 className="font-heading font-semibold text-sm mb-5 flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-primary" />
                Fee Summary
              </h3>
              <div className="flex flex-col justify-center flex-1 gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground/60">Total Fee</span>
                  <span className="text-sm font-semibold">{formatCurrency(stats?.fees?.totalFee || 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground/60">Paid</span>
                  <span className="text-sm font-semibold text-primary">{formatCurrency(stats?.fees?.amountPaid || 0)}</span>
                </div>
                <div className="h-px bg-border/40" />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground/60">Pending</span>
                  <span className="text-lg font-display font-bold text-orange-600">{formatCurrency(stats?.fees?.pendingFee || 0)}</span>
                </div>
                {stats?.nextInstallment && (
                  <div className="mt-auto p-3 bg-orange-50/80 rounded-xl border border-orange-100">
                    <div className="flex items-center gap-2 text-orange-700 text-sm">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span className="font-medium">Next due: {new Date(stats.nextInstallment.dueDate).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-orange-600/80 mt-1 ml-6">{formatCurrency(stats.nextInstallment.amount)}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Batch Information */}
        {stats?.batch && (
          <motion.div variants={item} className="flex">
            <Card className="flex flex-col overflow-hidden w-full">
              <CardContent className="flex flex-col flex-1 p-6">
                <h3 className="font-heading font-semibold text-sm mb-5 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  Batch Information
                </h3>
                <div className="flex flex-col justify-center flex-1 gap-0">
                  {[
                    { label: 'Batch Name', value: stats.batch.name || 'N/A' },
                    { label: 'Timing', value: `${stats.batch.timing?.startTime || '?'} - ${stats.batch.timing?.endTime || '?'}` },
                    { label: 'Days', value: stats.batch.days?.join(', ') || 'N/A' },
                  ].map((detail, i) => (
                    <div key={detail.label} className={`flex items-center justify-between py-3 ${i < 2 ? 'border-b border-border/30' : ''}`}>
                      <span className="text-sm text-muted-foreground/60">{detail.label}</span>
                      <span className="text-sm font-semibold text-foreground text-right">{detail.value}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-3">
                    <span className="text-sm text-muted-foreground/60">Mode</span>
                    <Badge variant="secondary" className="text-xs">{stats.batch.mode || 'N/A'}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
