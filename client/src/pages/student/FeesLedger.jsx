import { useQuery } from '@tanstack/react-query';
import { IndianRupee, Download, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function StudentFees() {
  const { data: feeData, isLoading } = useQuery({
    queryKey: ['student-fees'],
    queryFn: () => api.get('/students/my/fees').then(r => r.data),
  });

  const feeStructure = feeData?.feeStructure;
  const installments = feeData?.installments || [];
  const payments = feeData?.payments || [];

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Fee Ledger</h1>
        <p className="text-muted-foreground">View your fee structure, installments, and payment history.</p>
      </div>

      {/* Fee Summary */}
      {feeStructure && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground mb-1">Total Fee</p>
              <p className="text-xl font-bold">{formatCurrency(feeStructure.totalFee)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground mb-1">Net Payable</p>
              <p className="text-xl font-bold">{formatCurrency(feeStructure.netPayable)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground mb-1">Paid</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(feeStructure.amountPaid)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground mb-1">Pending</p>
              <p className="text-xl font-bold text-yellow-600">{formatCurrency(feeStructure.amountPending)}</p>
            </CardContent>
          </Card>
          {(feeStructure.discount > 0) && (
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground mb-1">Discount</p>
                <p className="text-xl font-bold text-blue-600">{formatCurrency(feeStructure.discount)}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Installments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Installments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {installments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No installments found</p>
            ) : (
              <div className="space-y-3">
                {installments.map((inst) => (
                  <div key={inst._id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                        inst.status === 'Paid' ? 'bg-green-100 text-green-700' :
                        inst.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {inst.installmentNumber}
                      </div>
                      <div>
                        <p className="text-sm font-medium">Installment #{inst.installmentNumber}</p>
                        <p className="text-xs text-muted-foreground">Due: {new Date(inst.dueDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatCurrency(inst.amount)}</p>
                      <Badge variant={
                        inst.status === 'Paid' ? 'success' :
                        inst.status === 'Overdue' ? 'destructive' : 'warning'
                      } className="text-[10px]">
                        {inst.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-primary" />
              Payment History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No payments recorded yet</p>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment._id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">{formatCurrency(payment.amount)}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(payment.paymentDate).toLocaleDateString()} • {payment.paymentMode}
                      </p>
                      <p className="text-xs text-muted-foreground">Receipt: {payment.receiptNo}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success" className="text-[10px]">Paid</Badge>
                      <a 
                        href={payment.receiptUrl?.includes('/image/upload/') && payment.receiptUrl.includes('/s--') ? payment.receiptUrl : `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/fees/payment/${payment._id}/receipt?token=${sessionStorage.getItem('token') || ''}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm" title="Download Receipt">
                          <Download className="w-3 h-3" />
                        </Button>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
