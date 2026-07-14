import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const pageVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

function SkeletonTable() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-surface shadow-card">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border/60 bg-muted/30">
            {['Student Name', 'Student ID', 'Batch', 'Attendance %', 'Contact'].map(
              (h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-sm font-medium text-muted-foreground"
                >
                  {h}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="border-b border-border/30 last:border-0">
              <td className="px-4 py-3">
                <Skeleton className="h-4 w-32" />
              </td>
              <td className="px-4 py-3">
                <Skeleton className="h-4 w-24" />
              </td>
              <td className="px-4 py-3">
                <Skeleton className="h-4 w-20" />
              </td>
              <td className="px-4 py-3">
                <Skeleton className="h-5 w-14 rounded-full" />
              </td>
              <td className="px-4 py-3">
                <Skeleton className="h-4 w-28" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AttendanceAlerts() {
  const { data, isLoading } = useQuery({
    queryKey: ['attendance-alerts'],
    queryFn: () => api.get('/attendance/alerts').then((r) => r.data),
  });

  const students = data || [];

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="space-y-6 p-6"
    >
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Attendance Alerts</h1>
          <p className="text-sm text-muted-foreground">
            Students below 75% attendance threshold
          </p>
        </div>
      </div>

      {/* Stats Bar */}
      {!isLoading && (
        <Card className="bg-surface shadow-card">
          <CardContent className="flex items-center gap-3 px-5 py-4">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <span className="text-sm font-medium text-foreground">
              <span className="font-bold">{students.length}</span> student
              {students.length !== 1 ? 's' : ''} flagged
            </span>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {isLoading ? (
        <SkeletonTable />
      ) : students.length === 0 ? (
        <Card className="bg-surface shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
              <CheckCircle className="h-7 w-7" />
            </div>
            <p className="text-lg font-medium text-foreground">
              All students are above 75% — great attendance!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/60 bg-surface shadow-card">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30">
                {['Student Name', 'Student ID', 'Batch', 'Attendance %', 'Contact'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-sm font-medium text-muted-foreground"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr
                  key={s.studentId || i}
                  className="border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20"
                >
                  <td className="px-4 py-3 text-sm font-medium text-foreground">
                    {s.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {s.studentId}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {s.batchId}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      className={
                        s.percentage < 60
                          ? 'bg-red-100 text-red-700 hover:bg-red-100'
                          : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                      }
                    >
                      {s.percentage}%
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {s.mobile}
                  </td>
                  <td className="px-4 py-3">
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/admin/students/${s.studentId}`}>
                        View Student
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
