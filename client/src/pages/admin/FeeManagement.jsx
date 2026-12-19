import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { IndianRupee, ChevronLeft, ChevronRight, AlertTriangle, Clock, X, Search, XCircle, Filter, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api, { getErrorMessage } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SkeletonTable } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import toast from 'react-hot-toast';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function FeeManagement() {
  const [activeTab, setActiveTab] = useState('pending');
  const [page, setPage] = useState(1);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInstallment, setSelectedInstallment] = useState(null);
  const [paymentData, setPaymentData] = useState({ amount: '', paymentDate: new Date().toISOString().split('T')[0], paymentMode: 'Cash', referenceNo: '', notes: '' });
  const [waiveType, setWaiveType] = useState('none'); // 'none' | 'full' | 'partly'
  const [waiveAmountInput, setWaiveAmountInput] = useState('');

  // Extend due date state
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [selectedExtendInstallment, setSelectedExtendInstallment] = useState(null);
  const [extendData, setExtendData] = useState({ newDueDate: '', reason: '' });

  // Search state
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const queryClient = useQueryClient();

  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ['pending-fees', page, appliedSearch],
    queryFn: () => api.get(`/fees/pending?page=${page}&limit=10&search=${appliedSearch}`).then(r => r),
    enabled: activeTab === 'pending',
  });

  const { data: overdueData, isLoading: overdueLoading } = useQuery({
    queryKey: ['overdue-fees', page, appliedSearch],
    queryFn: () => api.get(`/fees/overdue?page=${page}&limit=10&search=${appliedSearch}`).then(r => r),
    enabled: activeTab === 'overdue',
  });

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-stats'],
    queryFn: () => api.get('/fees/revenue').then(r => r.data),
  });

  const openPaymentMutation = useMutation({
    mutationFn: (inst) => api.get(`/fees/student/${inst.studentId._id}/payment-installment`),
    onSuccess: ({ data: payable }, inst) => {
      setSelectedInstallment({
        ...payable,
        studentId: inst.studentId,
        requestedInstallmentId: inst._id,
      });
      setPaymentData({
        amount: payable.amount.toString(),
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMode: 'Cash',
        referenceNo: '',
        notes: '',
      });
      setWaiveType('none');
      setWaiveAmountInput('');
      setShowPaymentModal(true);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const recordPaymentMutation = useMutation({
    mutationFn: (data) => api.post('/fees/payment', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-fees'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-fees'] });
      queryClient.invalidateQueries({ queryKey: ['revenue-stats'] });
      queryClient.invalidateQueries({ queryKey: ['extended-fee-students'] });
      queryClient.invalidateQueries({ queryKey: ['student-fees'] });
      toast.success('Payment recorded successfully');
      setShowPaymentModal(false);
      setSelectedInstallment(null);
      setPaymentData({ amount: '', paymentDate: new Date().toISOString().split('T')[0], paymentMode: 'Cash', referenceNo: '', notes: '' });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      if (err.status === 409) {
        setShowPaymentModal(false);
        setSelectedInstallment(null);
        queryClient.invalidateQueries({ queryKey: ['pending-fees'] });
        queryClient.invalidateQueries({ queryKey: ['overdue-fees'] });
      }
    },
  });

  const waiveMutation = useMutation({
    mutationFn: ({ installmentId, waiveAmount } = {}) => {
      const url = `/fees/installment/${installmentId}/waive`;
      return waiveAmount ? api.patch(url, { waiveAmount }) : api.patch(url);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-fees'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-fees'] });
      queryClient.invalidateQueries({ queryKey: ['revenue-stats'] });
      queryClient.invalidateQueries({ queryKey: ['extended-fee-students'] });
      queryClient.invalidateQueries({ queryKey: ['student-fees'] });
      toast.success('Installment waived successfully');
      setShowPaymentModal(false);
      setSelectedInstallment(null);
      setWaiveType('none');
      setWaiveAmountInput('');
      setPaymentData({ amount: '', paymentDate: new Date().toISOString().split('T')[0], paymentMode: 'Cash', referenceNo: '', notes: '' });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const extendDueDateMutation = useMutation({
    mutationFn: ({ installmentId, newDueDate, reason }) =>
      api.patch(`/fees/installment/${installmentId}/extend`, { newDueDate, reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-fees'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-fees'] });
      queryClient.invalidateQueries({ queryKey: ['revenue-stats'] });
      queryClient.invalidateQueries({ queryKey: ['extended-fee-students'] });
      queryClient.invalidateQueries({ queryKey: ['student-fees'] });
      toast.success('Fee due date extended successfully');
      setShowExtendModal(false);
      setSelectedExtendInstallment(null);
      setExtendData({ newDueDate: '', reason: '' });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const installments = activeTab === 'pending' ? (pendingData?.data || []) : (overdueData?.data || []);
  const pagination = activeTab === 'pending' ? (pendingData?.pagination || {}) : (overdueData?.pagination || {});
  const isLoading = activeTab === 'pending' ? pendingLoading : overdueLoading;

  // Group installments by installment number, deduplicate students on search
  const groupedInstallments = (() => {
    if (appliedSearch) {
      // When searching: deduplicate students, show only under latest installment
      const studentLatest = {};
      installments.forEach(inst => {
        const sid = inst.studentId?._id;
        if (!sid) return;
        if (!studentLatest[sid] || inst.installmentNumber < studentLatest[sid].installmentNumber) {
          studentLatest[sid] = inst;
        }
      });
      const unique = Object.values(studentLatest);
      return unique.reduce((acc, inst) => {
        const key = inst.installmentNumber;
        if (!acc[key]) acc[key] = [];
        acc[key].push(inst);
        return acc;
      }, {});
    }
    // No search: group all by installment number
    return installments.reduce((acc, inst) => {
      const key = inst.installmentNumber;
      if (!acc[key]) acc[key] = [];
      acc[key].push(inst);
      return acc;
    }, {});
  })();

  useEffect(() => {
    if (showPaymentModal || showExtendModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showPaymentModal, showExtendModal]);

  const openExtendModal = (inst) => {
    setSelectedExtendInstallment(inst);
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7);
    setExtendData({
      newDueDate: futureDate.toISOString().split('T')[0],
      reason: inst.extensionReason || '',
    });
    setShowExtendModal(true);
  };

  const handleExtendDueDate = (e) => {
    e.preventDefault();
    if (!selectedExtendInstallment || !extendData.newDueDate) {
      toast.error('Please select a valid future due date');
      return;
    }
    extendDueDateMutation.mutate({
      installmentId: selectedExtendInstallment._id,
      newDueDate: extendData.newDueDate,
      reason: extendData.reason,
    });
  };

  const handleRecordPayment = (e) => {
    e.preventDefault();
    if (!selectedInstallment) return;

    // Full waive
    if (waiveType === 'full') {
      waiveMutation.mutate({ installmentId: selectedInstallment._id });
      return;
    }

    // Partly waive — waive the specified amount, then record payment for the rest
    if (waiveType === 'partly') {
      const wAmt = parseFloat(waiveAmountInput);
      if (!wAmt || wAmt <= 0 || wAmt >= selectedInstallment.amount) {
        toast.error('Enter a valid waive amount less than installment amount');
        return;
      }
      waiveMutation.mutate(
        { installmentId: selectedInstallment._id, waiveAmount: wAmt },
        {
          onSuccess: () => {
            // After waive, record payment for remaining
            const remaining = selectedInstallment.amount - wAmt;
            recordPaymentMutation.mutate({
              studentId: selectedInstallment.studentId?._id,
              installmentId: selectedInstallment._id,
              amount: remaining,
              paymentDate: paymentData.paymentDate,
              paymentMode: paymentData.paymentMode,
              referenceNo: paymentData.referenceNo || undefined,
              notes: paymentData.notes || undefined,
            });
          }
        }
      );
      return;
    }

    // Normal payment
    if (!paymentData.amount || !paymentData.paymentDate || !paymentData.paymentMode) {
      toast.error('Please fill in all required fields');
      return;
    }
    recordPaymentMutation.mutate({
      studentId: selectedInstallment.studentId?._id,
      installmentId: selectedInstallment._id,
      amount: parseFloat(paymentData.amount),
      paymentDate: paymentData.paymentDate,
      paymentMode: paymentData.paymentMode,
      referenceNo: paymentData.referenceNo || undefined,
      notes: paymentData.notes || undefined,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Fee Management</h1>
        <p className="text-sm text-muted-foreground/60">Track payments, record installments, and manage student fees.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Revenue Today</p>
            <p className="text-2xl font-bold">{formatCurrency(revenueData?.revenueToday || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Revenue This Month</p>
            <p className="text-2xl font-bold">{formatCurrency(revenueData?.revenueThisMonth || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Pending Fees</p>
            <p className="text-2xl font-bold text-yellow-600">{formatCurrency(revenueData?.pendingTotal || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-1">Overdue Fees</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(revenueData?.overdueTotal || 0)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex border-b border-border">
        <button
          onClick={() => { setActiveTab('pending'); setPage(1); }}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pending' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
            }`}
        >
          <Clock className="w-4 h-4 inline mr-2" />
          Pending Fees
        </button>
        <button
          onClick={() => { setActiveTab('overdue'); setPage(1); }}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'overdue' ? 'border-red-500 text-red-600' : 'border-transparent text-muted-foreground'
            }`}
        >
          <AlertTriangle className="w-4 h-4 inline mr-2" />
          Overdue Fees
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 mb-4 p-4 bg-surface/50 rounded-xl border border-border/50">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
          <Input
            type="text"
            placeholder="Search by student name, ID, mobile..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-9 pl-10"
          />
        </div>
        <Button variant="default" size="sm" onClick={() => { setAppliedSearch(searchInput); setPage(1); }}>
          <Filter className="w-4 h-4 mr-1" /> Search
        </Button>
        <Button variant="outline" size="sm" onClick={() => { setSearchInput(''); setAppliedSearch(''); setPage(1); }}>
          <XCircle className="w-4 h-4 mr-1" /> Clear
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface/50">
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Installment</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Amount</th>
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Due Date</th>
                {activeTab === 'overdue' && <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Overdue</th>}
                <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-right p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={activeTab === 'overdue' ? 7 : 6} className="p-8 text-center">
                    <SkeletonTable rows={3} cols={activeTab === 'overdue' ? 7 : 6} />
                  </td>
                </tr>
              ) : installments.length === 0 ? (
                <tr>
                  <td colSpan={activeTab === 'overdue' ? 7 : 6} className="p-8 text-center text-muted-foreground">
                    No {activeTab} installments found
                  </td>
                </tr>
              ) : (
                Object.entries(groupedInstallments)
                  .sort(([a], [b]) => parseInt(a) - parseInt(b))
                  .flatMap(([instNum, insts]) => [
                    <tr key={`header-${instNum}`}>
                      <td colSpan={activeTab === 'overdue' ? 7 : 6} className="px-4 pt-4 pb-2">
                        <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          Installment #{instNum}
                        </h3>
                      </td>
                    </tr>,
                    ...insts.map((inst) => (
                      <tr key={inst._id} className="border-b border-border hover:bg-surface/50">
                        <td className="p-4">
                          <p className="font-medium text-sm">{inst.studentId?.name || 'N/A'}</p>
                          <p className="text-xs text-muted-foreground">{inst.studentId?.studentId || 'N/A'}</p>
                        </td>
                        <td className="p-4 text-sm">#{inst.installmentNumber}</td>
                        <td className="p-4 text-sm font-semibold">{formatCurrency(inst.amount)}</td>
                        <td className="p-4 text-sm">
                          <div>{new Date(inst.dueDate).toLocaleDateString()}</div>
                          {inst.isExtended && (
                            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 block mt-0.5">
                              Extended (Orig: {inst.originalDueDate ? new Date(inst.originalDueDate).toLocaleDateString() : 'N/A'})
                            </span>
                          )}
                        </td>
                        {activeTab === 'overdue' && (
                          <td className="p-4 text-sm text-red-600 font-medium">
                            {inst.daysOverdue ? `${inst.daysOverdue} days` : 'Overdue'}
                          </td>
                        )}
                        <td className="p-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant={inst.status === 'Overdue' ? 'destructive' : 'warning'}>{inst.status}</Badge>
                            {inst.isExtended && (
                              <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 text-[10px]">
                                Extended
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openExtendModal(inst)} className="border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:border-amber-900/50 dark:text-amber-400">
                              <Calendar className="w-3.5 h-3.5 mr-1" />
                              Extend Date
                            </Button>
                            <Button size="sm" onClick={() => openPaymentMutation.mutate(inst)} disabled={!inst.studentId?._id || openPaymentMutation.isPending}>
                              <IndianRupee className="w-3.5 h-3.5 mr-1" />
                              {openPaymentMutation.isPending && openPaymentMutation.variables?._id === inst._id ? 'Opening…' : 'Record Payment'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ])
              )}
            </tbody>
          </table>
        </div>
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, pagination.total)} of {pagination.total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Record Payment Modal */}
      {createPortal(
        <AnimatePresence>
          {showPaymentModal && selectedInstallment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowPaymentModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal max-h-[90vh] flex flex-col"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <h2 className="text-lg font-bold">{waiveType === 'full' ? 'Waive Installment' : 'Record Payment'}</h2>
                  <button onClick={() => setShowPaymentModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleRecordPayment} className="p-6 space-y-4 flex flex-col flex-1 overflow-hidden">
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  <div className="p-4 rounded-xl bg-surface">
                    <p className="text-sm font-medium">{selectedInstallment.studentId?.name || 'Student'}</p>
                    <p className="text-xs text-muted-foreground">Installment #{selectedInstallment.installmentNumber} • Due: {new Date(selectedInstallment.dueDate).toLocaleDateString()} • Expected: {formatCurrency(selectedInstallment.amount)}</p>
                    {selectedInstallment.requestedInstallmentId !== selectedInstallment._id && (
                      <p className="mt-2 text-xs font-medium text-amber-700">This is the next installment to settle.</p>
                    )}
                  </div>

                  {/* Waive checkboxes */}
                  <div className="space-y-2 p-3 rounded-xl border border-border bg-surface/50">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={waiveType === 'full'} onChange={() => setWaiveType(waiveType === 'full' ? 'none' : 'full')} className="rounded" />
                      <span className="text-sm font-medium">Waive this full installment</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="waivePartly" checked={waiveType === 'partly'} onChange={() => setWaiveType(waiveType === 'partly' ? 'none' : 'partly')} className="rounded" />
                      <span className="text-sm font-medium">Waive partly</span>
                    </label>
                    {waiveType === 'partly' && (
                      <div className="ml-6 mt-1">
                        <label className="text-xs text-muted-foreground">Waive amount (₹)</label>
                        <Input type="number" value={waiveAmountInput} onChange={e => setWaiveAmountInput(e.target.value)} placeholder="Enter waive amount" className="mt-1" />
                        {waiveAmountInput && parseFloat(waiveAmountInput) > 0 && parseFloat(waiveAmountInput) < selectedInstallment.amount && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Payable: <span className="font-semibold text-foreground">{formatCurrency(selectedInstallment.amount - parseFloat(waiveAmountInput))}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Payment fields — hidden when full waive */}
                  {waiveType !== 'full' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Amount (₹) *</label>
                        <Input type="number" value={waiveType === 'partly' ? (selectedInstallment.amount - parseFloat(waiveAmountInput || 0)).toString() : paymentData.amount} onChange={e => setPaymentData(p => ({ ...p, amount: e.target.value }))} disabled={waiveType === 'partly'} required={waiveType !== 'full'} />
                        {waiveType !== 'partly' && paymentData.amount && Number(paymentData.amount) > Number(selectedInstallment.amount) && (
                          <p className="text-xs text-green-600 mt-1">Overpayment will reduce next installment</p>
                        )}
                        {waiveType !== 'partly' && paymentData.amount && Number(paymentData.amount) < Number(selectedInstallment.amount) && (
                          <p className="text-xs text-amber-600 mt-1">Underpayment will be added to next installment</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium">Payment Date *</label>
                        <DatePicker value={paymentData.paymentDate} onChange={e => setPaymentData(p => ({ ...p, paymentDate: e.target.value }))} required />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Payment Mode *</label>
                        <Select value={paymentData.paymentMode} onChange={e => setPaymentData(p => ({ ...p, paymentMode: e.target.value }))}>
                          <option value="Cash">Cash</option>
                          <option value="Card">Card</option>
                          <option value="UPI">UPI</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="Cheque">Cheque</option>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Reference No.</label>
                        <Input value={paymentData.referenceNo} onChange={e => setPaymentData(p => ({ ...p, referenceNo: e.target.value }))} placeholder="Transaction / UTR ref" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Notes</label>
                        <Textarea value={paymentData.notes} onChange={e => setPaymentData(p => ({ ...p, notes: e.target.value }))}
                          rows={2} placeholder="Optional notes" />
                      </div>
                    </>
                  )}

                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowPaymentModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={recordPaymentMutation.isPending || waiveMutation.isPending} variant={waiveType === 'full' ? 'destructive' : 'default'}>
                      {waiveType === 'full'
                        ? (waiveMutation.isPending ? 'Waiving...' : 'Waive Installment')
                        : (recordPaymentMutation.isPending ? 'Recording...' : 'Confirm Payment')}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Extend Due Date Modal */}
      {createPortal(
        <AnimatePresence>
          {showExtendModal && selectedExtendInstallment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              onClick={() => setShowExtendModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal flex flex-col"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-600" />
                    Extend Fee Due Date
                  </h2>
                  <button onClick={() => setShowExtendModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleExtendDueDate} className="p-6 space-y-4">
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40">
                    <p className="text-sm font-semibold text-foreground">{selectedExtendInstallment.studentId?.name || 'Student'}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Installment #{selectedExtendInstallment.installmentNumber} • Current Due: <span className="font-medium text-foreground">{new Date(selectedExtendInstallment.dueDate).toLocaleDateString()}</span> • Amount: <span className="font-medium text-foreground">{formatCurrency(selectedExtendInstallment.amount)}</span>
                    </p>
                    {selectedExtendInstallment.originalDueDate && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
                        Originally Due: {new Date(selectedExtendInstallment.originalDueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">New Extended Due Date *</label>
                    <DatePicker
                      value={extendData.newDueDate}
                      onChange={e => setExtendData(p => ({ ...p, newDueDate: e.target.value }))}
                      required
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Reason / Admin Note</label>
                    <Textarea
                      value={extendData.reason}
                      onChange={e => setExtendData(p => ({ ...p, reason: e.target.value }))}
                      rows={3}
                      placeholder="e.g. Student requested 10 days extension due to personal emergency"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowExtendModal(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={extendDueDateMutation.isPending} className="bg-amber-600 hover:bg-amber-700 text-white">
                      {extendDueDateMutation.isPending ? 'Extending...' : 'Confirm Extension'}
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
