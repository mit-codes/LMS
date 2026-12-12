import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import AdminLayout from '@/components/layout/AdminLayout';
import StudentLayout from '@/components/layout/StudentLayout';
import ProtectedRoute from '@/components/ProtectedRoute';

// Lazy Loaded Core Pages
const LoginPage = lazy(() => import('@/pages/Login'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPassword'));
const HomePage = lazy(() => import('@/pages/HomePage'));
const NotFound = lazy(() => import('@/pages/NotFound'));

// Lazy Loaded Admin Pages
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const CRMInquiries = lazy(() => import('@/pages/admin/CRMInquiries'));
const LeadDetail = lazy(() => import('@/pages/admin/LeadDetail'));
const StudentDirectory = lazy(() => import('@/pages/admin/StudentDirectory'));
const StudentProfile = lazy(() => import('@/pages/admin/StudentProfile'));
const CoursesBatches = lazy(() => import('@/pages/admin/CoursesBatches'));
const BatchDetail = lazy(() => import('@/pages/admin/BatchDetail'));
const FacultyDirectory = lazy(() => import('@/pages/admin/FacultyDirectory'));
const AttendanceBoard = lazy(() => import('@/pages/admin/AttendanceBoard'));
const FeeManagement = lazy(() => import('@/pages/admin/FeeManagement'));
const ExpenseManagement = lazy(() => import('@/pages/admin/ExpenseManagement'));
const RevenueAnalytics = lazy(() => import('@/pages/admin/RevenueAnalytics'));
const AdminSettings = lazy(() => import('@/pages/admin/Settings'));

// Lazy Loaded Student Pages
const StudentDashboard = lazy(() => import('@/pages/student/Dashboard'));
const StudentMyProfile = lazy(() => import('@/pages/student/MyProfile'));
const StudentAttendance = lazy(() => import('@/pages/student/Attendance'));
const StudentFees = lazy(() => import('@/pages/student/FeesLedger'));
const StudentSchedule = lazy(() => import('@/pages/student/BatchSchedule'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3, // 3 minutes cache
      gcTime: 1000 * 60 * 10, // 10 minutes garbage collection
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[300px] h-full w-full">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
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
          <Route index element={<Navigate to="dashboard" replace />} />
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
          <Route path="expenses" element={<ExpenseManagement />} />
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
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentMyProfile />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="schedule" element={<StudentSchedule />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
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
