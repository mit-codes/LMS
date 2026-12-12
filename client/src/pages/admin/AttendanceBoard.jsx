import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Filter, Edit, BookOpen, UserCheck, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import AttendanceAlertsModal from '@/pages/admin/AttendanceAlertsModal';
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
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [topicError, setTopicError] = useState(false);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const queryClient = useQueryClient();

  const today = new Date().toISOString().split('T')[0];
  const isPastDate = appliedDate && appliedDate < today;

  const { data: alertsData } = useQuery({
    queryKey: ['attendance-alerts-count'],
    queryFn: () => api.get('/attendance/alerts').then(r => r.data),
  });
  const alertsCount = alertsData?.length || 0;

  const { data: batches } = useQuery({
    queryKey: ['batches'],
    queryFn: () => api.get('/batches').then(r => r.data),
  });

  const { data: batchDetail } = useQuery({
    queryKey: ['batch', appliedBatch],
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

  const course = batchDetail?.courseId || {};
  const concepts = course?.concepts || [];
  const faculties = batchDetail?.facultyIds?.length > 0
    ? batchDetail.facultyIds
    : (batchDetail?.facultyId ? [batchDetail.facultyId] : []);
  const hasMultipleFaculty = faculties.length > 1;

  useEffect(() => {
    if (sessionData) {
      const sess = sessionData.session || sessionData;
      if (sess?.topic) setSelectedTopic(sess.topic);
      if (sess?.facultyId) setSelectedFaculty(sess.facultyId._id || sess.facultyId);
    }
  }, [sessionData]);

  const markMutation = useMutation({
    mutationFn: (data) => api.post('/attendance/mark', data),
    onSuccess: () => {
      toast.success('Attendance saved successfully');
      queryClient.invalidateQueries({ queryKey: ['attendance-session', appliedBatch, appliedDate] });
      queryClient.invalidateQueries({ queryKey: ['batch', appliedBatch] });
      setIsEditing(false);
      setHasChanges(false);
      setTopicError(false);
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
    setSelectedTopic('');
    setSelectedFaculty('');
    setTopicError(false);
    setHasChanges(false);
    setIsEditing(false);
  };

  const handleClearFilters = () => {
    setPendingBatch('');
    setPendingDate(new Date().toISOString().split('T')[0]);
    setAppliedBatch('');
    setAppliedDate('');
    setAttendance({});
    setSelectedTopic('');
    setSelectedFaculty('');
    setTopicError(false);
    setHasChanges(false);
    setIsEditing(false);
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
    setHasChanges(true);
  };

  const handleTopicChange = (topic) => {
    setSelectedTopic(topic);
    if (topic) setTopicError(false);
    setHasChanges(true);
  };

  const handleFacultyChange = (facId) => {
    setSelectedFaculty(facId);
    setHasChanges(true);
  };

  const handleSave = () => {
    if (!appliedBatch || !appliedDate) {
      toast.error('Please select batch and date');
      return;
    }

    if (!selectedTopic || !selectedTopic.trim()) {
      toast.error('Please select a topic before submitting attendance!');
      setTopicError(true);
      return;
    }

    if (hasMultipleFaculty && !selectedFaculty && !sessionData?.session?.facultyId) {
      toast.error('Please select faculty for this session');
      return;
    }

    const effectiveFaculty = hasMultipleFaculty
      ? selectedFaculty
      : (faculties[0]?._id || faculties[0] || undefined);

    const facultyObj = faculties.find(f => (f._id || f) === effectiveFaculty);
    const markedByName = facultyObj?.name || (typeof effectiveFaculty === 'string' ? effectiveFaculty : 'Admin');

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
      facultyId: effectiveFaculty,
      markedBy: markedByName,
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

  const selectedBatchObj = batches?.find(b => b._id === appliedBatch);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Daily Attendance Board</h1>
          <p className="text-sm text-muted-foreground/60">Mark and manage student attendance records for ongoing batches.</p>
        </div>
        {alertsCount > 0 && (
          <Button
            variant="outline"
            onClick={() => setShowAlertsModal(true)}
            className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 flex items-center gap-2 shadow-xs"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 animate-pulse" />
            <span className="font-semibold">{alertsCount} Student{alertsCount !== 1 ? 's' : ''} Below 75% Attendance</span>
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-sm font-medium mb-2">Select Batch *</label>
              <Select value={pendingBatch} onChange={(e) => setPendingBatch(e.target.value)}>
                <option value="">Select a batch...</option>
                {batches?.filter(b => b.status === 'Active').map(b => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">Attendance Date</label>
              <DatePicker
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
          {/* Session Header Card (with Batch Name, Date, Topic & Faculty Selectors) */}
          <Card>
            <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface/30">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-semibold text-base text-foreground">
                  {selectedBatchObj?.name || batchDetail?.name || 'Selected Batch'}
                </span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">
                  {new Date(appliedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
                {isPastDate && !isEditing && (
                  <span className="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-medium">Read Only</span>
                )}
                {isPastDate && isEditing && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">Editing Past Record</span>
                )}
              </div>

              {/* Topic & Faculty Dropdowns */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[200px]">
                  <Select
                    value={selectedTopic}
                    onChange={(e) => handleTopicChange(e.target.value)}
                    disabled={isPastDate && !isEditing}
                    className={topicError ? 'border-red-500 ring-2 ring-red-200' : ''}
                  >
                    <option value="">Select Topic *</option>
                    {concepts.map(c => (
                      <option key={c._id || c.name} value={c.name}>{c.name}</option>
                    ))}
                  </Select>
                  {topicError && (
                    <p className="text-[11px] text-red-500 mt-1 font-medium">* Select a topic first</p>
                  )}
                </div>

                {hasMultipleFaculty && (
                  <div className="min-w-[180px]">
                    <Select
                      value={selectedFaculty}
                      onChange={(e) => handleFacultyChange(e.target.value)}
                      disabled={isPastDate && !isEditing}
                    >
                      <option value="">Select Faculty *</option>
                      {faculties.map(f => (
                        <option key={f._id || f} value={f._id || f}>{f.name || f}</option>
                      ))}
                    </Select>
                  </div>
                )}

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
                                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${currentStatus === status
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
          <Card className="sticky bottom-1">
            <CardContent className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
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

      {/* Attendance Low Percentage Alerts Modal */}
      <AttendanceAlertsModal isOpen={showAlertsModal} onClose={() => setShowAlertsModal(false)} />
    </motion.div>
  );
}
