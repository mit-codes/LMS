import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Clock, IndianRupee, Users, BookOpen, X } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import toast from 'react-hot-toast';

const categoryColors = {
  TECHNOLOGY: 'bg-blue-100 text-blue-700',
  DESIGN: 'bg-purple-100 text-purple-700',
  'DATA SCIENCE': 'bg-green-100 text-green-700',
  MARKETING: 'bg-orange-100 text-orange-700',
};

export default function CoursesBatches() {
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [newCourse, setNewCourse] = useState({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '' });
  const [newBatch, setNewBatch] = useState({ name: '', courseId: '', startTime: '09:00', endTime: '11:00', days: ['Mon', 'Wed', 'Fri'], maxCapacity: '25', mode: 'Online' });
  const queryClient = useQueryClient();

  const { data: coursesData, isLoading: coursesLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: () => api.get('/courses').then(r => r.data),
  });

  const { data: batchesData, isLoading: batchesLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });

  const courses = coursesData || [];
  const batches = batchesData || [];

  const createCourseMutation = useMutation({
    mutationFn: (data) => api.post('/courses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast.success('Course created successfully');
      setShowCourseModal(false);
      setNewCourse({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '' });
    },
    onError: (err) => toast.error(err.message),
  });

  const createBatchMutation = useMutation({
    mutationFn: (data) => api.post('/batches', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch created successfully');
      setShowBatchModal(false);
      setNewBatch({ name: '', courseId: '', startTime: '09:00', endTime: '11:00', days: ['Mon', 'Wed', 'Fri'], maxCapacity: '25', mode: 'Online' });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCreateCourse = (e) => {
    e.preventDefault();
    if (!newCourse.name || !newCourse.totalFee) {
      toast.error('Course name and fee are required');
      return;
    }
    createCourseMutation.mutate({
      name: newCourse.name,
      category: newCourse.category,
      duration: { value: parseInt(newCourse.durationValue), unit: newCourse.durationUnit },
      totalFee: parseFloat(newCourse.totalFee),
    });
  };

  const handleCreateBatch = (e) => {
    e.preventDefault();
    if (!newBatch.name || !newBatch.courseId) {
      toast.error('Batch name and course are required');
      return;
    }
    createBatchMutation.mutate({
      name: newBatch.name,
      courseId: newBatch.courseId,
      timing: { startTime: newBatch.startTime, endTime: newBatch.endTime },
      days: newBatch.days,
      maxCapacity: parseInt(newBatch.maxCapacity),
      mode: newBatch.mode,
    });
  };

  const toggleDay = (day) => {
    setNewBatch(prev => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter(d => d !== day) : [...prev.days, day],
    }));
  };

  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Courses & Batch Allocation</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setShowCourseModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            + Create Course
          </Button>
          <Button onClick={() => setShowBatchModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            + Add Batch
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Course Catalog</h2>
            <span className="text-sm text-muted-foreground">{courses.length} Courses Listed</span>
          </div>
          <div className="space-y-4">
            {coursesLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : courses.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">No courses found. Create your first course.</CardContent>
              </Card>
            ) : (
              courses.map((course) => (
                <Card key={course._id} className="hover:shadow-card-hover transition-shadow">
                  <CardContent className="p-5">
                    <Badge className={`${categoryColors[course.category] || 'bg-gray-100 text-gray-700'} mb-3`}>
                      {course.category || 'GENERAL'}
                    </Badge>
                    <h3 className="text-lg font-bold mb-3">{course.name}</h3>
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="w-4 h-4" />{course.duration?.value} {course.duration?.unit}
                      </div>
                      <div className="flex items-center gap-1.5 font-semibold">
                        <IndianRupee className="w-4 h-4" />{formatCurrency(course.totalFee)}
                      </div>
                      <div className="flex items-center gap-1.5 text-primary">
                        <BookOpen className="w-4 h-4" />
                        {batches.filter(b => b.courseId?._id === course._id && b.status !== 'Cancelled').length} Batches
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Batch Allocations</h2>
          </div>
          <div className="space-y-4">
            {batchesLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : batches.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">No batches found. Create your first batch.</CardContent>
              </Card>
            ) : (
              batches.map((batch) => {
                const fillPercentage = batch.maxCapacity > 0 ? ((batch.enrolledCount || 0) / batch.maxCapacity) * 100 : 0;
                const isFull = fillPercentage >= 100;
                return (
                  <Card key={batch._id} className="hover:shadow-card-hover transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="font-bold">{batch.name}</h3>
                        <div className="flex gap-1">
                          {batch.days?.slice(0, 3).map((day) => (
                            <Badge key={day} variant="secondary" className="text-[10px]">{day.slice(0, 3).toUpperCase()}</Badge>
                          ))}
                        </div>
                      </div>
                      {batch.timing && (
                        <p className="text-sm text-muted-foreground mb-3">
                          <Clock className="w-3.5 h-3.5 inline mr-1" />
                          {batch.timing.startTime} - {batch.timing.endTime}
                        </p>
                      )}
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-muted-foreground uppercase text-xs font-semibold">Enrolled</span>
                          <span className="font-medium">{batch.enrolledCount || 0} / {batch.maxCapacity} Seats Filled</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${isFull ? 'bg-green-500' : 'bg-primary'}`}
                            style={{ width: `${Math.min(fillPercentage, 100)}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center">
                            <Users className="w-3.5 h-3.5 text-slate-500" />
                          </div>
                          <span className="text-sm">{batch.facultyId?.name || 'Unassigned'}</span>
                        </div>
                        <button className="text-sm text-primary font-medium hover:underline">Manage Students</button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Create Course Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in" onClick={() => setShowCourseModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-bold">Create New Course</h2>
              <button onClick={() => setShowCourseModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium">Course Name *</label>
                <Input value={newCourse.name} onChange={e => setNewCourse(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Category</label>
                <Select value={newCourse.category} onChange={e => setNewCourse(p => ({ ...p, category: e.target.value }))}>
                  <option value="TECHNOLOGY">Technology</option>
                  <option value="DESIGN">Design</option>
                  <option value="DATA SCIENCE">Data Science</option>
                  <option value="MARKETING">Marketing</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Duration Value</label>
                  <Input type="number" value={newCourse.durationValue} onChange={e => setNewCourse(p => ({ ...p, durationValue: e.target.value }))} />
                </div>
                <div>
                  <label className="text-sm font-medium">Unit</label>
                  <Select value={newCourse.durationUnit} onChange={e => setNewCourse(p => ({ ...p, durationUnit: e.target.value }))}>
                    <option value="months">Months</option>
                    <option value="weeks">Weeks</option>
                    <option value="days">Days</option>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Total Fee (₹) *</label>
                <Input type="number" value={newCourse.totalFee} onChange={e => setNewCourse(p => ({ ...p, totalFee: e.target.value }))} required />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowCourseModal(false)}>Cancel</Button>
                <Button type="submit" disabled={createCourseMutation.isPending}>
                  {createCourseMutation.isPending ? 'Creating...' : 'Create Course'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in" onClick={() => setShowBatchModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-bold">Create New Batch</h2>
              <button onClick={() => setShowBatchModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateBatch} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium">Batch Name *</label>
                <Input value={newBatch.name} onChange={e => setNewBatch(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Course *</label>
                <Select value={newBatch.courseId} onChange={e => setNewBatch(p => ({ ...p, courseId: e.target.value }))} required>
                  <option value="">Select course</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Start Time</label>
                  <Input type="time" value={newBatch.startTime} onChange={e => setNewBatch(p => ({ ...p, startTime: e.target.value }))} />
                </div>
                <div>
                  <label className="text-sm font-medium">End Time</label>
                  <Input type="time" value={newBatch.endTime} onChange={e => setNewBatch(p => ({ ...p, endTime: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Days</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                    <button key={day} type="button" onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        newBatch.days.includes(day)
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-muted-foreground border-border hover:border-primary/30'
                      }`}>
                      {day}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Max Capacity</label>
                <Input type="number" value={newBatch.maxCapacity} onChange={e => setNewBatch(p => ({ ...p, maxCapacity: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium">Mode</label>
                <Select value={newBatch.mode} onChange={e => setNewBatch(p => ({ ...p, mode: e.target.value }))}>
                  <option value="Online">Online</option>
                  <option value="In-Person">In-Person</option>
                  <option value="Hybrid">Hybrid</option>
                </Select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowBatchModal(false)}>Cancel</Button>
                <Button type="submit" disabled={createBatchMutation.isPending}>
                  {createBatchMutation.isPending ? 'Creating...' : 'Create Batch'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}