import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, ArrowRight, Sparkles, Mail, Lock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    const result = await login(email, password);
    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } else {
      toast.error(result.message || 'Invalid credentials. Please try again.');
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      toast.error('Please enter your email or Student ID');
      return;
    }
    setIsSubmittingForgot(true);
    try {
      const response = await api.post('/auth/forgot-password', { identifier: forgotEmail.trim() });
      toast.success(response.data?.message || 'If the account exists, a reset link has been sent.');
      setShowForgotPasswordModal(false);
      setForgotEmail('');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to send reset email. Please try again.');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-[#090a0e]">
      {/* Left Panel - Dark Obsidian & Gold Theme */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden flex-col justify-between p-12 bg-[#0f1117] border-r border-amber-500/15 noise-overlay">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-40 right-20 w-96 h-96 bg-amber-400/8 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/3 w-56 h-56 bg-amber-600/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
          <div className="absolute inset-0 pattern-grid opacity-20" />
        </div>

        {/* Top Brand Logo */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <div className="inline-block p-2 rounded-2xl bg-white/95 border border-amber-500/30 shadow-glow">
            <img
              src="/logo-Toptel-Skill-Academy-White-BG.webp"
              alt="Toptel Skill Academy"
              className="h-10 w-auto object-contain max-w-[200px]"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 my-auto py-8"
        >
          <div className="inline-flex items-center gap-2 glass-dark rounded-full px-4 py-2 mb-8 border border-amber-500/30">
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse-soft" />
            <span className="text-amber-300 text-xs font-semibold tracking-wider uppercase">ENROLLING NOW</span>
          </div>

          <h1 className="text-5xl lg:text-6xl font-display font-bold text-white leading-[1.08] mb-6">
            Transform Your<br />
            <span className="text-gradient-gold">IT & Design Skills.</span>
          </h1>

          <p className="text-slate-300 text-lg max-w-md leading-relaxed">
            Master industry-standard tools and techniques with expert-led courses designed for your career growth.
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            {['Expert-Led Training', 'Placement Assistance', 'Hands-on Projects'].map((feature, i) => (
              <motion.span
                key={feature}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-1.5 glass-dark rounded-full px-4 py-2 text-slate-200 text-sm border border-amber-500/20"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                {feature}
              </motion.span>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-6 text-slate-400 text-sm">
          <span
            onClick={() => toast('Privacy Policy: Toptel Skill Academy protects all user and student personal data strictly.', { icon: '🔒' })}
            className="hover:text-amber-400 cursor-pointer transition-colors duration-200"
          >
            Privacy
          </span>
          <span className="w-1 h-1 bg-amber-500/30 rounded-full" />
          <span
            onClick={() => toast('Terms of Service: Access to portal accounts is strictly reserved for enrolled students & staff.', { icon: '📜' })}
            className="hover:text-amber-400 cursor-pointer transition-colors duration-200"
          >
            Terms
          </span>
          <span className="w-1 h-1 bg-amber-500/30 rounded-full" />
          <span
            onClick={() => toast('Support: Email support@toptelskillacademy.com or contact administration.', { icon: '💬' })}
            className="hover:text-amber-400 cursor-pointer transition-colors duration-200"
          >
            Support
          </span>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-8 bg-white relative">
        <div className="absolute inset-0 pattern-dots opacity-[0.02]" />

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md relative z-10"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="p-2 rounded-xl bg-white border border-amber-500/30 shadow-md">
              <img
                src="/logo-Toptel-Skill-Academy-White-BG.webp"
                alt="Toptel Skill Academy"
                className="h-9 w-auto object-contain"
              />
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground mb-2">Welcome back</h2>
            <p className="text-muted-foreground/70">Sign in to access your dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 rounded-xl bg-destructive/8 text-destructive text-sm flex items-center gap-3 border border-destructive/10"
              >
                <div className="w-2 h-2 bg-destructive rounded-full shrink-0" />
                {error}
              </motion.div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground/80">Email Address</label>
              <div className="relative group">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearError(); }}
                  placeholder="admin@toptel.com"
                  className="w-full h-12 pl-12 pr-4 rounded-xl border border-border/60 bg-white text-sm transition-all duration-200 ease-apple focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary focus:bg-white placeholder:text-muted-foreground/40"
                  required
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/40 transition-colors duration-200 group-focus-within:text-primary">
                  <Mail className="w-[18px] h-[18px]" />
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground/80">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setShowForgotPasswordModal(true);
                  }}
                  className="text-sm text-amber-600 hover:text-amber-700 font-medium transition-colors duration-200"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-12 pr-12 rounded-xl border border-border/60 bg-white text-sm transition-all duration-200 ease-apple focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary focus:bg-white placeholder:text-muted-foreground/40"
                  required
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/40 transition-colors duration-200 group-focus-within:text-primary">
                  <Lock className="w-[18px] h-[18px]" />
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/40 hover:text-foreground transition-colors duration-200"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl transition-all duration-200 ease-apple disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-elevated hover:shadow-glow hover:translate-y-[-1px] active:translate-y-0 active:scale-[0.98] group"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground/60">
              Need a portal account?{' '}
              <button
                type="button"
                onClick={() => toast('Please contact your academy administrator or visit the front desk for portal credentials.', { icon: 'ℹ️' })}
                className="text-primary font-semibold hover:text-primary-hover transition-colors duration-200 underline-offset-4 hover:underline"
              >
                Request Portal Access
              </button>
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-border/30 flex items-center justify-center gap-4 text-sm text-muted-foreground/45">
            <span>English (US)</span>
            <span className="w-1 h-1 bg-border/60 rounded-full" />
            <span
              onClick={() => toast('For help and support, please contact the Toptel IT desk or email support@toptelskillacademy.com', { icon: '💬' })}
              className="hover:text-foreground/60 cursor-pointer transition-colors duration-200"
            >
              Help & Support
            </span>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground/35">
            © {new Date().getFullYear()} Toptel Skill Academy. All rights reserved.
          </p>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      {createPortal(
        <AnimatePresence>
          {showForgotPasswordModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
              onClick={() => setShowForgotPasswordModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-100 relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-600">
                      <Mail className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 font-display">Forgot Password</h3>
                  </div>
                  <button
                    onClick={() => setShowForgotPasswordModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-sm text-slate-600 mb-6">
                  Enter your registered email address or Student ID below. We'll send a password reset link to the email on your account.
                </p>

                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Email or Student ID</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="your.email@example.com or TSA-2025-001"
                        className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                        required
                      />
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordModal(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingForgot}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center gap-2"
                    >
                      {isSubmittingForgot ? (
                        <>
                          <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                          Sending...
                        </>
                      ) : (
                        'Send Reset Link'
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

