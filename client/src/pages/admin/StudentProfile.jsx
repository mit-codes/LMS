import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit, MapPin, GraduationCap, Users, X, Save, Calendar, FileText, Clock, IndianRupee, CheckCircle, AlertCircle, BookOpen } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import toast from 'react-hot-toast';

const statusColors = {
  Active: 'success',
  'On Hold': 'warning',
  Completed: 'info',
  Dropped: 'destructive',
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function StudentProfile() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [activeTab, setActiveTab] = useState('profile');

  const { data: student, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: () => api.get(`/students/${id}`).then(r => r.data),
  });

  // Fetch fee data for summary
  const { data: feeData } = useQuery({
    queryKey: ['student-fees', id],
    queryFn: () => api.get(`/fees/student/${id}`).then(r => r.data),
    enabled: !!id,
  });

  const feeStructure = feeData?.feeStructure;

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
      toast.success('Status updated');
    },
    onError: (err) => toast.error(err.message),
  });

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
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-xl font-bold">
                {getInitials(student.name)}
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
              <div className={`grid grid-cols-1 gap-4 mb-6 ${feeStructure.discount > 0 ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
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
                    <p className="text-xl font-bold">{formatCurrency(feeStructure.netPayable)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4 text-green-600" /> Paid
                    </p>
                    <p className="text-xl font-bold text-green-600">{formatCurrency(feeStructure.amountPaid)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 text-yellow-600" /> Pending
                    </p>
                    <p className="text-xl font-bold text-yellow-600">{formatCurrency(feeStructure.amountPending)}</p>
                  </CardContent>
                </Card>
                {(feeStructure.discount > 0) && (
                  <Card>
                    <CardContent className="p-5">
                      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <CheckCircle className="w-4 h-4 text-blue-600" /> Discount
                      </p>
                      <p className="text-xl font-bold text-blue-600">{formatCurrency(feeStructure.discount)}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
            {student.installments?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Fee Installments</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {student.installments.map((inst) => (
                      <div key={inst._id} className={`flex items-center justify-between p-3 rounded-lg border border-border ${inst.status === 'Waived' ? 'bg-green-50/40 opacity-70' : ''}`}>
                        <div>
                          <p className="text-sm font-medium">Installment #{inst.installmentNumber}</p>
                          <p className="text-xs text-muted-foreground">Due: {new Date(inst.dueDate).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          {inst.status === 'Waived' ? (
                            <p className="text-sm font-semibold line-through text-muted-foreground">{formatCurrency(inst.amount)}</p>
                          ) : (
                            <p className="text-sm font-semibold">{formatCurrency(inst.status === 'Paid' ? (inst.paidAmount || inst.amount) : inst.amount)}</p>
                          )}
                          <Badge variant={inst.status === 'Paid' ? 'success' : inst.status === 'Overdue' ? 'destructive' : inst.status === 'Waived' ? 'secondary' : 'warning'}>
                            {inst.status === 'Waived' ? 'Discount' : inst.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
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
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <TabsContent>
            <Card>
              <CardContent className="p-12 text-center">
                <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">No documents uploaded yet.</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Upload ID proofs, certificates, and other documents.</p>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
