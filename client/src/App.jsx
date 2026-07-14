import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';
import AdminLayout from '@/components/layout/AdminLayout';
import StudentLayout from '@/components/layout/StudentLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import LoginPage from '@/pages/Login';
import HomePage from '@/pages/HomePage';
import NotFound from '@/pages/NotFound';

// Admin Pages
import AdminDashboard from '@/pages/admin/Dashboard';
import CRMInquiries from '@/pages/admin/CRMInquiries';
import LeadDetail from '@/pages/admin/LeadDetail';
import StudentDirectory from '@/pages/admin/StudentDirectory';
import StudentProfile from '@/pages/admin/StudentProfile';
import CoursesBatches from '@/pages/admin/CoursesBatches';
import BatchDetail from '@/pages/admin/BatchDetail';
import FacultyDirectory from '@/pages/admin/FacultyDirectory';
import AttendanceBoard from '@/pages/admin/AttendanceBoard';
import FeeManagement from '@/pages/admin/FeeManagement';
import RevenueAnalytics from '@/pages/admin/RevenueAnalytics';
import AdminSettings from '@/pages/admin/Settings';

// Student Pages
import StudentDashboard from '@/pages/student/Dashboard';
import StudentMyProfile from '@/pages/student/MyProfile';
import StudentAttendance from '@/pages/student/Attendance';
import StudentFees from '@/pages/student/FeesLedger';
import StudentSchedule from '@/pages/student/BatchSchedule';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<HomePage />} />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="crm" element={<CRMInquiries />} />
          <Route path="crm/:id" element={<LeadDetail />} />
          <Route path="students" element={<StudentDirectory />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="batches" element={<CoursesBatches />} />
          <Route path="batches/:id" element={<BatchDetail />} />
          <Route path="faculty" element={<FacultyDirectory />} />
          <Route path="attendance" element={<AttendanceBoard />} />
          <Route path="fees" element={<FeeManagement />} />
          <Route path="revenue" element={<RevenueAnalytics />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Student Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentMyProfile />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="schedule" element={<StudentSchedule />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AnimatedRoutes />
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
