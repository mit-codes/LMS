import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Clock, IndianRupee, Users, BookOpen, X, Trash2, Pencil, GripVertical } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import toast from 'react-hot-toast';

const categoryColors = {
  TECHNOLOGY: 'bg-blue-100 text-blue-700',
  DESIGN: 'bg-purple-100 text-purple-700',
  'DATA SCIENCE': 'bg-green-100 text-green-700',
  MARKETING: 'bg-orange-100 text-orange-700',
};

const defaultBatch = { name: '', courseId: '', startDate: '', startTime: '09:00', endTime: '11:00', days: ['Mon', 'Wed', 'Fri'], maxCapacity: '25', mode: 'Online', facultyIds: [] };

export default function CoursesBatches() {
  const navigate = useNavigate();
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deletingCourse, setDeletingCourse] = useState(null);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [newCourse, setNewCourse] = useState({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '', concepts: [] });
  const [newConcept, setNewConcept] = useState('');
  const [newBatch, setNewBatch] = useState(defaultBatch);
  const queryClient = useQueryClient();

  const { data: coursesData, isLoading: coursesLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: () => api.get('/courses?status=Active').then(r => r.data),
  });

  const { data: batchesData, isLoading: batchesLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });

  const { data: facultyData } = useQuery({
    queryKey: ['faculty'],
    queryFn: () => api.get('/faculty').then(r => r.data),
  });

  const courses = coursesData || [];
  const batches = (batchesData || []).filter(b => b.status !== 'Cancelled');
  const faculty = facultyData || [];

  const createCourseMutation = useMutation({
    mutationFn: (data) => api.post('/courses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast.success('Course created successfully');
      setShowCourseModal(false);
      setNewCourse({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '', concepts: [] });
    },
    onError: (err) => toast.error(err.message),
  });

  const updateCourseMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/courses/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast.success('Course updated successfully');
      setEditingCourse(null);
      setNewCourse({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '', concepts: [] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id) => api.delete(`/courses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast.success('Course deleted successfully');
      setDeletingCourse(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const createBatchMutation = useMutation({
    mutationFn: (data) => api.post('/batches', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch created successfully');
      setShowBatchModal(false);
      setNewBatch(defaultBatch);
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteBatchMutation = useMutation({
    mutationFn: (id) => api.delete(`/batches/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch cancelled successfully');
      setShowDeleteModal(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const openEditCourse = (course) => {
    setEditingCourse(course);
    setNewCourse({
      name: course.name || '',
      category: course.category || 'TECHNOLOGY',
      durationValue: course.duration?.value?.toString() || '3',
      durationUnit: course.duration?.unit || 'months',
      totalFee: course.totalFee?.toString() || '',
      concepts: (course.concepts || []).map((c, i) => ({ name: c.name, order: c.order ?? i, isCompleted: c.isCompleted })),
    });
    setShowCourseModal(true);
  };

  const closeCourseModal = () => {
    setShowCourseModal(false);
    setEditingCourse(null);
    setNewCourse({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '', concepts: [] });
    setNewConcept('');
  };

  const addConcept = () => {
    const trimmed = newConcept.trim();
    if (!trimmed) return;
    setNewCourse(prev => ({
      ...prev,
      concepts: [...prev.concepts, { name: trimmed, order: prev.concepts.length, isCompleted: false }],
    }));
    setNewConcept('');
  };

  const removeConcept = (index) => {
    setNewCourse(prev => ({
      ...prev,
      concepts: prev.concepts.filter((_, i) => i !== index).map((c, i) => ({ ...c, order: i })),
    }));
  };

  const moveConcept = (fromIndex, toIndex) => {
    setNewCourse(prev => {
      const concepts = [...prev.concepts];
      const [removed] = concepts.splice(fromIndex, 1);
      concepts.splice(toIndex, 0, removed);
      return { ...prev, concepts: concepts.map((c, i) => ({ ...c, order: i })) };
    });
  };

  const handleCreateCourse = (e) => {
    e.preventDefault();
    if (!newCourse.name || !newCourse.totalFee) {
      toast.error('Course name and fee are required');
      return;
    }
    const payload = {
      name: newCourse.name,
      category: newCourse.category,
      duration: { value: parseInt(newCourse.durationValue), unit: newCourse.durationUnit },
      totalFee: parseFloat(newCourse.totalFee),
      concepts: newCourse.concepts.map(c => ({ name: c.name, order: c.order, isCompleted: c.isCompleted })),
    };
    if (editingCourse) {
      updateCourseMutation.mutate({ id: editingCourse._id, data: payload });
    } else {
      createCourseMutation.mutate(payload);
    }
  };

  const handleCreateBatch = (e) => {
    e.preventDefault();
    if (!newBatch.name || !newBatch.courseId || !newBatch.startDate) {
      toast.error('Batch name, course, and start date are required');
      return;
    }
    const payload = {
      name: newBatch.name,
      courseId: newBatch.courseId,
      startDate: newBatch.startDate,
      timing: { startTime: newBatch.startTime, endTime: newBatch.endTime },
      days: newBatch.days,
      maxCapacity: parseInt(newBatch.maxCapacity),
      mode: newBatch.mode,
      facultyIds: newBatch.facultyIds.length > 0 ? newBatch.facultyIds : undefined,
    };
    createBatchMutation.mutate(payload);
  };

  const addFacultyRow = () => {
    setNewBatch(prev => ({ ...prev, facultyIds: [...prev.facultyIds, ''] }));
  };

  const removeFacultyRow = (index) => {
    setNewBatch(prev => ({
      ...prev,
      facultyIds: prev.facultyIds.filter((_, i) => i !== index),
    }));
  };

  const setFacultyAt = (index, value) => {
    setNewBatch(prev => {
      const ids = [...prev.facultyIds];
      ids[index] = value;
      return { ...prev, facultyIds: ids };
    });
  };

  const toggleDay = (day) => {
    setNewBatch(prev => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter(d => d !== day) : [...prev.days, day],
    }));
  };

  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const isCoursePending = createCourseMutation.isPending || updateCourseMutation.isPending;

  useEffect(() => {
    if (showCourseModal || deletingCourse || showBatchModal || showDeleteModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showCourseModal, deletingCourse, showBatchModal, showDeleteModal]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Courses & Batch Allocation</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => { setEditingCourse(null); setNewCourse({ name: '', category: 'TECHNOLOGY', durationValue: '3', durationUnit: 'months', totalFee: '', concepts: [] }); setShowCourseModal(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            Create Course
          </Button>
          <Button onClick={() => setShowBatchModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Batch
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
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-2xl" />
                ))}
              </div>
            ) : courses.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">No courses found. Create your first course.</CardContent>
              </Card>
            ) : (
              courses.map((course) => (
                <Card key={course._id} className="hover:shadow-card-hover transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <Badge className={`${categoryColors[course.category] || 'bg-gray-100 text-gray-700'}`}>
                        {course.category || 'GENERAL'}
                      </Badge>
                      <div className="flex gap-1">
                        <button onClick={() => openEditCourse(course)} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeletingCourse(course)} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h3 className="text-lg font-display font-bold mb-3">{course.name}</h3>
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
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-2xl" />
                ))}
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center">
                            <Users className="w-3.5 h-3.5 text-slate-500" />
                          </div>
                          {(batch.facultyIds?.length > 0 ? batch.facultyIds : batch.facultyId ? [batch.facultyId] : []).map((f, i) => (
                            <div key={f._id || i} className="flex items-center gap-1">
                              <span className="text-sm font-medium">{f.name || 'Unnamed'}</span>
                              {f.skills?.length > 0 && (
                                <span className="text-[10px] text-muted-foreground hidden sm:inline">
                                  ({f.skills.slice(0, 2).join(', ')}{f.skills.length > 2 ? '...' : ''})
                                </span>
                              )}
                              {i < (batch.facultyIds?.length || 1) - 1 && <span className="text-xs text-muted-foreground">|</span>}
                            </div>
                          ))}
                          {(!batch.facultyIds || batch.facultyIds.length === 0) && !batch.facultyId && (
                            <span className="text-sm text-muted-foreground">Unassigned</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => navigate(`/admin/batches/${batch._id}`)}
                            className="text-sm text-primary font-medium hover:underline"
                          >
                            Manage Batch
                          </button>
                          {batch.status !== 'Cancelled' && (
                            <button
                              onClick={() => setShowDeleteModal(batch)}
                              className="text-sm text-destructive font-medium hover:underline"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Course Modal */}
      {createPortal(
        <AnimatePresence>
          {showCourseModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={closeCourseModal}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
                  <h2 className="text-lg font-bold">{editingCourse ? 'Edit Course' : 'Create New Course'}</h2>
                  <button onClick={closeCourseModal} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleCreateCourse} className="p-6 space-y-4 overflow-y-auto">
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
                  <div>
                    <label className="text-sm font-medium">Course Concepts / Topics</label>
                    <p className="text-xs text-muted-foreground mb-2">Add topics like HTML, CSS, JavaScript, React, Node.js, etc. (drag to reorder)</p>
                    <div className="flex gap-2 mb-3">
                      <Input
                        value={newConcept}
                        onChange={e => setNewConcept(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addConcept())}
                        placeholder="Enter concept name (e.g., HTML, React, Node.js)"
                      />
                      <Button type="button" onClick={addConcept} variant="outline" className="h-10">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    {newCourse.concepts.length > 0 && (
                      <div className="space-y-2 max-h-60 overflow-y-auto border border-border rounded-lg p-3 bg-muted/30">
                        {newCourse.concepts.map((concept, index) => (
                          <div key={concept.name + index} className="flex items-center gap-2 p-2 bg-white border border-border rounded-lg">
                            <button
                              type="button"
                              onMouseDown={e => e.preventDefault()}
                              className="text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing p-1"
                            >
                              <GripVertical className="w-4 h-4" />
                            </button>
                            <span className="flex-1 text-sm font-medium">{concept.name}</span>
                            <button
                              type="button"
                              onClick={() => moveConcept(index, index - 1)}
                              disabled={index === 0}
                              className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => moveConcept(index, index + 1)}
                              disabled={index === newCourse.concepts.length - 1}
                              className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l7-7m-7 7v-18" /></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeConcept(index)}
                              className="p-1 text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {newCourse.concepts.length === 0 && (
                      <p className="text-sm text-muted-foreground italic">No concepts added yet. Add topics like HTML, CSS, JavaScript, React, Node.js, etc.</p>
                    )}
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={closeCourseModal}>Cancel</Button>
                    <Button type="submit" disabled={isCoursePending}>
                      {isCoursePending ? (editingCourse ? 'Saving...' : 'Creating...') : (editingCourse ? 'Save Changes' : 'Create Course')}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Delete / Archive Course Confirmation */}
      <ConfirmDialog
        open={!!deletingCourse}
        onOpenChange={(open) => { if (!open) setDeletingCourse(null); }}
        title="Archive Course"
        description={<>Are you sure you want to archive <strong>{deletingCourse?.name}</strong>? This action will soft-delete the course.</>}
        confirmLabel="Archive Course"
        variant="destructive"
        icon={Trash2}
        onConfirm={() => deleteCourseMutation.mutate(deletingCourse._id)}
        loading={deleteCourseMutation.isPending}
      />

      {/* Create Batch Modal */}
      {createPortal(
        <AnimatePresence>
          {showBatchModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => { setShowBatchModal(false); setNewBatch(defaultBatch); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
                  <h2 className="text-lg font-bold">Create New Batch</h2>
                  <button onClick={() => { setShowBatchModal(false); setNewBatch(defaultBatch); }} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleCreateBatch} className="p-6 space-y-4 overflow-y-auto">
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
                  <div>
                    <label className="text-sm font-medium">Start Date *</label>
                    <DatePicker value={newBatch.startDate} onChange={e => setNewBatch(p => ({ ...p, startDate: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Faculty Members</label>
                    <div className="space-y-2 mt-1">
                      {newBatch.facultyIds.map((fid, index) => {
                        const selectedFaculty = faculty.find(f => f._id === fid);
                        return (
                          <div key={index} className="flex gap-2 items-start">
                            <div className="flex-1">
                              <Select value={fid} onChange={e => setFacultyAt(index, e.target.value)}>
                                <option value="">Select faculty</option>
                                {faculty.filter(f => !newBatch.facultyIds.includes(f._id) || f._id === fid).map(f => (
                                  <option key={f._id} value={f._id}>{f.name}</option>
                                ))}
                              </Select>
                              {selectedFaculty?.skills?.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {selectedFaculty.skills.map(s => (
                                    <Badge key={s} variant="secondary" className="text-[10px] bg-blue-50 text-blue-700">{s}</Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFacultyRow(index)}
                              className="p-2 text-muted-foreground hover:text-destructive mt-1"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={addFacultyRow} className="mt-2 w-full">
                      <Plus className="w-4 h-4 mr-1" /> {newBatch.facultyIds.length === 0 ? 'Assign Faculty' : 'Add Another Faculty'}
                    </Button>
                  </div>

                  {/* Course Concept & Faculty Skill Matching */}
                  {newBatch.courseId && newBatch.facultyIds.some(f => f) && courses.length > 0 && (() => {
                    const selectedCourse = courses.find(c => c._id === newBatch.courseId);
                    const courseConcepts = selectedCourse?.concepts || [];
                    const selectedFacultyList = faculty.filter(f => newBatch.facultyIds.includes(f._id));
                    if (courseConcepts.length === 0 || selectedFacultyList.length === 0) return null;
                    return (
                      <div className="border border-border rounded-lg p-3 bg-muted/30">
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                          <BookOpen className="w-4 h-4" /> Skill Matching
                        </h4>
                        <p className="text-xs text-muted-foreground mb-2">Course concepts matched with faculty skills:</p>
                        <div className="space-y-1.5">
                          {courseConcepts.map((concept, idx) => {
                            const matchedFaculty = selectedFacultyList.filter(f =>
                              (f.skills || []).some(s => s.toLowerCase() === concept.name.toLowerCase())
                            );
                            return (
                              <div key={concept._id || idx} className="flex items-center justify-between text-xs">
                                <span className="font-medium">{concept.name}</span>
                                <span>
                                  {matchedFaculty.length > 0 ? (
                                    matchedFaculty.map(f => (
                                      <Badge key={f._id} variant="secondary" className="text-[10px] bg-green-100 text-green-700 ml-1">
                                        {f.name}
                                      </Badge>
                                    ))
                                  ) : (
                                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                                      No match
                                    </Badge>
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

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
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${newBatch.days.includes(day)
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
                    <Button type="button" variant="outline" onClick={() => { setShowBatchModal(false); setNewBatch(defaultBatch); }}>Cancel</Button>
                    <Button type="submit" disabled={createBatchMutation.isPending}>
                      {createBatchMutation.isPending ? 'Creating...' : 'Create Batch'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Delete Batch Confirmation */}
      <ConfirmDialog
        open={!!showDeleteModal}
        onOpenChange={(open) => { if (!open) setShowDeleteModal(null); }}
        title="Cancel Batch?"
        description={<>Are you sure you want to cancel <strong>{showDeleteModal?.name}</strong>? This action cannot be undone.</>}
        confirmLabel="Yes, Cancel"
        variant="destructive"
        icon={Trash2}
        onConfirm={() => deleteBatchMutation.mutate(showDeleteModal._id)}
        loading={deleteBatchMutation.isPending}
      />
    </motion.div>
  );
}
