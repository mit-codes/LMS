import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit, MapPin, GraduationCap, Users, X, Save, Calendar, FileText, Clock, IndianRupee, CheckCircle, AlertCircle, BookOpen, Upload, ExternalLink, Trash2, Loader2, XCircle, Download } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import toast from 'react-hot-toast';

const statusColors = {
  Active: 'success',
  'On Hold': 'warning',
  Completed: 'info',
  Dropped: 'destructive',
};

const DOC_TYPES = ['Aadhaar Card', 'PAN Card', 'Marksheet', 'Certificate', 'Other'];
const MAX_DOCS = 5;
const MAX_DOC_SIZE = 5 * 1024 * 1024;

function docFileName(doc) {
  if (doc?.originalName) return doc.originalName;
  if (doc?.url) return decodeURIComponent(doc.url.split('/').pop().split('?')[0]);
  return 'Document';
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function StudentProfile() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [showBatchConfirm, setShowBatchConfirm] = useState(false);

  const { data: student, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: () => api.get(`/students/${id}`).then(r => r.data),
  });

  const { data: availableBatches = [], isLoading: batchesLoading } = useQuery({
    queryKey: ['student-batches', student?.courseId?._id],
    queryFn: () => api.get(`/batches?courseId=${student.courseId._id}`).then(r => r.data),
    enabled: !!student?.courseId?._id,
  });

  // Fetch fee data for summary
  const { data: feeData } = useQuery({
    queryKey: ['student-fees', id],
    queryFn: () => api.get(`/fees/student/${id}`).then(r => r.data),
    enabled: !!id,
  });

  const feeStructure = feeData?.feeStructure;
  const feeInstallments = feeData?.installments || [];
  const feePayments = feeData?.payments || [];
  const paidAmount = feePayments.reduce((total, payment) => total + (Number(payment.amount) || 0), 0);
  const pendingAmount = feeInstallments.reduce(
    (total, installment) => total + (['Pending', 'Overdue'].includes(installment.status) ? (Number(installment.amount) || 0) : 0),
    0,
  );
  const netPayable = paidAmount + pendingAmount;
  const discount = Math.max(0, (Number(feeStructure?.totalFee) || 0) - netPayable);

  // Fetch attendance data
  const { data: attendanceData } = useQuery({
    queryKey: ['student-attendance', id],
    queryFn: async () => {
      const res = await api.get(`/students/${id}/attendance`);
      // Handle both API response formats: {data: {totalSessions, ...}} or {data: {summary: {...}}}
      const data = res.data?.data || res.data;
      // If data has stats property use it, else use data directly
      return data?.stats || data || { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0, percentage: 0 };
    },
    enabled: !!id,
  });

  const { data: attendanceCalendarData } = useQuery({
    queryKey: ['student-attendance-calendar', id],
    queryFn: async () => {
      const res = await api.get(`/students/${id}/attendance/calendar`);
      // res is the unwrapped response body: { success, message, data: { calendar, stats } }
      // res.data contains { calendar: [...], stats: {...} }
      return res.data || { calendar: [], stats: {} };
    },
    enabled: !!id,
  });

  const attendanceSummary = attendanceData || { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0, percentage: 0 };
  const attendanceCalendar = attendanceCalendarData?.calendar || [];

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/students/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      toast.success('Profile updated successfully');
      setIsEditing(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => api.patch(`/students/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      toast.success('Status updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const batchMutation = useMutation({
    mutationFn: (batchId) => api.patch(`/students/${id}/batch`, { batchId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['student-batches', student?.courseId?._id] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance', id] });
      queryClient.invalidateQueries({ queryKey: ['student-attendance-calendar', id] });
      setSelectedBatchId('');
      setShowBatchConfirm(false);
      toast.success('Student batch changed successfully');
    },
    onError: (err) => toast.error(err.message),
  });

  const [docType, setDocType] = useState('');
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);

  const uploadPhotoMutation = useMutation({
    mutationFn: (formData) => api.post(`/students/${id}/photo`, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Profile photo updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please select a PNG, JPG or WEBP image');
      return;
    }
    if (file.size > MAX_DOC_SIZE) {
      toast.error('File size must be under 5MB');
      return;
    }
    const formData = new FormData();
    formData.append('photo', file);
    uploadPhotoMutation.mutate(formData);
  };

  const uploadDocMutation = useMutation({
    mutationFn: (formData) => api.post(`/students/${id}/documents`, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Document uploaded successfully');
      closeUploadModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId) => api.delete(`/students/${id}/documents/${docId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student', id] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Document deleted');
      setConfirmDeleteDoc(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const closeUploadModal = () => {
    setShowUploadModal(false);
    setSelectedFile(null);
    setDocType('');
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectFile = (file) => {
    if (!file) return;
    if (file.size > MAX_DOC_SIZE) {
      toast.error('File size must be under 5MB');
      return;
    }
    if (!['.pdf', '.png', '.jpg', '.jpeg'].some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error('Only PDF, PNG, JPG files are allowed');
      return;
    }
    setSelectedFile(file);
  };

  const handleFileChange = (e) => {
    selectFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleUpload = (e) => {
    e.preventDefault();
    if (!docType) {
      toast.error('Select a document type first');
      return;
    }
    if (!selectedFile) {
      toast.error('Select a file first');
      return;
    }
    const formData = new FormData();
    formData.append('document', selectedFile);
    formData.append('docType', docType);
    uploadDocMutation.mutate(formData);
  };

  const startEditing = () => {
    setEditForm({
      name: student?.name || '',
      dob: student?.dob ? student.dob.split('T')[0] : '',
      gender: student?.gender || '',
      mobile: student?.mobile || '',
      whatsapp: student?.whatsapp || '',
      email: student?.email || '',
      qualification: student?.qualification || '',
      institution: student?.institution || '',
      passingYear: student?.passingYear || '',
      address: {
        street: student?.address?.street || '',
        city: student?.address?.city || '',
        state: student?.address?.state || '',
        pincode: student?.address?.pincode || '',
      },
      parent: {
        name: student?.parent?.name || '',
        relation: student?.parent?.relation || '',
        mobile: student?.parent?.mobile || '',
      },
      emergencyContact: {
        name: student?.emergencyContact?.name || '',
        mobile: student?.emergencyContact?.mobile || '',
      },
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    updateMutation.mutate(editForm);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Student not found</p>
        <Link to="/admin/students" className="text-primary hover:underline mt-4 inline-block">Back to Students</Link>
      </div>
    );
  }

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';

  const visibleDocuments = (student.documents || []).filter(
    (doc) => !/^photo$/i.test((doc.docType || '').trim())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/admin/students" className="hover:text-foreground">Students</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{student.name}</span>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-xl font-bold relative group cursor-pointer overflow-hidden shadow-md"
                onClick={() => photoInputRef.current?.click()}
                title="Click to update photo"
              >
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                {student.photo ? (
                  <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  getInitials(student.name)
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-semibold">
                  {uploadPhotoMutation.isPending ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/40 border-t-white" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-xl font-bold">{student.name}</h1>
                  <Badge variant={statusColors[student.status] || 'secondary'}>{student.status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Student ID: <span className="font-mono text-primary">{student.studentId}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Batch: {student.batchId?.name || 'N/A'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Admission: {student.enrollmentDate ? new Date(student.enrollmentDate).toLocaleDateString() : 'N/A'}
                </p>
                {student.leadId && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Source:</span>
                    <Badge variant="secondary">{student.leadId.source || 'N/A'}</Badge>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Select value="" onChange={e => { if (e.target.value) statusMutation.mutate(e.target.value); }}
                className="w-36">
                <option value="">Status: {student.status}</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
                <option value="Dropped">Dropped</option>
              </Select>
              {!isEditing ? (
                <Button onClick={startEditing}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    <X className="w-4 h-4 mr-2" />Cancel
                  </Button>
                  <Button onClick={handleSave} disabled={updateMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {updateMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs>
        <TabsList>
          <TabsTrigger active={activeTab === 'profile'} onClick={() => setActiveTab('profile')}>Profile</TabsTrigger>
          <TabsTrigger active={activeTab === 'fees'} onClick={() => setActiveTab('fees')}>Fees</TabsTrigger>
          <TabsTrigger active={activeTab === 'attendance'} onClick={() => setActiveTab('attendance')}>Attendance</TabsTrigger>
          <TabsTrigger active={activeTab === 'batch'} onClick={() => setActiveTab('batch')}>Batch</TabsTrigger>
          <TabsTrigger active={activeTab === 'documents'} onClick={() => setActiveTab('documents')}>Documents</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <TabsContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Personal Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {isEditing ? (
                      <>
                        <div className="col-span-2">
                          <label className="text-xs text-muted-foreground">Full Name</label>
                          <Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Date of Birth</label>
                          <DatePicker value={editForm.dob} onChange={e => setEditForm(p => ({ ...p, dob: e.target.value }))} />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Gender</label>
                          <Select value={editForm.gender} onChange={e => setEditForm(p => ({ ...p, gender: e.target.value }))}>
                            <option value="">Select</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Mobile</label>
                          <Input value={editForm.mobile} onChange={e => setEditForm(p => ({ ...p, mobile: e.target.value }))} />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">WhatsApp</label>
                          <Input value={editForm.whatsapp} onChange={e => setEditForm(p => ({ ...p, whatsapp: e.target.value }))} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-xs text-muted-foreground">Email</label>
                          <Input type="email" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Full Name</p>
                          <p className="text-sm font-medium">{student.name}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Date of Birth</p>
                          <p className="text-sm font-medium">{student.dob ? new Date(student.dob).toLocaleDateString() : 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Gender</p>
                          <p className="text-sm font-medium">{student.gender || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Mobile</p>
                          <p className="text-sm font-medium">+91 {student.mobile}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">WhatsApp</p>
                          <p className="text-sm font-medium">{student.whatsapp ? `+91 ${student.whatsapp}` : 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Email</p>
                          <p className="text-sm font-medium">{student.email || 'N/A'}</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-primary" />
                    Education Background
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {isEditing ? (
                      <>
                        <div className="col-span-2">
                          <label className="text-xs text-muted-foreground">Qualification</label>
                          <Input value={editForm.qualification} onChange={e => setEditForm(p => ({ ...p, qualification: e.target.value }))} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-xs text-muted-foreground">Institution</label>
                          <Input value={editForm.institution} onChange={e => setEditForm(p => ({ ...p, institution: e.target.value }))} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-xs text-muted-foreground">Passing Year</label>
                          <Input value={editForm.passingYear} onChange={e => setEditForm(p => ({ ...p, passingYear: e.target.value }))} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Qualification</p>
                          <p className="text-sm font-medium">{student.qualification || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Institution</p>
                          <p className="text-sm font-medium">{student.institution || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Passing Year</p>
                          <p className="text-sm font-medium">{student.passingYear || 'N/A'}</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary" />
                    Address
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <div className="space-y-3">
                      <Input value={editForm.address.street} onChange={e => setEditForm(p => ({ ...p, address: { ...p.address, street: e.target.value } }))} placeholder="Street Address" />
                      <div className="grid grid-cols-3 gap-3">
                        <Input value={editForm.address.city} onChange={e => setEditForm(p => ({ ...p, address: { ...p.address, city: e.target.value } }))} placeholder="City" />
                        <Input value={editForm.address.state} onChange={e => setEditForm(p => ({ ...p, address: { ...p.address, state: e.target.value } }))} placeholder="State" />
                        <Input value={editForm.address.pincode} onChange={e => setEditForm(p => ({ ...p, address: { ...p.address, pincode: e.target.value } }))} placeholder="PIN" />
                      </div>
                    </div>
                  ) : student.address ? (
                    <div className="space-y-2">
                      {student.address.street && <p className="text-sm">{student.address.street}</p>}
                      <div className="flex gap-4">
                        {student.address.city && <p className="text-sm">{student.address.city}</p>}
                        {student.address.state && <p className="text-sm">{student.address.state}</p>}
                      </div>
                      {student.address.pincode && <p className="text-sm">PIN: {student.address.pincode}</p>}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No address provided</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Parent / Guardian
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <div className="space-y-3">
                      <Input value={editForm.parent.name} onChange={e => setEditForm(p => ({ ...p, parent: { ...p.parent, name: e.target.value } }))} placeholder="Parent Name" />
                      <div className="grid grid-cols-2 gap-3">
                        <Input value={editForm.parent.relation} onChange={e => setEditForm(p => ({ ...p, parent: { ...p.parent, relation: e.target.value } }))} placeholder="Relation" />
                        <Input value={editForm.parent.mobile} onChange={e => setEditForm(p => ({ ...p, parent: { ...p.parent, mobile: e.target.value } }))} placeholder="Mobile" />
                      </div>
                      <p className="text-xs font-medium text-muted-foreground mt-4">Emergency Contact</p>
                      <Input value={editForm.emergencyContact.name} onChange={e => setEditForm(p => ({ ...p, emergencyContact: { ...p.emergencyContact, name: e.target.value } }))} placeholder="Emergency Contact Name" />
                      <Input value={editForm.emergencyContact.mobile} onChange={e => setEditForm(p => ({ ...p, emergencyContact: { ...p.emergencyContact, mobile: e.target.value } }))} placeholder="Emergency Contact Mobile" />
                    </div>
                  ) : student.parent?.name ? (
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Name</p>
                          <p className="text-sm font-medium">{student.parent.name}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Relation</p>
                          <Badge variant="secondary">{student.parent.relation || 'N/A'}</Badge>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">Mobile</p>
                        <p className="text-sm font-medium">+91 {student.parent.mobile || 'N/A'}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No parent/guardian information</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        {/* Fees Tab */}
        {activeTab === 'fees' && (
          <TabsContent>
            {feeStructure && (
              <div className={`grid grid-cols-1 gap-4 mb-6 ${discount > 0 ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <IndianRupee className="w-4 h-4" /> Total Fee
                    </p>
                    <p className="text-xl font-bold">{formatCurrency(feeStructure.totalFee)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <IndianRupee className="w-4 h-4" /> Net Payable
                    </p>
                    <p className="text-xl font-bold">{formatCurrency(netPayable)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4 text-green-600" /> Paid
                    </p>
                    <p className="text-xl font-bold text-green-600">{formatCurrency(paidAmount)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 text-yellow-600" /> Pending
                    </p>
                    <p className="text-xl font-bold text-yellow-600">{formatCurrency(pendingAmount)}</p>
                  </CardContent>
                </Card>
                {(discount > 0) && (
                  <Card>
                    <CardContent className="p-5">
                      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <CheckCircle className="w-4 h-4 text-blue-600" /> Discount
                      </p>
                      <p className="text-xl font-bold text-blue-600">{formatCurrency(discount)}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
            {/* Active Extensions Banner & Next Installment Alert */}
            {(() => {
              const extendedList = student.installments?.filter(i => i.isExtended && i.status !== 'Paid' && i.status !== 'Waived') || [];
              const nextPending = student.installments?.find(i => i.status === 'Pending' || i.status === 'Overdue');
              return (
                <>
                  {extendedList.length > 0 && (
                    <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-violet-600/10 via-purple-500/8 to-indigo-600/10 dark:from-violet-950/60 dark:via-purple-950/50 dark:to-indigo-950/60 border border-violet-400/60 dark:border-violet-600/60 space-y-4 shadow-md">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-violet-950 dark:text-violet-100 font-extrabold text-sm tracking-wide">
                          <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-500 opacity-70"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-violet-600"></span>
                          </span>
                          <Clock className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                          <span>Fee Extension Notification — {extendedList.length} Installment{extendedList.length > 1 ? 's' : ''} Granted Extra Time</span>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-600 text-white shadow-sm">
                          Action Required
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {extendedList.map(ext => (
                          <div key={ext._id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800/70 shadow-sm text-xs space-y-2.5 transition-all hover:shadow-md hover:border-violet-300 dark:hover:border-violet-700">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-bold text-slate-900 dark:text-slate-100">Installment #{ext.installmentNumber}</span>
                              <span className="text-base font-extrabold text-violet-600 dark:text-violet-400">{formatCurrency(ext.amount)}</span>
                            </div>

                            <div className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/60 space-y-1.5">
                              <p className="text-slate-500 dark:text-slate-400 font-normal">
                                Original: <span className="line-through text-slate-400 dark:text-slate-600">{ext.originalDueDate ? new Date(ext.originalDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                              </p>
                              <div className="flex items-center gap-1.5 font-extrabold text-violet-900 dark:text-violet-200 text-xs">
                                <span className="text-violet-500">➔</span>
                                <span>New Due Date:</span>
                                <span className="bg-violet-600 text-white px-2 py-0.5 rounded-md font-bold shadow-xs">
                                  {new Date(ext.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </span>
                              </div>
                            </div>

                            {ext.extensionReason && (
                              <div className="border-l-2 border-violet-400 dark:border-violet-600 pl-2.5 text-slate-500 dark:text-slate-400 italic text-[11px]">
                                Reason: "{ext.extensionReason}"
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Next Installment Focus Box */}
                  {nextPending && (
                    <div className="mb-6 p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white border border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Next Upcoming Installment</span>
                          {nextPending.isExtended ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold bg-violet-600 text-white">
                              Extended Time Granted
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-700 text-slate-300">
                              Standard Schedule
                            </span>
                          )}
                        </div>
                        <p className="text-xl font-extrabold text-white mt-1">
                          Installment #{nextPending.installmentNumber} — <span className="text-emerald-400">{formatCurrency(nextPending.amount)}</span>
                        </p>
                        <p className="text-xs text-slate-300">
                          Due: <span className="font-bold text-white bg-slate-700/80 px-2 py-0.5 rounded border border-slate-600">{new Date(nextPending.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          {nextPending.isExtended && nextPending.originalDueDate && (
                            <span className="ml-2 text-violet-300 font-medium">(Originally: <span className="line-through text-slate-500">{new Date(nextPending.originalDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>)</span>
                          )}
                        </p>
                      </div>
                      <span className={`inline-flex items-center px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm ${
                        nextPending.status === 'Overdue'
                          ? 'bg-red-500 text-white'
                          : nextPending.isExtended
                          ? 'bg-violet-600 text-white'
                          : 'bg-blue-600 text-white'
                      }`}>
                        {nextPending.status === 'Overdue' ? '⚠ Overdue' : nextPending.isExtended ? '⏱ Extended & Pending' : '● Pending'}
                      </span>
                    </div>
                  )}
                </>
              );
            })()}

            {student.installments?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center justify-between">
                    <span>All Fee Installments</span>
                    <span className="text-xs font-normal text-muted-foreground">Total {student.installments.length} Installments</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {student.installments.map((inst) => {
                        const payment = feeData?.payments?.find((item) => String(item.installmentId) === String(inst._id));
                      return (
                        <div
                          key={inst._id}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all ${
                            inst.isExtended
                              ? 'border-amber-200/80 bg-amber-50/30 dark:bg-amber-950/10'
                              : inst.status === 'Waived'
                              ? 'border-border bg-green-50/40 opacity-70'
                              : 'border-border bg-surface'
                          }`}
                        >
                          <div className="space-y-1 mb-2 sm:mb-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-foreground">Installment #{inst.installmentNumber}</p>
                              {inst.isExtended && (
                                <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 dark:bg-amber-950/40 text-[10px]">
                                  Extended
                                </Badge>
                              )}
                              {inst.status === 'Pending' && (
                                <Badge variant="secondary" className="text-[10px]">Next Due</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Due Date: <span className="font-semibold text-foreground">{new Date(inst.dueDate).toLocaleDateString()}</span>
                              {inst.isExtended && inst.originalDueDate && (
                                <span className="ml-2 text-amber-600 dark:text-amber-400">
                                  (Original: <span className="line-through">{new Date(inst.originalDueDate).toLocaleDateString()}</span>)
                                </span>
                              )}
                            </p>
                            {inst.extensionReason && (
                              <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">
                                Note: "{inst.extensionReason}"
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-left sm:text-right">
                            <div>
                            {inst.status === 'Waived' ? (
                              <p className="text-sm font-semibold line-through text-muted-foreground">{formatCurrency(inst.amount)}</p>
                            ) : (
                              <p className="text-sm font-bold text-foreground">{formatCurrency(inst.status === 'Paid' ? (inst.paidAmount || inst.amount) : inst.amount)}</p>
                            )}
                            <Badge variant={inst.status === 'Paid' ? 'success' : inst.status === 'Overdue' ? 'destructive' : inst.status === 'Waived' ? 'secondary' : 'warning'}>
                              {inst.status === 'Waived' ? 'Discount' : inst.status}
                            </Badge>
                            </div>
                            {inst.status === 'Paid' && payment && (
                              <a
                                href={payment.receiptUrl?.includes('/image/upload/') && payment.receiptUrl.includes('/s--') ? payment.receiptUrl : `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/fees/payment/${payment._id}/receipt?token=${sessionStorage.getItem('token') || ''}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Button variant="outline" size="sm" title="Download Receipt">
                                  <Download className="w-3 h-3" />
                                </Button>
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-muted-foreground">No fee installments found for this student.</p>
                </CardContent>
              </Card>
            )}

          </TabsContent>
        )}

        {/* Attendance Tab */}
        {activeTab === 'attendance' && (
          <TabsContent>
            {/* Attendance Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted-foreground mb-1">Total Sessions</p>
                  <p className="text-xl font-bold">{attendanceSummary.totalSessions}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4 text-green-600" /> Present
                  </p>
                  <p className="text-xl font-bold text-green-600">{attendanceSummary.presentCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 text-red-600" /> Absent
                  </p>
                  <p className="text-xl font-bold text-red-600">{attendanceSummary.absentCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <Clock className="w-4 h-4 text-yellow-600" /> Late
                  </p>
                  <p className="text-xl font-bold text-yellow-600">{attendanceSummary.lateCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted-foreground mb-1">Attendance %</p>
                  <p className="text-xl font-bold">{attendanceSummary.percentage}%</p>
                </CardContent>
              </Card>
            </div>

            {/* Attendance Records Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Attendance Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                {attendanceCalendar.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-muted-foreground">No attendance records found.</p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Date</th>
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Day</th>
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Status</th>
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Batch</th>
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Faculty</th>
                          <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground/70 text-xs uppercase tracking-wider">Topic / Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceCalendar.map((record, idx) => (
                          <tr
                            key={`${record.date}-${idx}`}
                            className={`border-b border-border/50 transition-colors duration-200 ease-apple hover:bg-muted/30 ${record.status === 'Present' ? 'bg-green-50/40' :
                              record.status === 'Late' ? 'bg-yellow-50/40' :
                                record.status === 'Absent' ? 'bg-red-50/40' :
                                  'bg-white'
                              }`}
                          >
                            <td className="p-4 align-middle text-sm font-medium whitespace-nowrap">
                              {new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </td>
                            <td className="p-4 align-middle text-sm text-muted-foreground whitespace-nowrap">
                              {new Date(record.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                            </td>
                            <td className="p-4 align-middle whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.status === 'Present' ? 'bg-green-100 text-green-700' :
                                record.status === 'Late' ? 'bg-yellow-100 text-yellow-700' :
                                  record.status === 'Absent' ? 'bg-red-100 text-red-700' :
                                    'bg-gray-100 text-gray-700'
                                }`}>
                                {record.status}
                              </span>
                            </td>
                            <td className="p-4 align-middle text-sm text-muted-foreground truncate max-w-[160px]">
                              {record.batchName || '—'}
                            </td>
                            <td className="p-4 align-middle text-sm text-muted-foreground truncate max-w-[120px]">
                              {record.facultyName || '—'}
                            </td>
                            <td className="p-4 align-middle text-sm text-muted-foreground truncate max-w-[140px]">
                              {record.topic || record.notes || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Batch Tab */}
        {activeTab === 'batch' && (
          <TabsContent>
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col gap-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{student.batchId?.name || 'No Batch Assigned'}</h3>
                      {student.batchId && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Course</p>
                            <p className="text-sm font-medium">{student.batchId.courseId?.name || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Start Date</p>
                            <p className="text-sm font-medium">{student.batchId.startDate ? new Date(student.batchId.startDate).toLocaleDateString() : 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Status</p>
                            <Badge variant={student.batchId.status === 'Active' ? 'success' : 'secondary'}>{student.batchId.status}</Badge>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Mode</p>
                            <p className="text-sm font-medium">{student.batchId.mode || 'N/A'}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3 border-t border-border pt-5">
                    <div className="flex-1">
                      <label className="text-xs text-muted-foreground">Change Batch</label>
                      <Select
                        value={selectedBatchId || student.batchId?._id || ''}
                        onChange={e => setSelectedBatchId(e.target.value)}
                        disabled={batchesLoading}
                        className="mt-1"
                      >
                        <option value="">{batchesLoading ? 'Loading batches...' : 'Select a batch'}</option>
                        {availableBatches.map(batch => {
                          const isFull = batch.enrolledCount >= batch.maxCapacity;
                          const isUnavailable = ['Completed', 'Cancelled'].includes(batch.status);
                          const isCurrent = batch._id === student.batchId?._id;
                          return (
                            <option key={batch._id} value={batch._id} disabled={!isCurrent && (isFull || isUnavailable)}>
                              {batch.name} ({batch.enrolledCount}/{batch.maxCapacity}){isUnavailable ? ` - ${batch.status}` : isFull && !isCurrent ? ' - Full' : ''}
                            </option>
                          );
                        })}
                      </Select>
                    </div>
                    <Button
                      onClick={() => setShowBatchConfirm(true)}
                      disabled={!selectedBatchId || selectedBatchId === student.batchId?._id || batchMutation.isPending}
                    >
                      Change Batch
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
            <ConfirmDialog
              open={showBatchConfirm}
              onOpenChange={setShowBatchConfirm}
              title="Change student batch?"
              description="The student will be moved to the selected batch. Fees and payment records will remain unchanged."
              confirmLabel="Change Batch"
              variant="default"
              onConfirm={() => batchMutation.mutate(selectedBatchId)}
              loading={batchMutation.isPending}
            />
          </TabsContent>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <TabsContent>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs text-muted-foreground">
                    {visibleDocuments.length}/{MAX_DOCS} documents · PDF, PNG, JPG up to 5MB
                  </p>
                  <Button
                    onClick={() => setShowUploadModal(true)}
                    disabled={visibleDocuments.length >= MAX_DOCS}
                    className="gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    {visibleDocuments.length >= MAX_DOCS ? 'Limit Reached' : 'Upload Document'}
                  </Button>
                </div>

                {!visibleDocuments.length ? (
                  <div className="p-10 text-center">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-muted-foreground">No documents uploaded yet.</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">Upload ID proofs, certificates, and other documents.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleDocuments.map((d) => (
                      <div
                        key={d._id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-border/60 hover:bg-muted/30 transition-colors"
                      >
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                          {/\.(png|jpe?g|webp)(\?|$)/i.test(d.url || '') ? (
                            <img src={d.url} alt={docFileName(d)} className="w-full h-full object-cover" />
                          ) : (
                            <FileText className="w-4 h-4 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{docFileName(d)}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{d.docType}</Badge>
                            {d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : ''}
                          </p>
                        </div>
                        <a
                          href={d.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shadow-xs"
                          title="Open document in new tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-primary" />
                          <span>{/\.(png|jpe?g|webp)(\?|$)/i.test(d.url || '') ? 'View' : 'View PDF'}</span>
                        </a>
                        <button
                          onClick={() => setConfirmDeleteDoc(d)}
                          className="p-2 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            <ConfirmDialog
              open={!!confirmDeleteDoc}
              onOpenChange={(v) => !v && setConfirmDeleteDoc(null)}
              title="Delete document?"
              description={`"${confirmDeleteDoc ? docFileName(confirmDeleteDoc) : ''}" will be moved to deleted documents.`}
              confirmLabel="Delete"
              loading={deleteDocMutation.isPending}
              onConfirm={() => confirmDeleteDoc && deleteDocMutation.mutate(confirmDeleteDoc._id)}
            />

            {/* Upload Document Modal */}
            {createPortal(
              <AnimatePresence>
                {showUploadModal && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
                    onClick={() => closeUploadModal()}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 8 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal flex flex-col max-h-[90vh] overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between p-6 border-b border-border/30 shrink-0">
                        <h2 className="text-lg font-heading font-bold">Upload Document</h2>
                        <button onClick={() => closeUploadModal()} className="p-2 rounded-xl hover:bg-muted/50 transition-colors">
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                      <form onSubmit={handleUpload} className="p-6 space-y-4 overflow-y-auto">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium mb-1.5">Document Type</label>
                            <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
                              <option value="">Select type</option>
                              {DOC_TYPES.map((t) => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </Select>
                          </div>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            className="sr-only"
                            id="doc-upload-input"
                            onChange={handleFileChange}
                          />
                          <label
                            htmlFor="doc-upload-input"
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={handleDrop}
                            className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                              dragOver ? 'border-primary/60 bg-primary/5' : 'border-border/50 hover:border-primary/50 hover:bg-primary/5'
                            }`}
                          >
                            <Upload className="w-8 h-8 text-muted-foreground/50 mb-2" />
                            <p className="text-sm text-muted-foreground">Drag & drop or click to browse</p>
                            <p className="text-xs text-muted-foreground/60 mt-1">PDF, PNG, JPG · Max 5MB</p>
                          </label>
                          {selectedFile && (
                            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-5 h-5 text-green-600 shrink-0" />
                                <span className="text-sm font-medium text-green-800 truncate">{selectedFile.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                                className="text-green-600 hover:text-green-800 shrink-0"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
                          <Button type="button" variant="outline" onClick={() => closeUploadModal()}>Cancel</Button>
                          <Button type="submit" disabled={uploadDocMutation.isPending || !selectedFile}>
                            {uploadDocMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              'Upload Document'
                            )}
                          </Button>
                        </div>
                      </form>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
