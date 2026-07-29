import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronLeft, ChevronRight, CheckCircle, XCircle, Clock, BookOpen, Target } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const statusConfig = {
  Present: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
  Absent: { color: 'bg-red-100 text-red-700', icon: XCircle },
  Late: { color: 'bg-orange-100 text-orange-700', icon: Clock },
  'No Class': { color: 'bg-gray-100 text-gray-500', icon: null },
  'N/A': { color: 'bg-gray-50 text-gray-400', icon: null },
};

export default function StudentAttendance() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: attendance, isLoading } = useQuery({
    queryKey: ['student-attendance', month, year],
    queryFn: () => api.get(`/students/my/attendance?month=${month}&year=${year}`).then(r => r.data),
  });

  const { data: studentData } = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => api.get('/students/my/profile').then(r => r.data),
  });

  const student = studentData?.student || {};
  const course = student?.courseId || {};
  const concepts = course?.concepts || [];

  const calendar = attendance?.calendar || [];
  const batchDays = attendance?.batchDays || [];
  const stats = attendance?.stats || {};

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDay = new Date(year, month - 1, 1).getDay();

  // Build a lookup of dates that have attendance records
  const dateHasRecord = {};
  calendar.forEach(c => {
    const d = new Date(c.date);
    const key = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
    dateHasRecord[key] = true;
  });

  // day-of-week name map
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const isBatchDay = (dow) => batchDays.includes(dayNames[dow]);

  // Days that are batch schedule days but have no attendance → "No Class"
  const noClassDays = new Set();
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    const key = `${year}-${month}-${day}`;
    if (isBatchDay(d.getDay()) && !dateHasRecord[key]) {
      noClassDays.add(day);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">My Attendance</h1>
        <p className="text-muted-foreground">Track your attendance across all sessions.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{stats.total || 0}</p>
            <p className="text-xs text-muted-foreground">Total Sessions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{stats.present || 0}</p>
            <p className="text-xs text-muted-foreground">Present</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{stats.absent || 0}</p>
            <p className="text-xs text-muted-foreground">Absent</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{stats.percentage || 0}%</p>
            <p className="text-xs text-muted-foreground">Attendance Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Topic-wise Attendance */}
      {concepts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Topic-wise Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {concepts.map((concept) => {
                const conceptSessions = calendar.filter(c => c.topic === concept.name);
                const totalSessions = conceptSessions.length;
                const attendedSessions = conceptSessions.filter(c => c.status === 'Present' || c.status === 'Late').length;
                const percentage = totalSessions > 0 ? (attendedSessions / totalSessions * 100).toFixed(1) : 0;
                
                return (
                  <div key={concept.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium text-sm">{concept.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">
                          {attendedSessions}/{totalSessions} sessions
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {percentage}%
                        </Badge>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                    {totalSessions > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {conceptSessions.map(c => {
                          const date = new Date(c.date);
                          return (
                            <span key={c.date} className="inline-block mr-2">
                              {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calendar */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Attendance Calendar
            </CardTitle>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={prevMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-medium">{monthNames[month - 1]} {year}</span>
              <Button variant="outline" size="sm" onClick={nextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center text-xs font-semibold text-muted-foreground py-2">
                  {day}
                </div>
              ))}
              {Array.from({ length: firstDay }, (_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const record = calendar.find(c => {
                  const d = new Date(c.date);
                  return d.getDate() === day && d.getMonth() + 1 === month && d.getFullYear() === year;
                });
                const isNoClass = !record && noClassDays.has(day);
                const status = record?.status || (isNoClass ? 'No Class' : 'N/A');
                const config = statusConfig[status] || statusConfig['N/A'];

                return (
                  <div
                    key={day}
                    className={`p-2 rounded-lg text-center text-sm ${config.color} ${
                      day === now.getDate() && month === now.getMonth() + 1 && year === now.getFullYear()
                        ? 'ring-2 ring-primary'
                        : ''
                    }`}
                  >
                    <p className="font-medium">{day}</p>
                    {record && (
                      <div>
                        <p className="text-[10px] mt-0.5">
                          {record.topic || status}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-border">
            {Object.entries(statusConfig).filter(([k]) => k !== 'N/A').map(([status, config]) => (
              <div key={status} className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded ${config.color}`} />
                <span className="text-xs text-muted-foreground">{status}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
