import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IndianRupee, TrendingUp, Calendar, BarChart3, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function RevenueAnalytics() {
  const [chartType, setChartType] = useState('bar');
  const [year, setYear] = useState(new Date().getFullYear());

  const { data: revenueData, isLoading } = useQuery({
    queryKey: ['revenue-stats', year],
    queryFn: () => api.get(`/fees/revenue?year=${year}`).then(r => r.data),
  });

  const monthlyData = revenueData?.monthlyBreakdown?.map(m => ({
    name: new Date(m.year, m.month - 1).toLocaleString('default', { month: 'short' }),
    revenue: m.total,
    fullName: new Date(m.year, m.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' }),
  })) || [];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Revenue Analytics</h1>
          <p className="text-sm text-muted-foreground/60">Track your academy's financial performance and trends.</p>
        </div>
        <Button variant="outline" onClick={() => {
          const csv = [['Month', 'Revenue']].concat(monthlyData.map(d => [d.fullName, d.revenue])).map(r => r.join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'revenue-report.csv'; a.click();
          URL.revokeObjectURL(url);
        }}>
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <IndianRupee className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Today</p>
                <p className="text-xl font-bold">{formatCurrency(revenueData?.revenueToday || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">This Month</p>
                <p className="text-xl font-bold">{formatCurrency(revenueData?.revenueThisMonth || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">This Year</p>
                <p className="text-xl font-bold">{formatCurrency(revenueData?.revenueThisYear || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
                <IndianRupee className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pending</p>
                <p className="text-xl font-bold text-yellow-600">{formatCurrency(revenueData?.pendingTotal || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Revenue Trend
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="flex bg-surface rounded-lg p-0.5">
                <button onClick={() => setChartType('bar')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${chartType === 'bar' ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                  Bar
                </button>
                <button onClick={() => setChartType('line')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${chartType === 'line' ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                  Line
                </button>
              </div>
              <Select value={year} onChange={e => setYear(parseInt(e.target.value))} className="w-24">
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[350px] w-full rounded-xl" />
          ) : monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={350}>
              {chartType === 'bar' ? (
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe5" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="revenue" fill="#235347" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Line type="monotone" dataKey="revenue" stroke="#235347" strokeWidth={2} dot={{ fill: '#235347', r: 4 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground">No revenue data available</div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}