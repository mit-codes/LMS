import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Receipt, Plus, Search, Download, Calendar, IndianRupee,
  Filter, Trash2, Edit3, CheckCircle, AlertCircle, Building2,
  Sparkles, ChevronLeft, ChevronRight, X, ArrowUpRight, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { Skeleton } from '@/components/ui/skeleton';

const FIXED_CATEGORIES = [
  'Office Rent',
  'Light Bill',
  'Property Tax',
  'Faculty Salary',
  'Staff Salary',
  'Internet & Utilities',
  'Other Fixed Expense',
];

const OTHER_CATEGORIES = [
  'Technical & Software',
  'Festival Celebration',
  'Advertisement & Marketing',
  'Supplies & Stationery',
  'Maintenance & Repairs',
  'Travel & Food',
  'Miscellaneous',
  'Other Operating Expense',
];

const ALL_CATEGORIES = [...FIXED_CATEGORIES, ...OTHER_CATEGORIES];

const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'Cheque'];

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ExpenseManagement() {
  const queryClient = useQueryClient();

  // State management
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [categoryType, setCategoryType] = useState('All');
  const [category, setCategory] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    categoryType: 'Fixed',
    category: 'Office Rent',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    paymentMode: 'UPI',
    referenceNo: '',
    vendorName: '',
    notes: '',
  });

  // Query Params for paginated list
  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    params.set('limit', limit.toString());
    if (categoryType !== 'All') params.set('categoryType', categoryType);
    if (category) params.set('category', category);
    if (paymentMode) params.set('paymentMode', paymentMode);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    return params.toString();
  }, [page, limit, categoryType, category, paymentMode, dateFrom, dateTo]);

  // Query Expenses List
  const { data: expenseData, isLoading } = useQuery({
    queryKey: ['expenses-list', queryParams],
    queryFn: () => api.get(`/expenses?${queryParams}`),
  });

  // Query Expense Aggregation Summary
  const { data: summaryData } = useQuery({
    queryKey: ['expenses-summary'],
    queryFn: () => api.get('/expenses/summary').then(r => r.data),
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => api.post('/expenses', data),
    onSuccess: () => {
      toast.success('Expense recorded successfully');
      queryClient.invalidateQueries({ queryKey: ['expenses-list'] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      handleCloseModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to record expense');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/expenses/${id}`, data),
    onSuccess: () => {
      toast.success('Expense updated successfully');
      queryClient.invalidateQueries({ queryKey: ['expenses-list'] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      handleCloseModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update expense');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/expenses/${id}`),
    onSuccess: () => {
      toast.success('Expense deleted');
      queryClient.invalidateQueries({ queryKey: ['expenses-list'] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to delete expense');
    },
  });

  // Handlers
  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setFormData({
      title: '',
      categoryType: 'Fixed',
      category: 'Office Rent',
      amount: '',
      expenseDate: new Date().toISOString().split('T')[0],
      paymentMode: 'UPI',
      referenceNo: '',
      vendorName: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (exp) => {
    setEditingExpense(exp);
    setFormData({
      title: exp.title || '',
      categoryType: exp.categoryType || 'Fixed',
      category: exp.category || 'Office Rent',
      amount: exp.amount || '',
      expenseDate: exp.expenseDate ? new Date(exp.expenseDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      paymentMode: exp.paymentMode || 'Cash',
      referenceNo: exp.referenceNo || '',
      vendorName: exp.vendorName || '',
      notes: exp.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
  };

  const handleCategoryTypeChangeInForm = (newType) => {
    const defaultCat = newType === 'Fixed' ? FIXED_CATEGORIES[0] : OTHER_CATEGORIES[0];
    setFormData(prev => ({
      ...prev,
      categoryType: newType,
      category: defaultCat,
    }));
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Please enter expense title');
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }

    const payload = {
      ...formData,
      amount: Number(formData.amount),
    };

    if (editingExpense) {
      updateMutation.mutate({ id: editingExpense._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleExportCSV = async () => {
    try {
      const exportParams = new URLSearchParams();
      if (categoryType !== 'All') exportParams.set('categoryType', categoryType);
      if (dateFrom) exportParams.set('dateFrom', dateFrom);
      if (dateTo) exportParams.set('dateTo', dateTo);

      const csvContent = await api.get(`/expenses/export?${exportParams.toString()}`);
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to export CSV report');
    }
  };

  const handleClearFilters = () => {
    setCategoryType('All');
    setCategory('');
    setPaymentMode('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const expensesList = expenseData?.data || [];
  const pagination = expenseData?.pagination || { page: 1, pages: 1, total: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Receipt className="w-5 h-5" />
            </div>
            Expense Management
          </h1>
          <p className="text-sm text-muted-foreground/60 mt-1">
            Record, organize, and monitor all fixed and operational expenses of the academy.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="w-4 h-4 mr-2 text-muted-foreground" />
            Export CSV
          </Button>
          <Button onClick={handleOpenAddModal} className="bg-primary text-white hover:bg-primary-hover shadow-sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Record Expense
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="hover:shadow-card-hover transition-all">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground/70">This Month Expenses</span>
              <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">
              {formatCurrency(summaryData?.expensesThisMonth)}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-1">Total recorded for current month</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-card-hover transition-all">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground/70">Fixed Expenses</span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">
              {formatCurrency(summaryData?.byCategoryType?.Fixed)}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-1">Rent, Light Bill, Salaries, Tax</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-card-hover transition-all">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground/70">Other / Operating</span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">
              {formatCurrency(summaryData?.byCategoryType?.Other)}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-1">Technical, Marketing, Events</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-card-hover transition-all">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground/70">Expenses Today</span>
              <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">
              {formatCurrency(summaryData?.expensesToday)}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-1">Today's payouts</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Table Container */}
      <Card>
        <CardHeader className="border-b border-border/10 pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary" />
              Expenses Log
            </CardTitle>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Category Type Filter */}
              <Select
                value={categoryType}
                onChange={(e) => { setCategoryType(e.target.value); setPage(1); }}
                className="h-9 text-xs w-32"
              >
                <option value="All">All Types</option>
                <option value="Fixed">Fixed</option>
                <option value="Other">Other</option>
              </Select>

              {/* Specific Category Filter */}
              <Select
                value={category}
                onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                className="h-9 text-xs w-44"
              >
                <option value="">All Categories</option>
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </Select>

              {/* Payment Mode */}
              <Select
                value={paymentMode}
                onChange={(e) => { setPaymentMode(e.target.value); setPage(1); }}
                className="h-9 text-xs w-32"
              >
                <option value="">All Modes</option>
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </Select>

              {/* Date From */}
              <DatePicker
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                placeholder="From Date"
                className="h-9 text-xs w-36"
              />

              {/* Date To */}
              <DatePicker
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                placeholder="To Date"
                className="h-9 text-xs w-36"
              />

              {(categoryType !== 'All' || category || paymentMode || dateFrom || dateTo) && (
                <Button variant="ghost" size="sm" onClick={handleClearFilters} className="text-xs h-9 px-2 text-muted-foreground">
                  <X className="w-3.5 h-3.5 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : expensesList.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6 text-muted-foreground/40" />
              </div>
              <p className="text-sm font-medium text-foreground">No expenses found</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Try adjusting your search or filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border/10 bg-[#f8faf9] text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Expense Title</th>
                    <th className="py-3 px-4">Type & Category</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Payment Mode</th>
                    <th className="py-3 px-4">Vendor / Ref</th>
                    <th className="py-3 font-medium text-right pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/10">
                  {expensesList.map((exp) => {
                    const isFixed = exp.categoryType === 'Fixed';
                    return (
                      <tr key={exp._id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3.5 px-4 text-xs font-medium text-muted-foreground">
                          {formatDate(exp.expenseDate)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-foreground">
                          <p className="truncate max-w-[200px]">{exp.title}</p>
                          {exp.notes && <p className="text-[11px] text-muted-foreground/60 truncate max-w-[200px]">{exp.notes}</p>}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${
                              isFixed ? 'bg-blue-50 text-blue-700 border border-blue-200/50' : 'bg-purple-50 text-purple-700 border border-purple-200/50'
                            }`}>
                              {exp.categoryType}
                            </span>
                            <span className="text-xs text-foreground font-medium">{exp.category}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-red-600">
                          {formatCurrency(exp.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted-foreground">
                          <span className="px-2 py-1 rounded-lg bg-surface border border-border/20 text-foreground font-medium text-[11px]">
                            {exp.paymentMode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted-foreground">
                          <p className="font-medium text-foreground truncate max-w-[140px]">{exp.vendorName || '-'}</p>
                          {exp.referenceNo && <p className="text-[10px] text-muted-foreground/60 font-mono">Ref: {exp.referenceNo}</p>}
                        </td>
                        <td className="py-3.5 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditModal(exp)}
                              className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                              title="Edit Expense"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(exp)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                              title="Delete Expense"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border/10">
              <p className="text-xs text-muted-foreground">
                Showing page <span className="font-semibold text-foreground">{pagination.page}</span> of{' '}
                <span className="font-semibold text-foreground">{pagination.pages}</span> ({pagination.total} entries)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  className="h-8 text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage(p => p + 1)}
                  className="h-8 text-xs"
                >
                  Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record / Edit Expense Modal */}
      {createPortal(
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl border border-border/20 shadow-floating w-full max-w-lg overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-border/10 bg-[#f8faf9]">
                <h3 className="font-heading font-semibold text-base text-foreground flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-primary" />
                  {editingExpense ? 'Edit Expense Entry' : 'Record New Expense'}
                </h3>
                <button
                  onClick={handleCloseModal}
                  className="p-1 rounded-lg hover:bg-muted/60 text-muted-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Expense Title *</label>
                  <Input
                    placeholder="e.g. Office Rent for September"
                    value={formData.title}
                    onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>

                {/* Category Type & Category */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Expense Type *</label>
                    <Select
                      value={formData.categoryType}
                      onChange={(e) => handleCategoryTypeChangeInForm(e.target.value)}
                    >
                      <option value="Fixed">Fixed Expense</option>
                      <option value="Other">Other / Operating</option>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Category *</label>
                    <Select
                      value={formData.category}
                      onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
                    >
                      {(formData.categoryType === 'Fixed' ? FIXED_CATEGORIES : OTHER_CATEGORIES).map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Amount & Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Amount (₹) *</label>
                    <Input
                      type="number"
                      placeholder="e.g. 25000"
                      value={formData.amount}
                      onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))}
                      required
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Expense Date *</label>
                    <DatePicker
                      value={formData.expenseDate}
                      onChange={(e) => setFormData(p => ({ ...p, expenseDate: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                {/* Payment Mode & Vendor */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Payment Mode</label>
                    <Select
                      value={formData.paymentMode}
                      onChange={(e) => setFormData(p => ({ ...p, paymentMode: e.target.value }))}
                    >
                      {PAYMENT_MODES.map(mode => (
                        <option key={mode} value={mode}>{mode}</option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Vendor / Payee Name</label>
                    <Input
                      placeholder="e.g. Landlord / GEB"
                      value={formData.vendorName}
                      onChange={(e) => setFormData(p => ({ ...p, vendorName: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Reference No */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Reference / Invoice No.</label>
                  <Input
                    placeholder="e.g. INV-90412 / Transaction ID"
                    value={formData.referenceNo}
                    onChange={(e) => setFormData(p => ({ ...p, referenceNo: e.target.value }))}
                  />
                </div>

                {/* Notes / Description (Full Width) */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Notes / Description</label>
                  <textarea
                    rows={3}
                    placeholder="Detailed notes or description of the expense..."
                    value={formData.notes}
                    onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                    className="w-full rounded-xl bg-white border border-border/60 p-2.5 text-xs text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/10">
                  <Button type="button" variant="outline" onClick={handleCloseModal}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="bg-primary text-white hover:bg-primary-hover"
                  >
                    {createMutation.isPending || updateMutation.isPending ? 'Saving...' : editingExpense ? 'Update Expense' : 'Record Expense'}
                  </Button>
                </div>
              </form>
            </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      {/* Delete Confirmation Modal */}
      {createPortal(
        <AnimatePresence>
          {deleteTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 shadow-floating max-w-sm w-full space-y-4"
            >
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 mx-auto">
                <ShieldAlert className="w-5 h-5" />
              </div>

              <div className="text-center">
                <h3 className="font-heading font-semibold text-base">Delete Expense?</h3>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Are you sure you want to delete <span className="font-semibold text-foreground">{deleteTarget.title}</span> ({formatCurrency(deleteTarget.amount)})?
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(deleteTarget._id)}
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.div>
  );
}
