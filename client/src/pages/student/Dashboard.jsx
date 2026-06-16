import { useQuery } from '@tanstack/react-query';
import { Calendar, IndianRupee, BookOpen, Clock, AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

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

  const statCards = [
    { label: 'Student ID', value: stats?.student?.studentId || 'N/A', icon: BookOpen, color: 'text-primary', bg: 'bg-primary/8' },
    { label: 'Attendance', value: `${stats?.attendance?.percentage || 0}%`, icon: Calendar, color: 'text-accent', bg: 'bg-accent/10', isProgress: true, progress: stats?.attendance?.percentage || 0 },
    { label: 'Pending Fees', value: formatCurrency(stats?.fees?.pendingFee || 0), icon: IndianRupee, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Batch Status', value: stats?.student?.status || 'N/A', icon: Clock, color: 'text-forest-600', bg: 'bg-forest-50', isBadge: true },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="animate-fade-in-up">
        <h1 className="text-3xl font-display font-bold text-gradient-dark">Welcome back, {stats?.student?.name?.split(' ')[0] || 'Student'}</h1>
        <p className="text-muted-foreground/70 mt-1.5">Here's your learning dashboard overview.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, index) => (
          <Card
            key={card.label}
            hover
            className={`animate-fade-in-up stagger-${Math.min(index + 1, 8)} overflow-hidden`}
          >
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <p className="text-xs text-muted-foreground/70 font-medium">{card.label}</p>
              </div>
              {card.isProgress ? (
                <div className="space-y-2">
                  <p className="text-2xl font-display font-bold text-foreground">{card.value}</p>
                  <Progress value={card.progress} className="h-1.5" />
                </div>
              ) : card.isBadge ? (
                <Badge variant={stats?.student?.status === 'Active' ? 'success' : 'secondary'} className="text-sm">
                  {card.value}
                </Badge>
              ) : (
                <p className="text-2xl font-display font-bold text-foreground">{card.value}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Overview */}
        <Card className="animate-fade-in-up stagger-5 overflow-hidden">
          <CardContent className="p-6">
            <h3 className="font-heading font-semibold text-base mb-5 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              Attendance Overview
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Total Sessions</span>
                <span className="text-sm font-semibold">{stats?.attendance?.totalSessions || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Present</span>
                <span className="text-sm font-semibold text-accent">{stats?.attendance?.presentCount || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Attendance Rate</span>
                <span className="text-lg font-display font-bold text-primary">{stats?.attendance?.percentage || 0}%</span>
              </div>
              <Progress value={stats?.attendance?.percentage || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Fee Summary */}
        <Card className="animate-fade-in-up stagger-6 overflow-hidden">
          <CardContent className="p-6">
            <h3 className="font-heading font-semibold text-base mb-5 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                <IndianRupee className="w-4 h-4 text-primary" />
              </div>
              Fee Summary
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Total Fee</span>
                <span className="text-sm font-semibold">{formatCurrency(stats?.fees?.totalFee || 0)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Paid</span>
                <span className="text-sm font-semibold text-accent">{formatCurrency(stats?.fees?.amountPaid || 0)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground/70">Pending</span>
                <span className="text-lg font-display font-bold text-orange-600">{formatCurrency(stats?.fees?.pendingFee || 0)}</span>
              </div>
              {stats?.nextInstallment && (
                <div className="mt-4 p-3 bg-orange-50/80 rounded-xl border border-orange-100">
                  <div className="flex items-center gap-2 text-orange-700 text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-medium">Next due: {new Date(stats.nextInstallment.dueDate).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-orange-600/80 mt-1 ml-6">{formatCurrency(stats.nextInstallment.amount)}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Batch Information */}
        {stats?.batch && (
          <Card className="lg:col-span-2 animate-fade-in-up stagger-7 overflow-hidden">
            <CardContent className="p-6">
              <h3 className="font-heading font-semibold text-base mb-5 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-primary" />
                </div>
                Batch Information
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 rounded-xl bg-muted/30">
                  <p className="text-xs text-muted-foreground/60 mb-1">Batch Name</p>
                  <p className="text-sm font-semibold">{stats.batch.name || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted/30">
                  <p className="text-xs text-muted-foreground/60 mb-1">Timing</p>
                  <p className="text-sm font-semibold">{stats.batch.timing?.startTime} - {stats.batch.timing?.endTime}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted/30">
                  <p className="text-xs text-muted-foreground/60 mb-1">Days</p>
                  <p className="text-sm font-semibold">{stats.batch.days?.join(', ') || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted/30">
                  <p className="text-xs text-muted-foreground/60 mb-1">Mode</p>
                  <Badge variant="secondary" className="mt-0.5">{stats.batch.mode || 'N/A'}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
