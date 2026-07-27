import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IndianRupee, TrendingUp, Calendar, BarChart3, Download, CalendarRange } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as start of week
  return new Date(d.setDate(diff));
}

function getWeekLabel(date) {
  const weekStart = getWeekStart(date);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  return `${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${weekEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`;
}

export default function RevenueAnalytics() {
  const [chartType, setChartType] = useState('bar');
  const [year, setYear] = useState(new Date().getFullYear());
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  // Temporary state for date inputs - only applied when user clicks Apply
  const [tempDateFrom, setTempDateFrom] = useState('');
  const [tempDateTo, setTempDateTo] = useState('');

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (!dateFrom && !dateTo) params.set('year', year.toString());
    return params.toString();
  }, [dateFrom, dateTo, year]);

  const { data: revenueData, isLoading } = useQuery({
    queryKey: ['revenue-stats', queryParams],
    queryFn: () => api.get(`/fees/revenue?${queryParams}`).then(r => r.data),
  });

  const monthlyData = revenueData?.monthlyBreakdown?.map(m => ({
    name: new Date(m.year, m.month - 1).toLocaleString('default', { month: 'short' }),
    revenue: m.total,
    fullName: new Date(m.year, m.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' }),
    month: m.month,
    year: m.year,
  })) || [];

  // Build chart data: weekly if single month, otherwise monthly
  const chartData = useMemo(() => {
    const isSingleMonth = revenueData?.isSingleMonth && revenueData?.weeklyBreakdown?.length > 0;
    if (isSingleMonth) {
      // Build week labels from the first payment in each group
      const from = new Date(dateFrom);
      return revenueData.weeklyBreakdown.map((w, i) => {
        // Estimate week start from the month start + week offset
        const weekStart = new Date(from);
        weekStart.setDate(weekStart.getDate() + (i * 7));
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        return {
          name: `Week ${i + 1}`,
          label: `${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${weekEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
          revenue: w.total,
          fullName: `Week ${i + 1} (${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${weekEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })})`,
        };
      });
    }
    return monthlyData;
  }, [revenueData, monthlyData, dateFrom]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const handleApplyDateRange = () => {
    setDateFrom(tempDateFrom);
    setDateTo(tempDateTo);
  };

  const handleClearDateRange = () => {
    setDateFrom('');
    setDateTo('');
    setTempDateFrom('');
    setTempDateTo('');
    setYear(new Date().getFullYear());
  };

  const handleExportCSV = () => {
      // When no date range, export full year detailed data
      const exportUrl = `/fees/revenue/detailed?dateFrom=${year}-01-01&dateTo=${year}-12-31`;
      window.open(exportUrl, '_blank');
    };

    const handleDateRangeExport = async () => {
          // If no date range selected, export full year
          const from = dateFrom || `${year}-01-01`;
          const to = dateTo || `${year}-12-31`;

          // Fetch detailed payment data for the date range
          try {
            const response = await api.get(`/fees/revenue/detailed?dateFrom=${from}&dateTo=${to}`);
            const payments = response.data?.payments || [];

            if (payments.length === 0) {
              alert('No payment data found for the selected range');
              return;
            }

            // Group payments by month
            const monthGroups = {};
            payments.forEach(p => {
              const date = new Date(p.paymentDate);
              const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
              if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = { payments: [], total: 0 };
              }
              monthGroups[monthKey].payments.push(p);
              monthGroups[monthKey].total += p.amount;
            });

            // Build CSV with monthly sections and student details
            // Format: Month	Revenue
            // Feb-26	55810
            // date student-name fees-amount installment-num
            // date student-name fees-amount installment-num
            // Using tab-delimited for cleaner alignment
            const rows = ['Month	Revenue'];

            Object.keys(monthGroups).sort().forEach(monthKey => {
              const monthData = monthGroups[monthKey];
              const [year, month] = monthKey.split('-');
              const monthLabel = new Date(year, month - 1).toLocaleString('default', { month: 'short', year: '2-digit' });

              // Month header row with total revenue
              rows.push(`${monthLabel}	${monthData.total}`);

              // Student detail rows under month - format: date student-name fees-amount installment-num
              monthData.payments.forEach(p => {
                const student = p.student || {};
                const paymentDate = new Date(p.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
                const installmentNumber = p.installment?.installmentNumber || 'N/A';
                rows.push([
                  paymentDate,
                  student.name || 'N/A',
                  p.amount,
                  installmentNumber
                ].join('	'));
              });

              // Empty row separator
              rows.push('');
            });

            const csv = rows.join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `revenue-detailed-${from}-to-${to}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          } catch (error) {
            console.error('Export failed:', error);
            alert('Failed to export detailed data');
          }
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
          <h1 className="text-2xl font-display font-bold text-foreground">Revenue Analytics</h1>
          <p className="text-sm text-muted-foreground/60">Track your academy's financial performance and trends.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleDateRangeExport}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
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
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Revenue Trend
            </CardTitle>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex bg-surface rounded-lg p-0.5">
                <button onClick={() => setChartType('bar')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${chartType === 'bar' ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground'}`}
                >
                  Bar
                </button>
                <button onClick={() => setChartType('line')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${chartType === 'line' ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground'}`}
                >
                  Line
                </button>
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">From:</label>
                <DatePicker
                  value={tempDateFrom}
                  onChange={e => setTempDateFrom(e.target.value)}
                  className="w-40 h-8 text-sm"
                  max={new Date().toISOString().split('T')[0]}
                />
                <label className="text-xs text-muted-foreground">To:</label>
                <DatePicker
                  value={tempDateTo}
                  onChange={e => setTempDateTo(e.target.value)}
                  className="w-40 h-8 text-sm"
                  max={new Date().toISOString().split('T')[0]}
                />
                <Button variant="primary" size="sm" onClick={handleApplyDateRange} disabled={!tempDateFrom || !tempDateTo || isLoading}>
                  Apply
                </Button>
                <Button variant="ghost" size="sm" onClick={handleClearDateRange}>
                  <CalendarRange className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              </div>

              {/* Year selector (only shown when no date range selected) */}
              {!dateFrom && !dateTo && (
                <Select value={year} onChange={e => setYear(parseInt(e.target.value))} className="w-24">
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </Select>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
                      <Skeleton className="h-[350px] w-full rounded-xl" />
                    ) : chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={350}>
                        {/* Show weekly bar/line chart when single month selected, otherwise monthly chart */}
                        {revenueData?.isSingleMonth && chartData.length > 0 ? (
                          chartType === 'bar' ? (
                            <BarChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe5" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                              <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                              <Tooltip formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                                contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                              <Bar dataKey="revenue" fill="#235347" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          ) : (
                            <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                              <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                              <Tooltip formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                                contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                              <Line type="monotone" dataKey="revenue" stroke="#235347" strokeWidth={2} dot={{ fill: '#235347', r: 4 }} />
                            </LineChart>
                          )
                        ) : chartType === 'bar' ? (
                          <BarChart data={chartData}>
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
            <div className="h-64 flex items-center justify-center text-muted-foreground">No revenue data available for selected period</div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}