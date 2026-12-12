import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function SkeletonTable() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function AttendanceAlertsModal({ isOpen, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['attendance-alerts'],
    queryFn: () => api.get('/attendance/alerts').then((r) => r.data),
    enabled: isOpen,
  });

  const students = data || [];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-2xl w-full max-w-3xl mx-4 shadow-modal max-h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border/30 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-heading font-bold">Low Attendance Alerts</h2>
                  <p className="text-sm text-muted-foreground">Students below 75% attendance threshold</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted/50 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {!isLoading && students.length > 0 && (
                <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-sm font-medium text-amber-700">
                    <span className="font-bold">{students.length}</span> student{students.length !== 1 ? 's' : ''} flagged
                  </span>
                </div>
              )}

              {isLoading ? (
                <SkeletonTable />
              ) : students.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
                    <CheckCircle className="h-7 w-7" />
                  </div>
                  <p className="text-lg font-medium text-foreground">
                    All students are above 75% — great attendance!
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border/60">
                  <table className="w-full min-w-[600px]">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/30">
                        {['Student Name', 'Student ID', 'Batch', 'Attendance %', 'Contact', 'Action'].map(
                          (h) => (
                            <th
                              key={h}
                              className="px-4 py-3 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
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
                          key={s.studentObjectId || s.studentId || i}
                          className="border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20"
                        >
                          <td className="px-4 py-3 text-sm font-medium text-foreground whitespace-nowrap">
                            {s.name}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                            {s.studentId}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                            {s.batchName || 'N/A'}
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
                          <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                            {s.mobile}
                          </td>
                          <td className="px-4 py-3">
                            <Button asChild size="sm" variant="outline">
                              <Link to={`/admin/students/${s.studentObjectId}`} onClick={onClose}>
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
