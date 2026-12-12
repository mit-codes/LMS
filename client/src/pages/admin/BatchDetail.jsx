import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Clock, Users, BookOpen, Calendar, MapPin, GraduationCap, Target, Pencil, X, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import toast from 'react-hot-toast';
import { Progress } from '@/components/ui/progress';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function BatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: batchData, isLoading, error } = useQuery({
    queryKey: ['batch', id],
    queryFn: () => api.get(`/batches/${id}`).then(r => r.data),
    enabled: !!id,
  });

  const { data: courseData } = useQuery({
    queryKey: ['course', batchData?.courseId?._id],
    queryFn: () => api.get(`/courses/${batchData.courseId._id}`).then(r => r.data),
    enabled: !!batchData?.courseId?._id,
  });

  const batch = batchData;
  const course = courseData;
  const concepts = course?.concepts || [];
  const coveredConceptIds = batch?.coveredConceptIds || [];
  const coveredCount = concepts.filter((concept) => {
    const conceptKey = concept._id?.toString() || concept.name;
    return coveredConceptIds.includes(conceptKey) || coveredConceptIds.includes(concept.name);
  }).length;

  const { data: facultyData } = useQuery({
    queryKey: ['faculty'],
    queryFn: () => api.get('/faculty').then(r => r.data),
  });
  const faculty = facultyData || [];

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '', startDate: '', startTime: '09:00', endTime: '11:00',
    days: ['Mon', 'Wed', 'Fri'], maxCapacity: '25', mode: 'Online', facultyIds: [],
  });
  const queryClient = useQueryClient();
  const [deletingBatch, setDeletingBatch] = useState(null);
  const deleteMutation = useMutation({
    mutationFn: (batchId) => api.delete(`/batches/${batchId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch deleted successfully');
      setDeletingBatch(null);
      navigate('/admin/batches');
    },
    onError: (err) => toast.error(err.message),
  });
  const updateBatchMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/batches/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batch', id] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch updated successfully');
      setShowEditModal(false);
    },
    onError: (err) => toast.error(err.message),
  });
  const updateProgressMutation = useMutation({
    mutationFn: (newCoveredIds) => api.patch(`/batches/${id}/progress`, { coveredConceptIds: newCoveredIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batch', id] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Batch progress updated');
    },
    onError: (err) => toast.error(err.message || 'Failed to update progress'),
  });

  const [toggleConfirm, setToggleConfirm] = useState(null);

  const handleToggleConcept = (conceptKey, conceptName) => {
    const isCurrentlyCovered = coveredConceptIds.includes(conceptKey) || coveredConceptIds.includes(conceptName);
    const updated = isCurrentlyCovered
      ? coveredConceptIds.filter(c => c !== conceptKey && c !== conceptName)
      : [...coveredConceptIds, conceptKey];
    updateProgressMutation.mutate(updated);
  };

  const requestConceptToggle = (conceptKey, conceptName, isCovered) => {
    setToggleConfirm({ conceptKey, conceptName, isCovered });
  };

  const confirmConceptToggle = () => {
    if (!toggleConfirm) return;
    handleToggleConcept(toggleConfirm.conceptKey, toggleConfirm.conceptName);
    setToggleConfirm(null);
  };


  const openEditModal = () => {
    setEditForm({
      name: batch.name || '',
      startDate: batch.startDate ? batch.startDate.split('T')[0] : '',
      startTime: batch.timing?.startTime || '09:00',
      endTime: batch.timing?.endTime || '11:00',
      days: batch.days?.map(d => ({ Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' }[d] || d)) || ['Mon', 'Wed', 'Fri'],
      maxCapacity: batch.maxCapacity?.toString() || '25',
      mode: batch.mode || 'Online',
      facultyIds: (batch.facultyIds || []).map(f => f._id || f),
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    updateBatchMutation.mutate({
      id,
      data: {
        name: editForm.name,
        startDate: editForm.startDate,
        timing: { startTime: editForm.startTime, endTime: editForm.endTime },
        days: editForm.days,
        maxCapacity: parseInt(editForm.maxCapacity),
        mode: editForm.mode,
        facultyIds: editForm.facultyIds.length > 0 ? editForm.facultyIds : undefined,
      },
    });
  };

  const toggleDay = (day) => {
    setEditForm(prev => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter(d => d !== day) : [...prev.days, day],
    }));
  };

  const addFacultyRow = () => {
    setEditForm(prev => ({ ...prev, facultyIds: [...prev.facultyIds, ''] }));
  };

  const removeFacultyRow = (index) => {
    setEditForm(prev => ({
      ...prev, facultyIds: prev.facultyIds.filter((_, i) => i !== index),
    }));
  };

  const setFacultyAt = (index, value) => {
    setEditForm(prev => {
      const ids = [...prev.facultyIds];
      ids[index] = value;
      return { ...prev, facultyIds: ids };
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (error || !batch) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/admin/batches')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Batches
        </Button>
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            Batch not found or failed to load.
          </CardContent>
        </Card>
      </div>
    );
  }

  const fillPercentage = batch.maxCapacity > 0 ? ((batch.enrolledCount || 0) / batch.maxCapacity) * 100 : 0;
  const students = batch.students || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/admin/batches')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{batch.name}</h1>
          <p className="text-muted-foreground">Batch details and enrolled students</p>
        </div>
        <Button variant="outline" size="sm" onClick={openEditModal}>
          <Pencil className="w-4 h-4 mr-1" /> Edit Batch
        </Button>
        <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setDeletingBatch(batch)}>
          <Trash2 className="w-4 h-4 mr-1" /> Cancel Batch
        </Button>
      </div>

      {/* Batch Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Course</p>
                <p className="font-semibold">{batch.courseId?.name || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Faculty</p>
                <p className="font-semibold">
                  {(batch.facultyIds?.length > 0 ? batch.facultyIds : batch.facultyId ? [batch.facultyId] : []).map((f, i) => (
                    <span key={f._id || i}>{f.name}{i < (batch.facultyIds?.length || 1) - 1 ? ', ' : ''}</span>
                  ))}
                  {(!batch.facultyIds || batch.facultyIds.length === 0) && !batch.facultyId && 'Unassigned'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Start Date</p>
                <p className="font-semibold">{new Date(batch.startDate).toLocaleDateString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mode</p>
                <p className="font-semibold">{batch.mode || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timing & Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4" /> Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {batch.timing && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Time</span>
                <span className="font-medium">{batch.timing.startTime} - {batch.timing.endTime}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Days</span>
              <div className="flex gap-1">
                {batch.days?.map(day => (
                  <Badge key={day} variant="secondary" className="text-xs">{day}</Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={batch.status === 'Active' ? 'success' : batch.status === 'Upcoming' ? 'warning' : 'secondary'}>
                {batch.status}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" /> Capacity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Enrolled</span>
              <span className="font-medium">{batch.enrolledCount || 0} / {batch.maxCapacity}</span>
            </div>
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${fillPercentage >= 100 ? 'bg-green-500' : 'bg-primary'}`}
                style={{ width: `${Math.min(fillPercentage, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Available Seats</span>
              <span className="font-medium">{batch.availableSeats || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Faculty Info — horizontal cards */}
      {(batch.facultyIds?.length > 0 || batch.facultyId) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4" /> Faculty Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(batch.facultyIds?.length > 0 ? batch.facultyIds : batch.facultyId ? [batch.facultyId] : []).map((f, i) => (
                <div key={f._id || i} className="flex items-start gap-4 p-4 rounded-xl border border-border/10 bg-muted/20 hover:bg-muted/40 transition-all">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {f.photo ? (
                      <img src={f.photo} alt={f.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      f.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">{f.name}</p>
                    <p className="text-xs text-muted-foreground/60 truncate">{f.email}</p>
                    {f.mobile && <p className="text-xs text-muted-foreground/60">{f.mobile}</p>}
                    {f.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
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

      {/* About - Course Concepts & Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4" /> About This Batch
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-3">Course: <span className="font-medium text-foreground">{course?.name || batch.courseId?.name || 'N/A'}</span></p>
            {course?.description && (
              <p className="text-sm text-muted-foreground mb-4">{course.description}</p>
            )}
          </div>
          {concepts.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                  <BookOpen className="w-4 h-4" /> Concepts Covered
                </h4>
                <span className="text-sm font-semibold">
                  {coveredCount} / {concepts.length}
                </span>
              </div>
              <Progress
                value={concepts.length > 0 ? (coveredCount / concepts.length) * 100 : 0}
                className="h-2.5 mb-4"
              />
              <p className="text-xs text-muted-foreground mb-3">
                Click checkboxes below to update covered topics manually, or mark attendance with a topic selected.
                {coveredCount === concepts.length ? ' All concepts covered!' : ''}
              </p>
              <div className="space-y-1.5">
                {concepts.map((concept, index) => {
                  const conceptKey = concept._id?.toString() || concept.name;
                  const isCovered = coveredConceptIds.includes(conceptKey) || coveredConceptIds.includes(concept.name);
                  return (
                    <div
                      key={concept._id || concept.name + index}
                      className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-muted/40 transition-colors"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer text-muted-foreground hover:text-foreground flex-1">
                        <input
                          type="checkbox"
                          checked={isCovered}
                          disabled={updateProgressMutation.isPending}
                          onChange={() => requestConceptToggle(conceptKey, concept.name, isCovered)}
                          className="w-4 h-4 rounded border-border accent-amber-500 focus:ring-amber-500/20 cursor-pointer"
                        />
                        <span>{index + 1}. {concept.name}</span>
                      </label>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isCovered ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                        {isCovered ? '✓ Covered' : '— Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No concepts defined for this course yet.</p>
              <p className="text-xs mt-1">Add concepts in the Course settings to track progress.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enrolled Students */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4" /> Enrolled Students ({students.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No students enrolled in this batch yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase">#</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase">Student</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase">Student ID</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, idx) => (
                    <tr
                      key={student._id}
                      className="border-b border-border last:border-0 hover:bg-surface/50 cursor-pointer"
                      onClick={() => navigate(`/admin/students/${student._id}`)}
                    >
                      <td className="p-3 text-sm text-muted-foreground">{idx + 1}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-600">
                            {student.photo ? (
                              <img src={student.photo} alt={student.name} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              student.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                            )}
                          </div>
                          <span className="font-medium text-sm">{student.name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-sm text-muted-foreground">{student.studentId || 'N/A'}</td>
                      <td className="p-3">
                        <Badge variant={student.status === 'Active' ? 'success' : 'secondary'} className="text-xs">
                          {student.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Batch Modal */}
      {createPortal(
        <AnimatePresence>
          {showEditModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => { setShowEditModal(false); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal flex flex-col max-h-[90vh] border border-border/10"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
                  <h2 className="text-lg font-bold">Edit Batch</h2>
                  <button onClick={() => setShowEditModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleEditSubmit} className="p-6 space-y-4 overflow-y-auto">
                  <div>
                    <label className="text-sm font-medium">Batch Name *</label>
                    <Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Start Date *</label>
                    <DatePicker value={editForm.startDate} onChange={e => setEditForm(p => ({ ...p, startDate: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Faculty Members</label>
                    <div className="space-y-2 mt-1">
                      {editForm.facultyIds.map((fid, index) => {
                        const selectedFaculty = faculty.find(f => f._id === fid);
                        return (
                          <div key={index} className="flex gap-2 items-start">
                            <div className="flex-1">
                              <Select value={fid} onChange={e => setFacultyAt(index, e.target.value)}>
                                <option value="">Select faculty</option>
                                {faculty.filter(f => !editForm.facultyIds.includes(f._id) || f._id === fid).map(f => (
                                  <option key={f._id} value={f._id}>{f.name}</option>
                                ))}
                              </Select>
                              {selectedFaculty && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {selectedFaculty.skills?.map(s => {
                                    const isMatched = (course?.concepts || []).some(c => c.name.toLowerCase() === s.toLowerCase());
                                    return (
                                      <Badge key={s} variant="secondary" className={`text-[10px] ${isMatched ? 'bg-green-100 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                                        {s}{isMatched && ' ✓'}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                            <button type="button" onClick={() => removeFacultyRow(index)} className="p-2 text-muted-foreground hover:text-destructive mt-1">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={addFacultyRow} className="mt-2 w-full">
                      <Plus className="w-4 h-4 mr-1" /> Add Faculty
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Start Time</label>
                      <Input type="time" value={editForm.startTime} onChange={e => setEditForm(p => ({ ...p, startTime: e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-sm font-medium">End Time</label>
                      <Input type="time" value={editForm.endTime} onChange={e => setEditForm(p => ({ ...p, endTime: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Days</label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                        <button key={day} type="button" onClick={() => toggleDay(day)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${editForm.days.includes(day)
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
                    <Input type="number" value={editForm.maxCapacity} onChange={e => setEditForm(p => ({ ...p, maxCapacity: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Mode</label>
                    <Select value={editForm.mode} onChange={e => setEditForm(p => ({ ...p, mode: e.target.value }))}>
                      <option value="Online">Online</option>
                      <option value="In-Person">In-Person</option>
                      <option value="Hybrid">Hybrid</option>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={updateBatchMutation.isPending}>
                      {updateBatchMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Apple-style Concept Progress Confirmation Modal */}
      {toggleConfirm && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 transition-all animate-fade-in p-4"
          onClick={() => setToggleConfirm(null)}
        >
          <div
            className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/40 text-center animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${toggleConfirm.isCovered ? 'bg-amber-100 text-amber-600' : 'bg-amber-100 text-amber-700'
              }`}>
              {toggleConfirm.isCovered ? (
                <AlertCircle className="w-7 h-7" />
              ) : (
                <CheckCircle2 className="w-7 h-7" />
              )}
            </div>

            <h3 className="text-lg font-bold text-foreground mb-1.5 font-display">
              {toggleConfirm.isCovered ? 'Unmark Topic?' : 'Mark Topic as Covered?'}
            </h3>

            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              Are you sure you want to {toggleConfirm.isCovered ? 'unmark' : 'mark'} <span className="font-semibold text-foreground">"{toggleConfirm.conceptName}"</span> as {toggleConfirm.isCovered ? 'pending' : 'covered'} for this batch?
            </p>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-full border-border hover:bg-muted/50 text-foreground font-medium"
                onClick={() => setToggleConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className={`flex-1 rounded-full font-medium shadow-md transition-all ${toggleConfirm.isCovered
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold'
                  }`}
                onClick={confirmConceptToggle}
                disabled={updateProgressMutation.isPending}
              >
                {updateProgressMutation.isPending ? 'Updating...' : toggleConfirm.isCovered ? 'Unmark' : 'Mark Covered'}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deletingBatch}
        onOpenChange={(open) => { if (!open) setDeletingBatch(null); }}
        title="Cancel Batch"
        description={<>Are you sure you want to cancel <strong>{deletingBatch?.name}</strong>? This action cannot be undone.</>}
        confirmLabel="Cancel Batch"
        variant="destructive"
        icon={Trash2}
        onConfirm={() => deleteMutation.mutate(deletingBatch._id)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
