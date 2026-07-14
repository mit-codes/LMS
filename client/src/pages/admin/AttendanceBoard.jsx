import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Filter, Edit, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import toast from 'react-hot-toast';

export default function AttendanceBoard() {
  const [pendingBatch, setPendingBatch] = useState('');
  const [pendingDate, setPendingDate] = useState(new Date().toISOString().split('T')[0]);
  const [appliedBatch, setAppliedBatch] = useState('');
  const [appliedDate, setAppliedDate] = useState('');
  const [attendance, setAttendance] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState('');
  const queryClient = useQueryClient();

  const today = new Date().toISOString().split('T')[0];
  const isPastDate = appliedDate && appliedDate < today;

  const { data: batches } = useQuery({
    queryKey: ['batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });

  const { data: courseData } = useQuery({
    queryKey: ['course', appliedBatch],
    queryFn: () => {
      if (!appliedBatch) return null;
      return api.get(`/batches/${appliedBatch}`).then(r => r.data);
    },
    enabled: !!appliedBatch,
  });

  const { data: sessionData } = useQuery({
    queryKey: ['attendance-session', appliedBatch, appliedDate],
    queryFn: () => {
      if (!appliedBatch || !appliedDate) return null;
      const date = new Date(appliedDate).toISOString().split('T')[0];
      return api.get(`/attendance/batch/${appliedBatch}/date/${date}`).then(r => r.data);
    },
    enabled: !!appliedBatch && !!appliedDate,
  });

  const course = courseData?.courseId || {};
  const concepts = course?.concepts || [];

  const markMutation = useMutation({
    mutationFn: (data) => api.post('/attendance/mark', data),
    onSuccess: () => {
      toast.success('Attendance saved successfully');
      queryClient.invalidateQueries({ queryKey: ['attendance-session', appliedBatch, appliedDate] });
      setIsEditing(false);
      setHasChanges(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const records = sessionData?.records || sessionData?.session?.records || [];

  const handleApplyFilters = () => {
    if (!pendingBatch) {
      toast.error('Please select a batch');
      return;
    }
    setAppliedBatch(pendingBatch);
    setAppliedDate(pendingDate);
    setAttendance({});
    setHasChanges(false);
    setIsEditing(false);
  };

  const handleClearFilters = () => {
    setPendingBatch('');
    setPendingDate(new Date().toISOString().split('T')[0]);
    setAppliedBatch('');
    setAppliedDate('');
    setAttendance({});
    setHasChanges(false);
    setIsEditing(false);
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
    setHasChanges(true);
  };

  const handleTopicChange = (topic) => {
    setSelectedTopic(topic);
    setHasChanges(true);
  };

  const handleSave = () => {
    if (!appliedBatch || !appliedDate) {
      toast.error('Please select batch and date');
      return;
    }
    const recordsArray = records.map(r => ({
      studentId: r.studentId?._id || r.studentId,
      status: attendance[r.studentId?._id || r.studentId] || r.status || 'Present',
      topic: selectedTopic || r.topic || '',
      conceptId: selectedTopic || r.conceptId || '',
    }));
    markMutation.mutate({
      batchId: appliedBatch,
      date: appliedDate,
      topic: selectedTopic,
      conceptId: selectedTopic,
      records: recordsArray,
    });
  };

  const handleDiscard = () => {
    setAttendance({});
    setHasChanges(false);
    setIsEditing(false);
    toast.success('Changes discarded');
  };

  const counts = { Present: 0, Absent: 0, Late: 0 };
  records.forEach(r => {
    const status = attendance[r.studentId?._id || r.studentId] || r.status;
    if (status) counts[status] = (counts[status] || 0) + 1;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Daily Attendance Board</h1>
        <p className="text-sm text-muted-foreground/60">Mark and manage student attendance records for ongoing batches.</p>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">Select Batch *</label>
              <Select value={pendingBatch} onChange={(e) => setPendingBatch(e.target.value)}>
                <option value="">Select a batch...</option>
                {batches?.map(b => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </div>
            {appliedBatch && (
                          <div className="flex-1 min-w-[200px]">
                            <label className="block text-sm font-medium mb-2">Lecture Topic *</label>
                            <Select value={selectedTopic} onChange={(e) => handleTopicChange(e.target.value)}>
                              {concepts.length > 0 ? (
                                <>
                                  <option value="">Select topic...</option>
                                  {concepts.map(c => (
                                    <option key={c.name} value={c.name}>{c.name}</option>
                                  ))}
                                </>
                              ) : (
                                <option value="">-- No topic selected --</option>
                              )}
                            </Select>
                          </div>
                        )}
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">Attendance Date</label>
              <Input
                type="date"
                value={pendingDate}
                onChange={(e) => setPendingDate(e.target.value)}
                max={today}
              />
            </div>
            <Button variant="default" onClick={handleApplyFilters}>
              <Filter className="w-4 h-4 mr-2" />
              Apply Filters
            </Button>
            <Button variant="outline" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {records.length > 0 && (
        <>
          {/* Session Info Bar */}
          <Card>
            <CardContent className="p-4 flex items-center justify-between bg-surface/30">
              <div className="flex items-center gap-4 text-sm">
                <span className="font-medium">{batches?.find(b => b._id === appliedBatch)?.name || 'Selected Batch'}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{new Date(appliedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{records.length} Students</span>
                {selectedTopic && (
                  <>
                    <span className="text-muted-foreground">•</span>
                    <span className="font-medium text-primary flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> {selectedTopic}
                    </span>
                  </>
                )}
                {isPastDate && !isEditing && (
                  <span className="ml-2 px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-medium">Read Only</span>
                )}
                {isPastDate && isEditing && (
                  <span className="ml-2 px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">Editing Past Record</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isPastDate && !isEditing && (
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Past Record
                  </Button>
                )}
                {(!isPastDate || isEditing) && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const allPresent = {};
                    records.forEach(r => { allPresent[r.studentId?._id || r.studentId] = 'Present'; });
                    setAttendance(allPresent);
                    setHasChanges(true);
                    toast.success('All marked Present');
                  }}>
                    Mark All Present
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Attendance Table */}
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
                    const readOnly = isPastDate && !isEditing;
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
                                onClick={() => !readOnly && handleStatusChange(studentId, status)}
                                disabled={readOnly}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                                  currentStatus === status
                                    ? status === 'Present' ? 'bg-green-500 text-white border-green-500'
                                    : status === 'Absent' ? 'bg-red-500 text-white border-red-500'
                                    : 'bg-orange-500 text-white border-orange-500'
                                    : readOnly
                                      ? 'border-border text-muted-foreground opacity-60 cursor-not-allowed'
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
                  {selectedTopic && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase">Lecture Topic</p>
                      <p className="text-lg font-bold text-blue-600 flex items-center gap-1">
                        <BookOpen className="w-4 h-4" /> {selectedTopic}
                      </p>
                    </div>
                  )}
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
                  {(!isPastDate || isEditing) && (
                    <>
                      <Button variant="outline" onClick={handleDiscard} disabled={!hasChanges}>Discard Draft</Button>
                      <Button onClick={handleSave} disabled={markMutation.isPending || !hasChanges}>
                        <Save className="w-4 h-4 mr-2" />
                        {markMutation.isPending ? 'Saving...' : 'Save Attendance Record'}
                      </Button>
                    </>
                  )}
                  {isPastDate && !isEditing && (
                    <p className="text-sm text-muted-foreground italic">Past records are read-only. Click "Edit Past Record" to modify.</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {appliedBatch && appliedDate && records.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            No attendance records found for this batch on this date.
          </CardContent>
        </Card>
      )}

      {!appliedBatch && (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            Select a batch and date, then click "Apply Filters" to mark attendance.
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
