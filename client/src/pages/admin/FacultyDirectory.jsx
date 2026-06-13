import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Mail, Phone, BookOpen, X } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import toast from 'react-hot-toast';

export default function FacultyDirectory() {
  const [showModal, setShowModal] = useState(false);
  const [newFaculty, setNewFaculty] = useState({ name: '', email: '', mobile: '', specialization: '', status: 'Active' });
  const queryClient = useQueryClient();

  const { data: facultyData, isLoading } = useQuery({
    queryKey: ['faculty'],
    queryFn: () => api.get('/faculty').then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/faculty', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      toast.success('Faculty member added successfully');
      setShowModal(false);
      setNewFaculty({ name: '', email: '', mobile: '', specialization: '', status: 'Active' });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newFaculty.name || !newFaculty.mobile) {
      toast.error('Name and mobile are required');
      return;
    }
    createMutation.mutate({
      name: newFaculty.name,
      email: newFaculty.email || undefined,
      mobile: newFaculty.mobile,
      specialization: newFaculty.specialization ? newFaculty.specialization.split(',').map(s => s.trim()) : [],
    });
  };

  const faculty = facultyData || [];

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  const getAvatarColor = (name) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];
    return colors[name?.charCodeAt(0) % colors.length || 0];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Faculty Directory</h1>
          <p className="text-muted-foreground">Manage teaching staff and their batch assignments.</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          + Add Faculty
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : faculty.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            No faculty members found. Add your first faculty member.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {faculty.map((f) => (
            <Card key={f._id} className="hover:shadow-card-hover transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full ${getAvatarColor(f.name)} flex items-center justify-center text-white font-semibold`}>
                      {f.photo ? (
                        <img src={f.photo} alt={f.name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        getInitials(f.name)
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold">{f.name}</h3>
                      <p className="text-xs text-muted-foreground">{f.specialization?.join(', ') || 'General'}</p>
                    </div>
                  </div>
                  <Badge variant={f.status === 'Active' ? 'success' : 'secondary'}>{f.status}</Badge>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4" /><span>{f.mobile}</span>
                  </div>
                  {f.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4" /><span>{f.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="w-4 h-4" /><span>{f.activeBatches || 0} Active Batches</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Faculty Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 shadow-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-bold">Add Faculty Member</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium">Full Name *</label>
                <Input value={newFaculty.name} onChange={e => setNewFaculty(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Mobile *</label>
                <Input value={newFaculty.mobile} onChange={e => setNewFaculty(p => ({ ...p, mobile: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input type="email" value={newFaculty.email} onChange={e => setNewFaculty(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium">Specialization (comma separated)</label>
                <Input value={newFaculty.specialization} onChange={e => setNewFaculty(p => ({ ...p, specialization: e.target.value }))} placeholder="e.g. React, Node.js, MongoDB" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Adding...' : 'Add Faculty'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}