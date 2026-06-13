import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Save } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import toast from 'react-hot-toast';

export default function AttendanceBoard() {
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const queryClient = useQueryClient();

  const { data: batches } = useQuery({
    queryKey: ['batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });

  const { data: sessionData, refetch } = useQuery({
    queryKey: ['attendance-session', selectedBatch, selectedDate],
    queryFn: () => {
      if (!selectedBatch || !selectedDate) return null;
      const date = new Date(selectedDate).toISOString().split('T')[0];
      return api.get(`/attendance/batch/${selectedBatch}/date/${date}`).then(r => r.data);
    },
    enabled: !!selectedBatch && !!selectedDate,
  });

  const markMutation = useMutation({
    mutationFn: (data) => api.post('/attendance/mark', data),
    onSuccess: () => {
      toast.success('Attendance saved successfully');
      queryClient.invalidateQueries(['attendance-session']);
    },
    onError: (err) => toast.error(err.message),
  });

  const records = sessionData?.records || sessionData?.session?.records || [];

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
    setHasChanges(true);
  };

  const handleSave = () => {
    if (!selectedBatch || !selectedDate) {
      toast.error('Please select batch and date');
      return;
    }
    const recordsArray = records.map(r => ({
      studentId: r.studentId?._id || r.studentId,
      status: attendance[r.studentId?._id || r.studentId] || r.status || 'Present',
    }));
    markMutation.mutate({
      batchId: selectedBatch,
      date: selectedDate,
      records: recordsArray,
    });
    setHasChanges(false);
  };

  const handleDiscard = () => {
    setAttendance({});
    setHasChanges(false);
    toast.success('Changes discarded');
  };

  const counts = { Present: 0, Absent: 0, Late: 0 };
  records.forEach(r => {
    const status = attendance[r.studentId?._id || r.studentId] || r.status;
    if (status) counts[status] = (counts[status] || 0) + 1;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Daily Attendance Board</h1>
        <p className="text-muted-foreground">Mark and manage student attendance records for ongoing batches.</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">Select Batch</label>
              <Select value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)}>
                <option value="">Select a batch...</option>
                {batches?.map(b => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">Attendance Date</label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <Button onClick={() => refetch()} variant="outline">
              <RefreshCw className="w-4 h-4 mr-2" />
              Load Batch List
            </Button>
          </div>
        </CardContent>
      </Card>

      {records.length > 0 && (
        <>
          <Card>
            <CardContent className="p-4 flex items-center justify-between bg-surface/30">
              <div className="flex items-center gap-4 text-sm">
                <span className="font-medium">{batches?.find(b => b._id === selectedBatch)?.name || 'Selected Batch'}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{records.length} Students</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => {
                const allPresent = {};
                records.forEach(r => { allPresent[r.studentId?._id || r.studentId] = 'Present'; });
                setAttendance(allPresent);
                setHasChanges(true);
                toast.success('All marked Present');
              }}>
                Mark All Present
              </Button>
            </CardContent>
          </Card>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-surface/50">
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Roll No.</th>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student Name</th>
                    <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student ID</th>
                    <th className="text-right p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record, i) => {
                    const studentId = record.studentId?._id || record.studentId;
                    const currentStatus = attendance[studentId] || record.status;
                    return (
                      <tr key={studentId} className="border-b border-border">
                        <td className="p-4 text-sm font-medium">{String(i + 1).padStart(2, '0')}</td>
                        <td className="p-4 text-sm font-medium">{record.studentId?.name || 'Unknown'}</td>
                        <td className="p-4 text-sm text-muted-foreground">{record.studentId?.studentId || 'N/A'}</td>
                        <td className="p-4">
                          <div className="flex justify-end gap-2">
                            {['Present', 'Absent', 'Late'].map(status => (
                              <button
                                key={status}
                                onClick={() => handleStatusChange(studentId, status)}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                                  currentStatus === status
                                    ? status === 'Present' ? 'bg-green-500 text-white border-green-500'
                                    : status === 'Absent' ? 'bg-red-500 text-white border-red-500'
                                    : 'bg-orange-500 text-white border-orange-500'
                                    : 'border-border text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Summary Footer */}
          <Card className="sticky bottom-4">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Total Batch Size</p>
                    <p className="text-xl font-bold text-primary">{records.length} Students</p>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase">Present</p>
                      <p className="text-lg font-bold text-green-600">{counts.Present}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase">Absent</p>
                      <p className="text-lg font-bold text-red-600">{counts.Absent}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase">Late</p>
                      <p className="text-lg font-bold text-orange-500">{counts.Late}</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleDiscard} disabled={!hasChanges}>Discard Draft</Button>
                  <Button onClick={handleSave} disabled={markMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {markMutation.isPending ? 'Saving...' : 'Save Attendance Record'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!selectedBatch && (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            Select a batch and date to mark attendance
          </CardContent>
        </Card>
      )}
    </div>
  );
}
