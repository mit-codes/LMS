import { useQuery } from '@tanstack/react-query';
import { User, MapPin, GraduationCap, Users, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton';

export default function StudentMyProfile() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => api.get('/students/my/profile').then(r => r.data),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <SkeletonCard lines={3} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Profile not found
      </div>
    );
  }

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      {/* Header Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-xl font-bold">
              {profile.photo ? (
                <img src={profile.photo} alt={profile.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                getInitials(profile.name)
              )}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold">{profile.name}</h1>
                <Badge variant={profile.status === 'Active' ? 'success' : 'secondary'}>
                  {profile.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Student ID: <span className="font-mono text-primary">{profile.studentId}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Batch: {profile.batchId?.name || 'N/A'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Personal Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Full Name</p>
                <p className="text-sm font-medium">{profile.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Date of Birth</p>
                <p className="text-sm font-medium">{profile.dob ? new Date(profile.dob).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Gender</p>
                <p className="text-sm font-medium">{profile.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Mobile</p>
                <p className="text-sm font-medium">+91 {profile.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">WhatsApp</p>
                <p className="text-sm font-medium">{profile.whatsapp ? `+91 ${profile.whatsapp}` : 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Email</p>
                <p className="text-sm font-medium">{profile.email || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Education */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-primary" />
              Education Background
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Qualification</p>
                <p className="text-sm font-medium">{profile.qualification || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Institution</p>
                <p className="text-sm font-medium">{profile.institution || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Passing Year</p>
                <p className="text-sm font-medium">{profile.passingYear || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Address */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Address
            </CardTitle>
          </CardHeader>
          <CardContent>
            {profile.address ? (
              <div className="space-y-2">
                {profile.address.street && <p className="text-sm">{profile.address.street}</p>}
                <div className="flex gap-4">
                  {profile.address.city && <p className="text-sm">{profile.address.city}</p>}
                  {profile.address.state && <p className="text-sm">{profile.address.state}</p>}
                </div>
                {profile.address.pincode && <p className="text-sm">PIN: {profile.address.pincode}</p>}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No address provided</p>
            )}
          </CardContent>
        </Card>

        {/* Parent/Guardian */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Parent / Guardian
            </CardTitle>
          </CardHeader>
          <CardContent>
            {profile.parent?.name ? (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Name</p>
                    <p className="text-sm font-medium">{profile.parent.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Relation</p>
                    <Badge variant="secondary">{profile.parent.relation || 'N/A'}</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Mobile</p>
                  <p className="text-sm font-medium">+91 {profile.parent.mobile || 'N/A'}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No parent/guardian information</p>
            )}
          </CardContent>
        </Card>

        {/* Emergency Contact */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              Emergency Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            {profile.emergencyContact?.name ? (
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Name</p>
                  <p className="text-sm font-medium">{profile.emergencyContact.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Mobile</p>
                  <p className="text-sm font-medium">+91 {profile.emergencyContact.mobile || 'N/A'}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No emergency contact provided</p>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
