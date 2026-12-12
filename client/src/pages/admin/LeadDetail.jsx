import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone, Mail, MessageSquare, Calendar, Edit,
  Share2, UserPlus, Clock, CheckCircle, X,
  ChevronDown, AlertTriangle
} from 'lucide-react';
import api, { getErrorMessage } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import toast from 'react-hot-toast';

const statusColors = {
  New: 'new',
  Contacted: 'contacted',
  'Follow-up Pending': 'pending',
  'Demo Scheduled': 'demo',
  'Demo Attended': 'orange',
  Interested: 'info',
  'Not Interested': 'destructive',
};

const statusList = ['New', 'Contacted', 'Follow-up Pending', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested'];

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('activity');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpAction, setFollowUpAction] = useState('Call Back');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [editLead, setEditLead] = useState({});
  const [convertData, setConvertData] = useState({ courseId: '', batchId: '', totalFee: '', netPayable: '', installments: '1', discount: '', discountReason: '', email: '' });
  const [demoData, setDemoData] = useState({ scheduledDate: '', scheduledTime: '', mode: 'Online' });

  const { data: coursesData } = useQuery({
    queryKey: ['courses-all'],
    queryFn: () => api.get('/courses').then(r => r.data),
  });
  const { data: batchesData } = useQuery({
    queryKey: ['batches-all'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });
  const courses = useMemo(() => coursesData || [], [coursesData]);
  const batches = useMemo(() => batchesData || [], [batchesData]);

  const filteredBatches = useMemo(() => {
    if (!convertData.courseId) return [];
    return batches.filter(b => b.courseId?._id === convertData.courseId && b.status !== 'Cancelled');
  }, [batches, convertData.courseId]);

  const selectedCourse = useMemo(() => courses.find(c => c._id === convertData.courseId), [courses, convertData.courseId]);

  const handleCourseChange = (courseId) => {
    const course = courses.find(c => c._id === courseId);
    setConvertData(p => ({
      ...p,
      courseId,
      batchId: '',
      totalFee: course?.totalFee?.toString() || '',
      netPayable: course?.totalFee?.toString() || '',
      discount: '',
    }));
  };

  const handleDiscountChange = (discount) => {
    const totalFee = parseFloat(convertData.totalFee) || 0;
    const discountVal = parseFloat(discount) || 0;
    setConvertData(p => ({
      ...p,
      discount,
      netPayable: (totalFee - discountVal).toString(),
    }));
  };

  const installmentPlan = useMemo(() => {
    const count = parseInt(convertData.installments) || 1;
    const net = parseFloat(convertData.netPayable) || 0;
    if (count < 1 || net < 1) return [];
    const perInstallment = Math.ceil(net / count);
    const plan = [];
    const today = new Date();
    for (let i = 0; i < count; i++) {
      const dueDate = new Date(today);
      dueDate.setMonth(dueDate.getMonth() + i);
      plan.push({
        installmentNumber: i + 1,
        amount: i === count - 1 ? net - perInstallment * (count - 1) : perInstallment,
        dueDate: dueDate.toISOString(),
      });
    }
    return plan;
  }, [convertData.installments, convertData.netPayable]);

  const { data: lead, isLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn: () => api.get(`/leads/${id}`).then(r => r.data),
  });

  const updateLeadMutation = useMutation({
    mutationFn: (data) => api.put(`/leads/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead updated successfully');
      setShowEditModal(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const addFollowUpMutation = useMutation({
    mutationFn: (data) => api.post(`/leads/${id}/followup`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      toast.success('Follow-up added successfully');
      setFollowUpNotes('');
      setFollowUpDate('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const scheduleDemoMutation = useMutation({
    mutationFn: (data) => api.post(`/leads/${id}/demo`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      toast.success('Demo scheduled successfully');
      setShowDemoModal(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (newStatus) => api.put(`/leads/${id}`, { status: newStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      toast.success('Status updated');
      setShowStatusModal(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const convertMutation = useMutation({
    mutationFn: (data) => api.post(`/leads/${id}/convert`, data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      toast.success('Lead converted to student successfully');
      setShowConvertModal(false);
      navigate(`/admin/students/${res.data?.student?._id || ''}`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleFollowUp = (e) => {
    e.preventDefault();
    if (!followUpNotes || !followUpDate) {
      toast.error('Please fill in all fields');
      return;
    }
    addFollowUpMutation.mutate({ date: new Date(followUpDate).toISOString(), notes: followUpNotes, nextAction: followUpAction });
  };

  const handleEditLead = (e) => {
    e.preventDefault();

    const payload = {};
    Object.entries(editLead).forEach(([key, rawValue]) => {
      const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
      if (value !== undefined) payload[key] = value;
    });

    if (!payload.name || !payload.mobile) {
      toast.error('Name and mobile are required');
      return;
    }

    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    updateLeadMutation.mutate(payload);
  };

  const handleScheduleDemo = (e) => {
    e.preventDefault();
    if (!demoData.scheduledDate) {
      toast.error('Please select a date');
      return;
    }
    scheduleDemoMutation.mutate(demoData);
  };

  const handleConvert = (e) => {
    e.preventDefault();
    if (!convertData.courseId || !convertData.batchId || !convertData.totalFee || !convertData.netPayable) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (installmentPlan.length === 0) {
      toast.error('Invalid installment plan');
      return;
    }
    const installmentTotal = installmentPlan.reduce((sum, inst) => sum + inst.amount, 0);
    if (Math.abs(installmentTotal - parseFloat(convertData.netPayable)) > 1) {
      toast.error('Installment amounts must equal net payable');
      return;
    }
    convertMutation.mutate({
      email: convertData.email || undefined,
      courseId: convertData.courseId,
      batchId: convertData.batchId,
      totalFee: parseFloat(convertData.totalFee),
      netPayable: parseFloat(convertData.netPayable),
      discount: parseFloat(convertData.discount) || 0,
      discountReason: convertData.discountReason || undefined,
      installmentPlan,
    });
  };

  const openConvertModal = () => {
    const course = courses.find(c => c._id === lead?.courseInterested?._id);
    setConvertData({
      courseId: lead?.courseInterested?._id || '',
      batchId: '',
      totalFee: course?.totalFee?.toString() || '',
      netPayable: course?.totalFee?.toString() || '',
      installments: '1',
      discount: '',
      discountReason: '',
      email: lead?.email || '',
    });
    setShowConvertModal(true);
  };

  const openEditModal = () => {
    setEditLead({
      name: lead?.name || '',
      mobile: lead?.mobile || '',
      email: lead?.email || '',
      whatsapp: lead?.whatsapp || '',
      gender: lead?.gender || '',
      education: lead?.education || '',
      city: lead?.city || '',
      source: lead?.source || 'Website',
      status: lead?.status || 'New',
      courseInterested: lead?.courseInterested?._id || '',
      assignedCounselor: lead?.assignedCounselor || '',
      notes: lead?.notes || '',
    });
    setShowEditModal(true);
  };

  useEffect(() => {
    if (showEditModal || showStatusModal || showDemoModal || showConvertModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showEditModal, showStatusModal, showDemoModal, showConvertModal]);

  const initials = lead?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Lead not found</p>
        <Link to="/admin/crm" className="text-primary hover:underline mt-4 inline-block">Back to CRM</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/admin/crm" className="hover:text-foreground">Inquiries</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{lead.name}</span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inquiry Detail</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => {
            navigator.clipboard.writeText(window.location.href).then(() => toast.success('Link copied to clipboard')).catch(() => toast.error('Failed to copy'));
          }}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button onClick={openEditModal}>
            <Edit className="w-4 h-4 mr-2" />
            Edit Lead
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                  {initials}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{lead.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    Registered {new Date(lead.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="text-sm font-medium">+91 {lead.mobile}</p>
                  </div>
                </div>
                {lead.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm font-medium">{lead.email}</p>
                    </div>
                  </div>
                )}
                {lead.whatsapp && (
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">WhatsApp</p>
                      <p className="text-sm font-medium">+91 {lead.whatsapp}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mt-6">
                <Badge variant="secondary">{lead.source}</Badge>
                {lead.courseInterested && (
                  <Badge variant="info">{lead.courseInterested.name}</Badge>
                )}
                <Badge variant={statusColors[lead.status] || 'secondary'}>{lead.status}</Badge>
              </div>

              <div className="mt-6 space-y-3">
                <Button className="w-full" variant="outline" onClick={() => { setShowDemoModal(true); setActiveTab('followup'); }}>
                  <Calendar className="w-5 h-5 mr-2" />
                  Schedule Demo
                </Button>
                <Button className="w-full" onClick={openConvertModal} disabled={lead.isConverted}>
                  <UserPlus className="w-5 h-5 mr-2" />
                  {lead.isConverted ? 'Already Converted' : 'Convert to Student'}
                </Button>
                <Button className="w-full" variant="secondary" onClick={() => setShowStatusModal(true)}>
                  <ChevronDown className="w-5 h-5 mr-2" />
                  Change Status ({lead.status})
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lead.notes || `${lead.name} is a potential student interested in ${lead.courseInterested?.name || 'our courses'}. Lead source: ${lead.source}. Status: ${lead.status}.`}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="flex border-b border-border">
            <button
              onClick={() => setActiveTab('activity')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'activity'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
            >
              Activity Log
            </button>
            <button
              onClick={() => setActiveTab('followup')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'followup'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
            >
              Schedule Demo / Follow-up
            </button>
          </div>

          {activeTab === 'activity' && (
            <Card>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {lead.followUps?.length > 0 ? (
                    lead.followUps.slice().reverse().map((fu, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="w-3 h-3 rounded-full bg-primary mt-1.5 shrink-0" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-sm">{fu.nextAction || 'Follow-up'}</h4>
                            <span className="text-xs text-muted-foreground">
                              {new Date(fu.date).toLocaleDateString()} • {new Date(fu.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className="p-3 bg-surface rounded-lg">
                            <p className="text-sm text-muted-foreground">"{fu.notes}"</p>
                          </div>
                          {fu.conductedBy && (
                            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                              <span className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] text-primary font-semibold">
                                {fu.conductedBy[0]}
                              </span>
                              Counselor: {fu.conductedBy}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No activity recorded yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'followup' && (
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm">+</span>
                  Add New Follow-up Action
                </h3>
                <form onSubmit={handleFollowUp} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Interaction Notes</label>
                    <Textarea
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="Enter detailed notes about the conversation..."
                      rows={4}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Next Follow-up Date</label>
                      <DatePicker value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Action Type</label>
                      <Select value={followUpAction} onChange={(e) => setFollowUpAction(e.target.value)}>
                        <option value="Call Back">Call Back</option>
                        <option value="Follow-up">Follow-up</option>
                        <option value="Demo">Demo</option>
                        <option value="Interested">Interested</option>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={() => { setFollowUpNotes(''); setFollowUpDate(''); }}>
                      Discard
                    </Button>
                    <Button type="submit" disabled={addFollowUpMutation.isPending}>
                      {addFollowUpMutation.isPending ? 'Saving...' : 'Save Interaction'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {createPortal(
        <AnimatePresence>
          {showEditModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowEditModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-2xl mx-4 shadow-modal flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
                  <h2 className="text-lg font-bold">Edit Lead</h2>
                  <button onClick={() => setShowEditModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleEditLead} className="p-6 space-y-4 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Full Name</label>
                      <Input value={editLead.name} onChange={e => setEditLead(p => ({ ...p, name: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Mobile</label>
                      <Input value={editLead.mobile} onChange={e => setEditLead(p => ({ ...p, mobile: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="text-sm font-medium">WhatsApp</label>
                      <Input value={editLead.whatsapp} onChange={e => setEditLead(p => ({ ...p, whatsapp: e.target.value }))} placeholder="Same as mobile if blank" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Email</label>
                      <Input type="email" value={editLead.email} onChange={e => setEditLead(p => ({ ...p, email: e.target.value }))} placeholder="name@example.com" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Gender</label>
                      <Select value={editLead.gender} onChange={e => setEditLead(p => ({ ...p, gender: e.target.value }))}>
                        <option value="">Not specified</option>
                        {['Male', 'Female', 'Other'].map(g => <option key={g} value={g}>{g}</option>)}
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Education</label>
                      <Input value={editLead.education} onChange={e => setEditLead(p => ({ ...p, education: e.target.value }))} placeholder="e.g. B.Com" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">City</label>
                      <Input value={editLead.city} onChange={e => setEditLead(p => ({ ...p, city: e.target.value }))} placeholder="e.g. Mumbai" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Source</label>
                      <Select value={editLead.source} onChange={e => setEditLead(p => ({ ...p, source: e.target.value }))}>
                        {['Website', 'Walk-In', 'WhatsApp', 'Facebook', 'Instagram', 'Google Ads', 'Referral', 'JustDial', 'Other'].map(s =>
                          <option key={s} value={s}>{s}</option>
                        )}
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Status</label>
                      <Select value={editLead.status} onChange={e => setEditLead(p => ({ ...p, status: e.target.value }))}>
                        {statusList.includes(editLead.status) || !editLead.status
                          ? statusList.map(s => <option key={s} value={s}>{s}</option>)
                          : [editLead.status, ...statusList].map(s => <option key={s} value={s}>{s}</option>)}
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Course Interested</label>
                      <Select value={editLead.courseInterested} onChange={e => setEditLead(p => ({ ...p, courseInterested: e.target.value }))}>
                        <option value="">Select course</option>
                        {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Assigned Counselor</label>
                      <Input value={editLead.assignedCounselor} onChange={e => setEditLead(p => ({ ...p, assignedCounselor: e.target.value }))} placeholder="Counselor name" />
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Notes</label>
                      <textarea value={editLead.notes} onChange={e => setEditLead(p => ({ ...p, notes: e.target.value }))}
                        className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" rows={3} />
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={updateLeadMutation.isPending}>
                      {updateLeadMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Change Status Modal */}
      {createPortal(
        <AnimatePresence>
          {showStatusModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowStatusModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <h2 className="text-lg font-bold">Change Status</h2>
                  <button onClick={() => setShowStatusModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 space-y-3">
                  <div className="text-sm text-muted-foreground mb-4">Current status: <Badge variant={statusColors[lead.status]}>{lead.status}</Badge></div>
                  {statusList.map(status => (
                    <button
                      key={status}
                      onClick={() => updateStatusMutation.mutate(status)}
                      disabled={status === lead.status || updateStatusMutation.isPending}
                      className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${status === lead.status
                        ? 'bg-primary/10 text-primary cursor-not-allowed'
                        : 'hover:bg-muted text-foreground hover:border-primary/20 border border-transparent'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{status}</span>
                        {status === lead.status && <CheckCircle className="w-4 h-4" />}
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Schedule Demo Modal */}
      {createPortal(
        <AnimatePresence>
          {showDemoModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowDemoModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <h2 className="text-lg font-bold">Schedule Demo</h2>
                  <button onClick={() => setShowDemoModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleScheduleDemo} className="p-6 space-y-4">
                  <div>
                    <label className="text-sm font-medium">Demo Date *</label>
                    <DatePicker value={demoData.scheduledDate} onChange={e => setDemoData(p => ({ ...p, scheduledDate: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Demo Time</label>
                    <Input type="time" value={demoData.scheduledTime} onChange={e => setDemoData(p => ({ ...p, scheduledTime: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Mode</label>
                    <Select value={demoData.mode} onChange={e => setDemoData(p => ({ ...p, mode: e.target.value }))}>
                      <option value="Online">Online</option>
                      <option value="In-Person">In-Person</option>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowDemoModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={scheduleDemoMutation.isPending}>
                      {scheduleDemoMutation.isPending ? 'Scheduling...' : 'Schedule Demo'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Convert to Student Modal */}
      {createPortal(
        <AnimatePresence>
          {showConvertModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowConvertModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal flex flex-col max-h-[90vh] overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
                  <h2 className="text-lg font-bold">Convert to Student</h2>
                  <button onClick={() => setShowConvertModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleConvert} className="p-6 space-y-4 overflow-y-auto">
                  {/* Student Info (read-only) */}
                  <div className="p-4 rounded-xl bg-surface">
                    <p className="text-sm font-medium">{lead.name}</p>
                    <p className="text-xs text-muted-foreground">+91 {lead.mobile}</p>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="text-sm font-medium">Email *</label>
                    <Input type="email" value={convertData.email} onChange={e => setConvertData(p => ({ ...p, email: e.target.value }))} placeholder={lead.email || 'Enter student email'} required={!lead.email} />
                    {!lead.email && <p className="text-xs text-orange-600 mt-1">Lead has no email — provide one for student login</p>}
                  </div>

                  {/* Course & Batch */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Course *</label>
                      <Select value={convertData.courseId} onChange={e => handleCourseChange(e.target.value)} required>
                        <option value="">Select course</option>
                        {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Batch *</label>
                      <Select value={convertData.batchId} onChange={e => setConvertData(p => ({ ...p, batchId: e.target.value }))} required disabled={!convertData.courseId}>
                        <option value="">{convertData.courseId ? 'Select batch' : 'Select course first'}</option>
                        {filteredBatches.map(b => (
                          <option key={b._id} value={b._id}>{b.name} ({b.enrolledCount || 0}/{b.maxCapacity} seats)</option>
                        ))}
                      </Select>
                      {convertData.courseId && filteredBatches.length === 0 && (
                        <p className="text-xs text-orange-600 mt-1">No active batches for this course</p>
                      )}
                    </div>
                  </div>

                  {/* Fee Details */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Total Fee (₹) *</label>
                      <Input type="number" value={convertData.totalFee} onChange={e => setConvertData(p => ({ ...p, totalFee: e.target.value, netPayable: (parseFloat(e.target.value) - parseFloat(convertData.discount || 0)).toString() }))} required />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Discount (₹)</label>
                      <Input type="number" min="0" value={convertData.discount} onChange={e => handleDiscountChange(e.target.value)} placeholder="0" />
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Net Payable (₹) *</label>
                      <Input type="number" value={convertData.netPayable} required className="bg-muted/50 cursor-not-allowed" readOnly />
                    </div>
                  </div>

                  {/* Installments */}
                  <div>
                    <label className="text-sm font-medium">Number of Installments</label>
                    <Input type="number" min="1" value={convertData.installments} onChange={e => setConvertData(p => ({ ...p, installments: e.target.value }))} className="appearance-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                  </div>

                  {/* Installment Preview */}
                  {installmentPlan.length > 0 && (() => {
                    const count = installmentPlan.length;
                    const perMonth = installmentPlan[0].amount;
                    const total = parseFloat(convertData.netPayable) || 0;
                    return (
                      <div className="p-3 rounded-lg bg-surface border border-border">
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Installment Plan</p>
                        <p className="text-sm font-medium">{count} × ₹{perMonth.toLocaleString('en-IN')} per month <span className="text-muted-foreground font-normal">(Total: ₹{total.toLocaleString('en-IN')})</span></p>
                      </div>
                    );
                  })()}

                  {/* First Payment Warning */}
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">First installment must be paid within 5 days</p>
                      <p className="text-xs text-amber-600 mt-0.5">Student portal access will be activated after first payment confirmation.</p>
                    </div>
                  </div>

                  {/* Login Credentials Info */}
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <p className="text-sm font-medium text-blue-800">Student Login Credentials</p>
                    <p className="text-xs text-blue-600 mt-0.5">Email: student's email | Password: <strong>studentname@123</strong></p>
                    <p className="text-xs text-blue-600">Student should change password on first login.</p>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowConvertModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={convertMutation.isPending}>
                      {convertMutation.isPending ? 'Converting...' : 'Confirm Conversion'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
