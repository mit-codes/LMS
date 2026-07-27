import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Mail, Phone, BookOpen, X, Pencil, Trash2, Check, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import toast from 'react-hot-toast';

const emptyForm = { name: '', email: '', mobile: '', courses: [], skills: [], qualifications: '', joiningDate: '' };

export default function FacultyDirectory() {
  const [showModal, setShowModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [deletingFaculty, setDeletingFaculty] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const courseDropdownBtnRef = useRef(null);
  const [courseDropdownStyle, setCourseDropdownStyle] = useState({});
  const queryClient = useQueryClient();

  const { data: facultyData, isLoading } = useQuery({
    queryKey: ['faculty'],
    queryFn: () => api.get('/faculty').then(r => r.data),
  });

  const { data: courseData } = useQuery({
    queryKey: ['courses'],
    queryFn: () => api.get('/courses').then(r => r.data),
  });

  const courses = courseData || [];

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/faculty', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      toast.success('Faculty added successfully');
      closeModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/faculty/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      toast.success('Faculty updated successfully');
      closeModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/faculty/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      toast.success('Faculty deleted successfully');
      setDeletingFaculty(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const closeModal = () => {
    setShowModal(false);
    setEditingFaculty(null);
    setForm(emptyForm);
    setNewSkill('');
    setCourseDropdownOpen(false);
  };

  const openCreate = () => {
    setEditingFaculty(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (f) => {
    setEditingFaculty(f);
    setForm({
      name: f.name || '',
      email: f.email || '',
      mobile: f.mobile || '',
      courses: f.courses?.map(c => c._id || c) || [],
      skills: f.skills || [],
      qualifications: f.qualifications || '',
      joiningDate: f.joiningDate ? f.joiningDate.split('T')[0] : '',
    });
    setShowModal(true);
  };

  const toggleCourse = (courseId) => {
    setForm(prev => {
      const exists = prev.courses.includes(courseId);
      return {
        ...prev,
        courses: exists ? prev.courses.filter(id => id !== courseId) : [...prev.courses, courseId],
      };
    });
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed || form.skills.includes(trimmed)) return;
    setForm(prev => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setNewSkill('');
  };

  const removeSkill = (skill) => {
    setForm(prev => ({ ...prev, skills: prev.skills.filter(s => s !== skill) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.mobile) {
      toast.error('Name and mobile are required');
      return;
    }
    const payload = {
      name: form.name,
      email: form.email || undefined,
      mobile: form.mobile,
      courses: form.courses,
      skills: form.skills,
      qualifications: form.qualifications || undefined,
      joiningDate: form.joiningDate || undefined,
    };

    if (editingFaculty) {
      updateMutation.mutate({ id: editingFaculty._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const faculty = facultyData || [];
  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  const getAvatarColor = (name) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];
    return colors[name?.charCodeAt(0) % colors.length || 0];
  };

  useEffect(() => {
    if (showModal || deletingFaculty) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showModal, deletingFaculty]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Faculty Directory</h1>
          <p className="text-sm text-muted-foreground/60">Manage teaching staff and their course assignments.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Add Faculty
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : faculty.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-primary/40" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No Faculty Members</h3>
            <p className="text-sm text-muted-foreground/60 mb-4 max-w-sm mx-auto">
              Start building your faculty directory by adding your first instructor.
            </p>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Faculty Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {faculty.map((f) => (
            <Card key={f._id} className="hover:shadow-card-hover transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full ${getAvatarColor(f.name)} flex items-center justify-center text-white font-semibold shrink-0`}>
                      {f.photo ? (
                        <img src={f.photo} alt={f.name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        getInitials(f.name)
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate">{f.name}</h3>
                      <p className="text-xs text-muted-foreground truncate">{f.email || f.mobile}</p>
                    </div>
                  </div>
                  <Badge variant={f.status === 'Active' ? 'success' : 'secondary'}>{f.status}</Badge>
                </div>

                {f.courses?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {f.courses.map((c) => (
                      <Badge key={c._id || c} variant="outline" className="text-xs">{c.name || c}</Badge>
                    ))}
                  </div>
                )}

                {f.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {f.skills.map((s) => (
                      <Badge key={s} variant="secondary" className="text-xs bg-blue-50 text-blue-700">{s}</Badge>
                    ))}
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4 shrink-0" /><span>{f.mobile}</span>
                  </div>
                  {f.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4 shrink-0" /><span className="truncate">{f.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="w-4 h-4 shrink-0" /><span>{f.activeBatches || 0} Active Batches</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-3 border-t border-border">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(f)}>
                    <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setDeletingFaculty(f)}>
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={closeModal}>
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
              <h2 className="text-lg font-bold">{editingFaculty ? 'Edit Faculty' : 'Add Faculty Member'}</h2>
              <button onClick={closeModal} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="text-sm font-medium">Full Name *</label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Mobile *</label>
                <Input value={form.mobile} onChange={e => setForm(p => ({ ...p, mobile: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium">Assign Courses</label>
                <div className="relative">
                  <button
                    ref={courseDropdownBtnRef}
                    type="button"
                    className="flex items-center justify-between w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm mt-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!courseDropdownOpen) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setCourseDropdownStyle({
                          position: 'fixed',
                          top: `${rect.bottom + 4}px`,
                          left: `${rect.left}px`,
                          width: `${rect.width}px`,
                          zIndex: 9999,
                        });
                      }
                      setCourseDropdownOpen(!courseDropdownOpen);
                    }}
                  >
                    <span className={form.courses.length === 0 ? 'text-muted-foreground' : ''}>
                      {form.courses.length === 0 ? 'Select courses...' : `${form.courses.length} course(s) selected`}
                    </span>
                    <ChevronDown className={cn('w-4 h-4 text-muted-foreground/40 transition-transform duration-200', courseDropdownOpen && 'rotate-180')} />
                  </button>
                  {courseDropdownOpen && createPortal(
                    <>
                      <div className="fixed inset-0 z-[9998]" onClick={() => setCourseDropdownOpen(false)} />
                      <div
                        style={courseDropdownStyle}
                        className="bg-white border border-border rounded-lg shadow-floating max-h-60 overflow-y-auto py-1"
                      >
                        {courses.length === 0 ? (
                          <div className="px-3 py-2 text-sm text-muted-foreground">No courses available</div>
                        ) : (
                          courses.map((c) => (
                            <div key={c._id} onClick={() => toggleCourse(c._id)} className="flex items-center gap-2 px-3 py-2 hover:bg-muted cursor-pointer text-sm">
                              <div className={`w-4 h-4 rounded border flex items-center justify-center ${form.courses.includes(c._id) ? 'bg-primary border-primary' : 'border-input'}`}>
                                {form.courses.includes(c._id) && <Check className="w-3 h-3 text-white" />}
                              </div>
                              {c.name}
                            </div>
                          ))
                        )}
                      </div>
                    </>,
                    document.body
                  )}
                </div>
                {form.courses.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {form.courses.map((cId) => {
                      const course = courses.find(c => c._id === cId);
                      return course ? (
                        <Badge key={cId} variant="outline" className="text-xs gap-1">
                          {course.name}
                          <button type="button" onClick={() => toggleCourse(cId)} className="ml-0.5 hover:text-red-600"><X className="w-3 h-3" /></button>
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium">Skills / Specializations</label>
                <p className="text-xs text-muted-foreground mb-1">e.g., HTML, CSS, JavaScript, React, Node.js, Python</p>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                    placeholder="Add a skill..."
                  />
                  <Button type="button" onClick={addSkill} variant="outline" className="h-10">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {form.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {form.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-xs bg-blue-50 text-blue-700 gap-1">
                        {skill}
                        <button type="button" onClick={() => removeSkill(skill)} className="ml-0.5 hover:text-red-600">
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium">Qualifications</label>
                <Input value={form.qualifications} onChange={e => setForm(p => ({ ...p, qualifications: e.target.value }))} placeholder="e.g. MCA, B.Tech" />
              </div>
              <div>
                <label className="text-sm font-medium">Joining Date</label>
                <DatePicker value={form.joiningDate} onChange={e => setForm(p => ({ ...p, joiningDate: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? (editingFaculty ? 'Saving...' : 'Adding...') : (editingFaculty ? 'Save Changes' : 'Add Faculty')}
                </Button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deletingFaculty}
        onOpenChange={(open) => { if (!open) setDeletingFaculty(null); }}
        title="Delete Faculty"
        description={<>Are you sure you want to delete <strong>{deletingFaculty?.name}</strong>? This action cannot be undone.</>}
        confirmLabel="Delete"
        variant="destructive"
        icon={Trash2}
        onConfirm={() => deleteMutation.mutate(deletingFaculty._id)}
        loading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
