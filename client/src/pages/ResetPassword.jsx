import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight, KeyRound, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [tokenStatus, setTokenStatus] = useState(token ? 'checking' : 'invalid');

  useEffect(() => {
    let cancelled = false;

    const validateToken = async () => {
      try {
        await api.get(`/auth/reset-password/${token}/validate`);
        if (!cancelled) setTokenStatus('valid');
      } catch {
        if (!cancelled) setTokenStatus('invalid');
      }
    };

    if (token) validateToken();

    return () => { cancelled = true; };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await api.post(`/auth/reset-password/${token}`, { password: newPassword });
      toast.success(response.data?.message || 'Password reset successfully!');
      setIsSuccess(true);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to reset password. Link may be invalid or expired.');
    } finally {
      setIsSubmitting(false);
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
            <span className="text-amber-300 text-xs font-semibold tracking-wider uppercase">SECURITY PORTAL</span>
          </div>

          <h1 className="text-5xl lg:text-6xl font-display font-bold text-white leading-[1.08] mb-6">
            Secure Your<br />
            <span className="text-gradient-gold">Academy Account.</span>
          </h1>

          <p className="text-slate-300 text-lg max-w-md leading-relaxed">
            Create a strong new password to regain full access to your Toptel Skill Academy dashboard.
          </p>
        </motion.div>

        <div className="relative z-10 flex items-center gap-6 text-slate-400 text-sm">
          <span>Toptel Skill Academy © {new Date().getFullYear()}</span>
        </div>
      </div>

      {/* Right Panel - Reset Form */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-8 bg-white relative">
        <div className="absolute inset-0 pattern-dots opacity-[0.02]" />

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md relative z-10"
        >
          {isSuccess ? (
            <div className="text-center py-8 space-y-6">
              <div className="w-16 h-16 bg-emerald-100 border border-emerald-300 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-md">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl font-display font-bold text-slate-900 mb-2">Password Reset Complete!</h2>
                <p className="text-slate-600 text-sm">
                  Your password has been successfully updated. You can now log in using your new credentials.
                </p>
              </div>

              <button
                onClick={() => navigate('/login')}
                className="w-full h-12 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
              >
                Proceed to Login
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : tokenStatus === 'checking' ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-10 h-10 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">Checking your reset link...</p>
            </div>
          ) : tokenStatus === 'invalid' ? (
            <div className="text-center py-8 space-y-6">
              <div className="w-16 h-16 bg-red-50 border border-red-200 rounded-full flex items-center justify-center mx-auto text-red-600 shadow-md">
                <AlertTriangle className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl font-display font-bold text-slate-900 mb-2">Link Expired or Invalid</h2>
                <p className="text-slate-600 text-sm">
                  This password reset link is no longer valid. Reset links expire after 15 minutes and can only be used once.
                </p>
              </div>

              <button
                onClick={() => navigate('/login')}
                className="w-full h-12 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
              >
                Request a New Link
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <div className="w-12 h-12 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center text-amber-600 mb-4">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h2 className="text-3xl font-display font-bold text-foreground mb-2">Reset Your Password</h2>
                <p className="text-muted-foreground/70">Enter a new secure password below.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-foreground/80">New Password</label>
                  <div className="relative group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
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

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-foreground/80">Confirm New Password</label>
                  <div className="relative group">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full h-12 pl-12 pr-12 rounded-xl border border-border/60 bg-white text-sm transition-all duration-200 ease-apple focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary focus:bg-white placeholder:text-muted-foreground/40"
                      required
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/40 transition-colors duration-200 group-focus-within:text-primary">
                      <Lock className="w-[18px] h-[18px]" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/40 hover:text-foreground transition-colors duration-200"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl transition-all duration-200 ease-apple disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-elevated hover:shadow-glow hover:translate-y-[-1px] active:translate-y-0 active:scale-[0.98] group"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      Update Password
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-8 text-center">
                <Link to="/login" className="text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors">
                  ← Back to Login
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
