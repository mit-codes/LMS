import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, ChevronLeft, ChevronRight, X, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select } from '@/components/ui/select';
import toast from 'react-hot-toast';

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const statusColors = {
  Active: 'success',
  'On Hold': 'warning',
  Completed: 'info',
  Dropped: 'destructive',
};

export default function StudentDirectory() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({ search: '', status: '', course: '', batch: '' });
  const [page, setPage] = useState(1);
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [newStudent, setNewStudent] = useState({
    name: '', mobile: '', email: '', courseId: '', batchId: '',
    totalFee: '', netPayable: '', installmentPlan: '4',
  });
  const queryClient = useQueryClient();

  const { data: coursesData } = useQuery({
    queryKey: ['courses-for-filter'],
    queryFn: () => api.get('/courses').then(r => r.data),
  });
  const { data: batchesData } = useQuery({
    queryKey: ['batches-for-filter'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });
  const courses = coursesData || [];
  const batches = batchesData || [];

  const handleApplyFilters = () => {
    setAppliedFilters({ search: debouncedSearch, status: statusFilter, course: courseFilter, batch: batchFilter });
    setPage(1);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['students', debouncedSearch, appliedFilters.status, appliedFilters.course, appliedFilters.batch, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (appliedFilters.status) params.set('status', appliedFilters.status);
      if (appliedFilters.course) params.set('courseId', appliedFilters.course);
      if (appliedFilters.batch) params.set('batchId', appliedFilters.batch);
      params.set('page', page);
      params.set('limit', 10);
      return api.get(`/students?${params}`).then(r => r);
    },
  });

  const createStudentMutation = useMutation({
    mutationFn: (data) => api.post('/students', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Student admitted successfully');
      setShowAdmissionModal(false);
      setNewStudent({ name: '', mobile: '', email: '', courseId: '', batchId: '', totalFee: '', netPayable: '', installmentPlan: '4' });
    },
    onError: (err) => toast.error(err.message || 'Failed to create student'),
  });

  const students = data?.data || [];
  const pagination = data?.pagination || {};

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  const getAvatarColor = (name) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500', 'bg-teal-500'];
    return colors[name?.charCodeAt(0) % colors.length || 0];
  };

  const handleCreateStudent = (e) => {
    e.preventDefault();
    if (!newStudent.name || !newStudent.mobile || !newStudent.courseId || !newStudent.batchId || !newStudent.totalFee || !newStudent.netPayable) {
      toast.error('Please fill in all required fields');
      return;
    }
    const numInstallments = parseInt(newStudent.installmentPlan) || 4;
    const installmentAmount = Math.round(parseFloat(newStudent.netPayable) / numInstallments);
    const installments = Array.from({ length: numInstallments }, (_, i) => {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + i);
      return {
        installmentNumber: i + 1,
        amount: i === numInstallments - 1 ? parseFloat(newStudent.netPayable) - installmentAmount * (numInstallments - 1) : installmentAmount,
        dueDate: dueDate.toISOString().split('T')[0],
      };
    });
    createStudentMutation.mutate({
      name: newStudent.name,
      mobile: newStudent.mobile,
      email: newStudent.email || undefined,
      courseId: newStudent.courseId,
      batchId: newStudent.batchId,
      totalFee: parseFloat(newStudent.totalFee),
      netPayable: parseFloat(newStudent.netPayable),
      installmentPlan: installments,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Student Directory</h1>
          <p className="text-sm text-muted-foreground/60">Manage and track student enrollments across all batches.</p>
        </div>
        <Button onClick={() => setShowAdmissionModal(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Admission
        </Button>
      </div>

      {/* Filters */}
      <Card className="overflow-hidden">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <input
                type="text"
                placeholder="Search by name, ID, mobile..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full h-9 pl-10 pr-4 rounded-xl border border-border/50 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all duration-200"
              />
            </div>
            <Select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}>
              <option value="">All Batches</option>
              {batches.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
            </Select>
            <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">All Courses</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Dropped">Dropped</option>
            </Select>
            <Button variant="default" size="sm" onClick={handleApplyFilters}>
              <Filter className="w-4 h-4 mr-1" /> Apply
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-0">
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Profile</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Student ID</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Course & Batch</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Status</th>
                <th className="text-right p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan="5" className="p-2">
                      <Skeleton className="h-10 w-full rounded-lg" />
                    </td>
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-muted-foreground/60">No students found</td></tr>
              ) : (
                students.map((student) => (
                  <tr key={student._id} className="border-b border-border/30 hover:bg-muted/20 transition-colors duration-200">
                    <td className="p-4">
                      <Link to={`/admin/students/${student._id}`} className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full ${getAvatarColor(student.name)} flex items-center justify-center text-white text-xs font-semibold`}>
                          {getInitials(student.name)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{student.name}</p>
                          <p className="text-[11px] text-muted-foreground/55">{student.email || 'N/A'}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="p-4">
                      <Badge variant="info" className="font-mono text-[11px]">{student.studentId}</Badge>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-medium">{student.courseId?.name || 'N/A'}</p>
                      <p className="text-[11px] text-muted-foreground/55">{student.batchId?.name || 'N/A'}</p>
                    </td>
                    <td className="p-4">
                      <Badge variant={statusColors[student.status] || 'secondary'}>{student.status}</Badge>
                    </td>
                    <td className="p-4 text-right">
                      <Link to={`/admin/students/${student._id}`} className="text-primary hover:underline text-sm">View</Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-border/30">
            <p className="text-sm text-muted-foreground/60">
              Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, pagination.total)} of {pagination.total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, pagination.pages - 4));
                const p = start + i;
                if (p > pagination.pages) return null;
                return (
                  <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm" onClick={() => setPage(p)}>
                    {p}
                  </Button>
                );
              })}
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* New Admission Modal */}
      <AnimatePresence>
        {showAdmissionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAdmissionModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-border/30 sticky top-0 bg-white/80 backdrop-blur-sm z-10">
                <h2 className="text-lg font-heading font-bold">New Student Admission</h2>
                <button onClick={() => setShowAdmissionModal(false)} className="p-2 rounded-xl hover:bg-muted/50 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateStudent} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1.5 block">Full Name *</label>
                    <Input value={newStudent.name} onChange={e => setNewStudent(p => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Mobile *</label>
                    <Input value={newStudent.mobile} onChange={e => setNewStudent(p => ({ ...p, mobile: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Email</label>
                    <Input type="email" value={newStudent.email} onChange={e => setNewStudent(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1.5 block">Course *</label>
                    <Select value={newStudent.courseId} onChange={e => setNewStudent(p => ({ ...p, courseId: e.target.value }))} required>
                      <option value="">Select course</option>
                      {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1.5 block">Batch *</label>
                    <Select value={newStudent.batchId} onChange={e => setNewStudent(p => ({ ...p, batchId: e.target.value }))} required>
                      <option value="">Select batch</option>
                      {batches.filter(b => b.status === 'Active').map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Total Fee (₹) *</label>
                    <Input type="number" value={newStudent.totalFee} onChange={e => setNewStudent(p => ({ ...p, totalFee: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Net Payable (₹) *</label>
                    <Input type="number" value={newStudent.netPayable} onChange={e => setNewStudent(p => ({ ...p, netPayable: e.target.value }))} required />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1.5 block">Installment Plan</label>
                    <Select value={newStudent.installmentPlan} onChange={e => setNewStudent(p => ({ ...p, installmentPlan: e.target.value }))}>
                      {[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => (
                        <option key={n} value={n}>{n} Installment{n > 1 ? 's' : ''}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
                  <Button type="button" variant="outline" onClick={() => setShowAdmissionModal(false)}>Cancel</Button>
                  <Button type="submit" disabled={createStudentMutation.isPending}>
                    {createStudentMutation.isPending ? 'Admitting...' : 'Admit Student'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
