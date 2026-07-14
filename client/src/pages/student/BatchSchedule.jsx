import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, Users, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton';

export default function BatchSchedule() {
  const { data: batchData, isLoading } = useQuery({
    queryKey: ['student-batch'],
    queryFn: () => api.get('/students/my/batch').then(r => r.data),
  });

  const batch = batchData?.batch;
  const course = batchData?.course;

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-48" />
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No batch information available
      </div>
    );
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fullDays = batch.days || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Batch Schedule</h1>
        <p className="text-muted-foreground">View your batch timings, faculty, and schedule details.</p>
      </div>

      {/* Course Overview Header */}
      {course && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold">{course.name}</h2>
                {course.description && (
                  <p className="text-sm text-muted-foreground mt-1">{course.description}</p>
                )}
                <div className="flex flex-wrap gap-4 mt-3">
                  {course.duration && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{course.duration.value} {course.duration.unit}</span>
                    </div>
                  )}
                  {course.concepts?.length > 0 && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <BookOpen className="w-4 h-4" />
                      <span>{course.concepts.length} topics</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Started {new Date(batch.startDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <Badge variant={batch.status === 'Active' ? 'success' : 'secondary'}>
                {batch.status}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Batch Info Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold">{batch.name}</h2>
              <p className="text-muted-foreground mt-1">{course?.name || 'N/A'}</p>
            </div>
            <Badge variant={batch.status === 'Active' ? 'success' : 'secondary'}>
              {batch.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Timing</p>
                <p className="text-sm font-medium">{batch.timing?.startTime || 'N/A'} - {batch.timing?.endTime || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Days</p>
                <p className="text-sm font-medium">{fullDays.join(', ') || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mode</p>
                <Badge variant="secondary">{batch.mode || 'N/A'}</Badge>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Capacity</p>
                <p className="text-sm font-medium">{batch.enrolledCount || 0} / {batch.maxCapacity}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Faculty Info */}
      {(batch.facultyIds?.length > 0 || batch.facultyId) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Faculty
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(batch.facultyIds?.length > 0 ? batch.facultyIds : batch.facultyId ? [batch.facultyId] : []).map((f, i) => (
                <div key={f._id || i} className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {f.photo ? (
                      <img src={f.photo} alt={f.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      f.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{f.name}</p>
                    <p className="text-sm text-muted-foreground">{f.email}</p>
                    {f.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {f.skills.map(s => (
                          <Badge key={s} variant="secondary" className="text-[10px] bg-blue-50 text-blue-700">{s}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Course Info */}
      {course && (
        <Card>
          <CardHeader>
            <CardTitle>Course Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Course Name</p>
                <p className="text-sm font-medium">{course.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Duration</p>
                <p className="text-sm font-medium">{course.duration?.value} {course.duration?.unit}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Start Date</p>
                <p className="text-sm font-medium">{new Date(batch.startDate).toLocaleDateString()}</p>
              </div>
              {batch.endDate && (
                <div>
                  <p className="text-xs text-muted-foreground">End Date</p>
                  <p className="text-sm font-medium">{new Date(batch.endDate).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
