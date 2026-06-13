import { useQuery } from '@tanstack/react-query';
import { Calendar, IndianRupee, BookOpen, Clock, AlertTriangle } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome, {stats?.student?.name || 'Student'}!
        </h1>
        <p className="text-muted-foreground">Here's your learning dashboard overview.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Student ID</p>
                <p className="text-sm font-bold font-mono">{stats?.student?.studentId || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Attendance</p>
                <p className="text-xl font-bold">{stats?.attendance?.percentage || 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
                <IndianRupee className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pending Fees</p>
                <p className="text-xl font-bold">{formatCurrency(stats?.fees?.pendingFee || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <Clock className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Batch Status</p>
                <Badge variant={stats?.student?.status === 'Active' ? 'success' : 'secondary'}>
                  {stats?.student?.status || 'N/A'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Attendance Overview</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Sessions</span>
                <span className="font-medium">{stats?.attendance?.totalSessions || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Present</span>
                <span className="font-medium text-green-600">{stats?.attendance?.presentCount || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Attendance Rate</span>
                <span className="font-bold text-primary">{stats?.attendance?.percentage || 0}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Fee Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Fee</span>
                <span className="font-medium">{formatCurrency(stats?.fees?.totalFee || 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Paid</span>
                <span className="font-medium text-green-600">{formatCurrency(stats?.fees?.amountPaid || 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Pending</span>
                <span className="font-bold text-yellow-600">{formatCurrency(stats?.fees?.pendingFee || 0)}</span>
              </div>
            </div>
            {stats?.nextInstallment && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center gap-2 text-yellow-700 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-medium">Next installment due: {new Date(stats.nextInstallment.dueDate).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-yellow-600 mt-1">Amount: {formatCurrency(stats.nextInstallment.amount)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {stats?.batch && (
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Batch Information</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Batch Name</p>
                  <p className="text-sm font-medium">{stats.batch.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Timing</p>
                  <p className="text-sm font-medium">{stats.batch.timing?.startTime} - {stats.batch.timing?.endTime}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Days</p>
                  <p className="text-sm font-medium">{stats.batch.days?.join(', ') || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Mode</p>
                  <Badge variant="secondary">{stats.batch.mode || 'N/A'}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
