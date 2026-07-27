import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search, Plus, Filter, ChevronLeft, ChevronRight,
  LayoutGrid, List, Eye, X, Calendar, Upload, Download, FileSpreadsheet, XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api, { getErrorMessage } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import toast from 'react-hot-toast';

const statusOrder = [
  'New', 'Contacted', 'Follow-up Pending', 'Demo Scheduled',
  'Demo Attended', 'Interested', 'Not Interested', 'Converted'
];

const statusColors = {
  New: 'new',
  Contacted: 'contacted',
  'Follow-up Pending': 'pending',
  'Demo Scheduled': 'demo',
  'Demo Attended': 'orange',
  Interested: 'info',
  'Not Interested': 'destructive',
  Converted: 'converted',
};

const sourceIcons = {
  Website: '🌐',
  'Walk-In': '🚶',
  WhatsApp: '💬',
  Facebook: '📘',
  Instagram: '📷',
  'Google Ads': '📢',
  Referral: '🤝',
  JustDial: '📞',
  Other: '📋',
};

const getStatusColor = (status) => {
  const colors = {
    'New': { color: 'bg-blue-500', light: 'bg-blue-50' },
    'Contacted': { color: 'bg-purple-500', light: 'bg-purple-50' },
    'Follow-up Pending': { color: 'bg-amber-500', light: 'bg-amber-50' },
    'Demo Scheduled': { color: 'bg-indigo-500', light: 'bg-indigo-50' },
    'Demo Attended': { color: 'bg-teal-500', light: 'bg-teal-50' },
    'Interested': { color: 'bg-green-500', light: 'bg-green-50' },
    'Not Interested': { color: 'bg-red-400', light: 'bg-red-50' },
    'Converted': { color: 'bg-emerald-600', light: 'bg-emerald-50' },
  };
  return colors[status] || { color: 'bg-gray-500', light: 'bg-gray-50' };
};

export default function CRMInquiries() {
  const [view, setView] = useState('list');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({ search: '', status: '', source: '', course: '' });
  const [page, setPage] = useState(1);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [newLead, setNewLead] = useState({ name: '', mobile: '', email: '', whatsapp: '', source: 'Website', courseInterested: '', notes: '' });
  const queryClient = useQueryClient();

  const closeNewLeadModal = () => {
    setShowNewLeadModal(false);
    setNewLead({ name: '', mobile: '', email: '', whatsapp: '', source: 'Website', courseInterested: '', notes: '' });
  };

  const closeImportModal = () => {
    setShowImportModal(false);
    setImportFile(null);
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ search: searchInput, status: statusFilter, source: sourceFilter, course: courseFilter });
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setSourceFilter('');
    setCourseFilter('');
    setAppliedFilters({ search: '', status: '', source: '', course: '' });
    setPage(1);
  };

  const { data: coursesData } = useQuery({
    queryKey: ['courses-list'],
    queryFn: () => api.get('/courses').then(r => r.data),
  });
  const courses = coursesData || [];

  const createLeadMutation = useMutation({
    mutationFn: (leadData) => api.post('/leads', leadData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead created successfully');
      setShowNewLeadModal(false);
      setNewLead({ name: '', mobile: '', email: '', whatsapp: '', source: 'Website', courseInterested: '', notes: '' });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const importLeadsMutation = useMutation({
    mutationFn: ({ formData, endpoint }) => api.post(endpoint, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Leads imported successfully');
      closeImportModal();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleCreateLead = (e) => {
    e.preventDefault();
    if (!newLead.name || !newLead.mobile || !newLead.email || !newLead.source) {
      toast.error('Name, mobile, email, and source are required');
      return;
    }
    createLeadMutation.mutate(newLead);
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImportFile(file);
    }
  };

  const handleImportLeads = (e) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Please select a CSV/Excel file');
      return;
    }
    const formData = new FormData();
    formData.append('file', importFile);

    const isExcel = importFile.name.endsWith('.xlsx') || importFile.name.endsWith('.xls');
    const endpoint = isExcel ? '/leads/import-excel' : '/leads/import';

    importLeadsMutation.mutate({ formData, endpoint });
  };

  const downloadTemplate = () => {
    const headers = ['name', 'mobile', 'whatsapp', 'email', 'gender', 'education', 'city', 'courseInterested', 'source', 'status', 'assignedCounselor', 'notes'];
    const sampleRow = ['John Doe', '9876543210', '9876543210', 'john@example.com', 'Male', 'B.Tech', 'Mumbai', '', 'Website', 'New', '', ''];
    const csv = [headers.join(','), sampleRow.join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leads-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['leads', appliedFilters.search, appliedFilters.status, appliedFilters.source, appliedFilters.course, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (appliedFilters.search) params.set('search', appliedFilters.search);
      if (appliedFilters.status) params.set('status', appliedFilters.status);
      if (appliedFilters.source) params.set('source', appliedFilters.source);
      if (appliedFilters.course) params.set('courseInterested', appliedFilters.course);
      params.set('page', page);
      params.set('limit', 10);
      return api.get(`/leads?${params}`).then(r => r);
    },
  });

  const leads = data?.data || [];
  const pagination = data?.pagination || {};

  const groupedLeads = leads.reduce((acc, lead) => {
    const dateKey = new Date(lead.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric' });
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(lead);
    return acc;
  }, {});

  const groupedLeadRows = Object.entries(groupedLeads).flatMap(([date, dateLeads]) => [
    { type: 'header', date },
    ...dateLeads.map(lead => ({ type: 'row', lead })),
  ]);

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  const getAvatarColor = (name) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500', 'bg-teal-500'];
    return colors[name?.charCodeAt(0) % colors.length || 0];
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Inquiry & CRM Pipeline</h1>
          <p className="text-sm text-muted-foreground/60">Manage and track potential students through your admissions funnel.</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="overflow-hidden">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <Input
                type="text"
                placeholder="Search by name, phone..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-9 pl-10"
              />
            </div>
            <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">Course: All</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="">Source: All</option>
              <option value="Website">Website</option>
              <option value="Walk-In">Walk-In</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Facebook">Facebook</option>
              <option value="Instagram">Instagram</option>
              <option value="Google Ads">Google Ads</option>
              <option value="Referral">Referral</option>
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Status: All</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Follow-up Pending">Follow-up</option>
              <option value="Demo Scheduled">Demo Scheduled</option>
              <option value="Demo Attended">Demo Attended</option>
              <option value="Interested">Interested</option>
              <option value="Not Interested">Not Interested</option>
              <option value="Converted">Converted</option>
            </Select>
            <Button variant="default" size="sm" onClick={handleApplyFilters}>
              <Filter className="w-4 h-4 mr-1" /> Apply
            </Button>
            <Button variant="outline" size="sm" onClick={handleClearFilters}>
              <XCircle className="w-4 h-4 mr-1" /> Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* View Toggle + New Inquiry */}
      <div className="flex items-center justify-between">
        <div className="flex bg-muted/40 rounded-xl p-1">
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${view === 'list' ? 'bg-white text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <List className="w-4 h-4" /> List View
          </button>
          <button
            onClick={() => setView('kanban')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${view === 'kanban' ? 'bg-white text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <LayoutGrid className="w-4 h-4" /> Kanban View
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowImportModal(true)}>
            <Upload className="w-4 h-4 mr-2" /> Import
          </Button>
          <Button onClick={() => setShowNewLeadModal(true)}>
            <Plus className="w-4 h-4 mr-2" /> New Inquiry
          </Button>
        </div>
      </div>

      {/* List View */}
      {view === 'list' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-0">
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Name</th>
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Contact</th>
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Course</th>
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Source</th>
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Status</th>
                  <th className="text-left p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Created</th>
                  <th className="text-right p-4 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan="7" className="p-2">
                        <Skeleton className="h-10 w-full rounded-lg" />
                      </td>
                    </tr>
                  ))
                ) : leads.length === 0 ? (
                  <tr><td colSpan="7" className="p-8 text-center text-muted-foreground/60">No leads found</td></tr>
                ) : groupedLeadRows.map((item, idx) =>
                  item.type === 'header' ? (
                    <tr key={`header-${item.date}`}>
                      <td colSpan="7" className="px-4 pt-4 pb-2">
                        <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {item.date}
                        </h3>
                      </td>
                    </tr>
                  ) : (
                    <tr key={item.lead._id} className="border-b border-border/30 hover:bg-muted/20 transition-colors duration-200">
                      <td className="p-4">
                        <Link to={`/admin/crm/${item.lead._id}`} className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full ${getAvatarColor(item.lead.name)} flex items-center justify-center text-white text-xs font-semibold`}>
                            {getInitials(item.lead.name)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{item.lead.name}</p>
                            <p className="text-[11px] text-muted-foreground/55">#{item.lead._id?.slice(-4)}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="p-4">
                        <p className="text-sm">{item.lead.mobile}</p>
                        {item.lead.email && <p className="text-[11px] text-muted-foreground/55">{item.lead.email}</p>}
                      </td>
                      <td className="p-4 text-sm">{item.lead.courseInterested?.name || 'N/A'}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">{sourceIcons[item.lead.source] || '📋'}</span>
                          <span className="text-sm">{item.lead.source}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant={statusColors[item.lead.status] || 'secondary'}>{item.lead.status}</Badge>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground/60">
                        {new Date(item.lead.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <Link to={`/admin/crm/${item.lead._id}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                          <Eye className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-border/30">
              <p className="text-sm text-muted-foreground/60">
                Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, pagination.total)} of {pagination.total}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(pagination.pages, 3) }, (_, i) => i + 1).map((p) => (
                  <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm" onClick={() => setPage(p)}>
                    {p}
                  </Button>
                ))}
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Kanban View */}
      {view === 'kanban' && (
        <div className="pb-2 rounded-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-1">
            {statusOrder.map((status) => {
              const statusLeads = leads.filter(l => l.status === status);
              const count = statusLeads.length;
              const { color, light } = getStatusColor(status);
              return (
                <div key={status} className="flex-1 min-w-0 flex flex-col max-h-[calc(100vh-280px)]">
                  {/* Column header */}
                  <div className={`flex items-center justify-between mb-2.5 px-3 py-2 rounded-t-xl ${light}`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
                      <h3 className="font-semibold text-sm text-foreground truncate">{status}</h3>
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground/70 bg-white/80 rounded-full px-2.5 py-0.5 shadow-sm">
                      {count}
                    </span>
                  </div>
                  {/* Column body — scrollable */}
                  <div className="flex-1 flex flex-col gap-3 rounded-b-xl bg-muted/20 p-2 overflow-y-auto scrollbar-none min-h-[120px]">
                    {statusLeads.map((lead) => (
                      <Link to={lead.isConverted ? `/admin/students/${lead.convertedStudentId}` : `/admin/crm/${lead._id}`} key={lead._id}>
                        <Card hover className="cursor-pointer border border-border/40 shadow-sm hover:shadow-md transition-shadow">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-2.5 mb-2">
                              <div className={`w-8 h-8 rounded-full ${getAvatarColor(lead.name)} flex items-center justify-center text-white text-xs font-semibold shrink-0`}>
                                {getInitials(lead.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{lead.name}</p>
                                <p className="text-[11px] text-muted-foreground/55">{lead.mobile}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/55">
                              <span className="truncate">{lead.courseInterested?.name || 'N/A'}</span>
                              <span className="shrink-0">•</span>
                              <span className="shrink-0">{lead.source}</span>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                    {count === 0 && (
                      <div className="flex items-center justify-center h-[100px] text-xs text-muted-foreground/40 border border-dashed border-border/40 rounded-lg">
                        No leads
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* New Lead Modal */}
      {createPortal(
        <AnimatePresence>
          {showNewLeadModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
              onClick={() => setShowNewLeadModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal flex flex-col overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="overflow-y-auto max-h-[90vh]">
                  <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-border/30 bg-white/80 backdrop-blur-sm">
                    <h2 className="text-lg font-heading font-bold">New Inquiry</h2>
                    <button onClick={() => closeNewLeadModal()} className="p-2 rounded-xl hover:bg-muted/50 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={handleCreateLead} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1.5">Full Name *</label>
                        <Input value={newLead.name} onChange={e => setNewLead(p => ({ ...p, name: e.target.value }))} placeholder="Enter full name" required />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Mobile *</label>
                        <Input value={newLead.mobile} onChange={e => setNewLead(p => ({ ...p, mobile: e.target.value }))} placeholder="98XXXXXXXX" required />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Source *</label>
                        <Select value={newLead.source} onChange={e => setNewLead(p => ({ ...p, source: e.target.value }))}>
                          <option value="Website">Website</option>
                          <option value="Walk-In">Walk-In</option>
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Facebook">Facebook</option>
                          <option value="Instagram">Instagram</option>
                          <option value="Google Ads">Google Ads</option>
                          <option value="Referral">Referral</option>
                          <option value="JustDial">JustDial</option>
                          <option value="Other">Other</option>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Email *</label>
                        <Input type="email" value={newLead.email} onChange={e => setNewLead(p => ({ ...p, email: e.target.value }))} placeholder="email@example.com" required />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1.5">WhatsApp</label>
                        <Input value={newLead.whatsapp} onChange={e => setNewLead(p => ({ ...p, whatsapp: e.target.value }))} placeholder="98XXXXXXXX" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1.5">Course Interested</label>
                        <Select value={newLead.courseInterested} onChange={e => setNewLead(p => ({ ...p, courseInterested: e.target.value }))}>
                          <option value="">Select course</option>
                          {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                        </Select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1.5">Notes</label>
                        <Textarea
                          value={newLead.notes}
                          onChange={e => setNewLead(p => ({ ...p, notes: e.target.value }))}
                          placeholder="Additional notes..."
                          rows={3}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
                      <Button type="button" variant="outline" onClick={() => closeNewLeadModal()}>Cancel</Button>
                      <Button type="submit" disabled={createLeadMutation.isPending}>
                        {createLeadMutation.isPending ? 'Creating...' : 'Create Inquiry'}
                      </Button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Import Modal */}
      {createPortal(
        <AnimatePresence>
          {showImportModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
              onClick={() => closeImportModal()}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-lg mx-4 shadow-modal flex flex-col max-h-[90vh] overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border/30 shrink-0">
                  <h2 className="text-lg font-heading font-bold">Import Leads</h2>
                  <button onClick={() => closeImportModal()} className="p-2 rounded-xl hover:bg-muted/50 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleImportLeads} className="p-6 space-y-4 overflow-y-auto">
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground/70">
                      Upload a CSV or Excel file with lead data.{" "}
                      <a href="#" onClick={(e) => { e.preventDefault(); downloadTemplate(); }} className="text-primary hover:underline">
                        Download template
                      </a>{" "}
                      for the correct format.
                    </p>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleImportFileChange}
                      className="sr-only"
                      id="import-file"
                      ref={e => e && e.style.display === 'none'}
                    />
                    <label htmlFor="import-file" className="flex items-center justify-center w-full h-24 border-2 border-dashed border-border/50 rounded-xl cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
                      <FileSpreadsheet className="w-8 h-8 text-muted-foreground/50 mb-2" />
                      <p className="text-sm text-muted-foreground">Drag & drop or click to select file</p>
                    </label>
                    {importFile && (
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-5 h-5 text-green-600" />
                          <span className="text-sm font-medium text-green-800">{importFile.name}</span>
                        </div>
                        <button type="button" onClick={() => setImportFile(null)} className="text-green-600 hover:text-green-800">
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
                    <Button type="button" variant="outline" onClick={() => closeImportModal()}>Cancel</Button>
                    <Button type="submit" disabled={importLeadsMutation.isPending || !importFile}>
                      {importLeadsMutation.isPending ? 'Importing...' : 'Import Leads'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
}