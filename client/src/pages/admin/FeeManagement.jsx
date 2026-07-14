import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { IndianRupee, ChevronLeft, ChevronRight, AlertTriangle, Clock, X } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SkeletonTable } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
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
  const queryClient = useQueryClient();

  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ['pending-fees', page],
    queryFn: () => api.get(`/fees/pending?page=${page}&limit=10`).then(r => r),
    enabled: activeTab === 'pending',
  });

  const { data: overdueData, isLoading: overdueLoading } = useQuery({
    queryKey: ['overdue-fees', page],
    queryFn: () => api.get(`/fees/overdue?page=${page}&limit=10`).then(r => r),
    enabled: activeTab === 'overdue',
  });

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-stats'],
    queryFn: () => api.get('/fees/revenue').then(r => r.data),
  });

  const recordPaymentMutation = useMutation({
    mutationFn: (data) => api.post('/fees/payment', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-fees'] });
      queryClient.invalidateQueries({ queryKey: ['overdue-fees'] });
      queryClient.invalidateQueries({ queryKey: ['revenue-stats'] });
      toast.success('Payment recorded successfully');
      setShowPaymentModal(false);
      setSelectedInstallment(null);
      setPaymentData({ amount: '', paymentDate: new Date().toISOString().split('T')[0], paymentMode: 'Cash', referenceNo: '', notes: '' });
    },
    onError: (err) => toast.error(err.message || 'Failed to record payment'),
  });

  const installments = activeTab === 'pending' ? (pendingData?.data || []) : (overdueData?.data || []);
  const pagination = activeTab === 'pending' ? (pendingData?.pagination || {}) : (overdueData?.pagination || {});
  const isLoading = activeTab === 'pending' ? pendingLoading : overdueLoading;

  useEffect(() => {
    if (showPaymentModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showPaymentModal]);

  const openPaymentModal = (inst) => {
    setSelectedInstallment(inst);
    setPaymentData(prev => ({ ...prev, amount: inst.amount || '' }));
    setShowPaymentModal(true);
  };

  const handleRecordPayment = (e) => {
    e.preventDefault();
    if (!selectedInstallment || !paymentData.amount || !paymentData.paymentDate || !paymentData.paymentMode) {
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
                installments.map((inst) => (
                  <tr key={inst._id} className="border-b border-border hover:bg-surface/50">
                    <td className="p-4">
                      <p className="font-medium text-sm">{inst.studentId?.name || 'N/A'}</p>
                      <p className="text-xs text-muted-foreground">{inst.studentId?.studentId || 'N/A'}</p>
                    </td>
                    <td className="p-4 text-sm">Installment #{inst.installmentNumber}</td>
                    <td className="p-4 text-sm font-semibold">{formatCurrency(inst.amount)}</td>
                    <td className="p-4 text-sm">{new Date(inst.dueDate).toLocaleDateString()}</td>
                    {activeTab === 'overdue' && (
                      <td className="p-4 text-sm text-red-600 font-medium">
                        {inst.daysOverdue ? `${inst.daysOverdue} days` : 'Overdue'}
                      </td>
                    )}
                    <td className="p-4">
                      <Badge variant={activeTab === 'overdue' ? 'destructive' : 'warning'}>{inst.status}</Badge>
                    </td>
                    <td className="p-4 text-right">
                      <Button size="sm" onClick={() => openPaymentModal(inst)}>
                        <IndianRupee className="w-4 h-4 mr-1" />
                        Record Payment
                      </Button>
                    </td>
                  </tr>
                ))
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
      {showPaymentModal && selectedInstallment && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowPaymentModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-bold">Record Payment</h2>
              <button onClick={() => setShowPaymentModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-surface">
                <p className="text-sm font-medium">{selectedInstallment.studentId?.name || 'Student'}</p>
                <p className="text-xs text-muted-foreground">Installment #{selectedInstallment.installmentNumber} • Due: {new Date(selectedInstallment.dueDate).toLocaleDateString()}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Amount (₹) *</label>
                <Input type="number" value={paymentData.amount} onChange={e => setPaymentData(p => ({ ...p, amount: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Payment Date *</label>
                <Input type="date" value={paymentData.paymentDate} onChange={e => setPaymentData(p => ({ ...p, paymentDate: e.target.value }))} required />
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
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowPaymentModal(false)}>Cancel</Button>
                <Button type="submit" disabled={recordPaymentMutation.isPending}>
                  {recordPaymentMutation.isPending ? 'Recording...' : 'Confirm Payment'}
                </Button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </motion.div>
  );
}