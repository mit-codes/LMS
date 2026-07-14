import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, ArrowRight, Sparkles, Mail, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import useAuthStore from '@/store/authStore';

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState('staff');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(email, password);
    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      {/* Left Panel - Dark Green Gradient */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden flex-col justify-between p-12 gradient-dark noise-overlay">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-accent/8 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-40 right-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/3 w-48 h-48 bg-accent/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
          <div className="absolute inset-0 pattern-grid opacity-20" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 glass-dark rounded-full px-4 py-2 mb-8">
            <span className="w-2 h-2 bg-accent rounded-full animate-pulse-soft" />
            <span className="text-white/90 text-sm font-medium tracking-wide">ENROLLING NOW</span>
          </div>

          <h1 className="text-5xl lg:text-6xl font-display font-bold text-white leading-[1.08] mb-6">
            Transform Your<br />
            <span className="text-gradient-mint">IT & Design Skills.</span>
          </h1>

          <p className="text-white/60 text-lg max-w-md leading-relaxed">
            Master industry-standard tools and techniques with expert-led courses designed for your career growth.
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            {['Expert-Led Training', 'Placement Assistance', 'Hands-on Projects'].map((feature, i) => (
              <motion.span
                key={feature}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-1.5 glass-dark rounded-full px-4 py-2 text-white/80 text-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                {feature}
              </motion.span>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-6 text-white/40 text-sm">
          <span className="hover:text-white/70 cursor-pointer transition-colors duration-200">Privacy</span>
          <span className="w-1 h-1 bg-white/20 rounded-full" />
          <span className="hover:text-white/70 cursor-pointer transition-colors duration-200">Terms</span>
          <span className="w-1 h-1 bg-white/20 rounded-full" />
          <span className="hover:text-white/70 cursor-pointer transition-colors duration-200">Support</span>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-8 bg-white relative">
        <div className="absolute inset-0 pattern-dots opacity-[0.015]" />

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md relative z-10"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-forest-700 flex items-center justify-center shadow-glow">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-foreground">Toptel Skill Academy</h1>
              <p className="text-xs text-muted-foreground/60">LMS & CRM Portal</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground mb-2">Welcome back</h2>
            <p className="text-muted-foreground/60">Sign in to access your dashboard</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-muted/40 rounded-xl p-1 mb-8">
            <button
              onClick={() => setActiveTab('staff')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 ease-apple ${
                activeTab === 'staff'
                  ? 'bg-white text-foreground shadow-soft'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Staff Login
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 ease-apple ${
                activeTab === 'student'
                  ? 'bg-white text-foreground shadow-soft'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Student Login
            </button>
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
              <label className="block text-sm font-medium text-foreground/80">
                {activeTab === 'staff' ? 'Email Address' : 'Student ID'}
              </label>
              <div className="relative group">
                <input
                  type={activeTab === 'staff' ? 'email' : 'text'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={activeTab === 'staff' ? 'admin@toptel.com' : 'TSA-2024-001'}
                  className="w-full h-12 pl-12 pr-4 rounded-xl border border-border/60 bg-white text-sm transition-all duration-200 ease-apple focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 focus:bg-white placeholder:text-muted-foreground/40"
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
                <button type="button" className="text-sm text-primary/70 hover:text-primary font-medium transition-colors duration-200">
                  Forgot Password?
                </button>
              </div>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-12 pr-12 rounded-xl border border-border/60 bg-white text-sm transition-all duration-200 ease-apple focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 focus:bg-white placeholder:text-muted-foreground/40"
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
              className="w-full h-12 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl transition-all duration-200 ease-apple disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-soft hover:shadow-elevated hover:translate-y-[-1px] active:translate-y-0 active:scale-[0.98] group"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
              <button className="text-primary font-semibold hover:text-primary-hover transition-colors duration-200 underline-offset-4 hover:underline">
                Request Portal Access
              </button>
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-border/30 flex items-center justify-center gap-4 text-sm text-muted-foreground/45">
            <span>English (US)</span>
            <span className="w-1 h-1 bg-border/60 rounded-full" />
            <span className="hover:text-foreground/60 cursor-pointer transition-colors duration-200">Help & Support</span>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground/35">
            © {new Date().getFullYear()} Toptel Skill Academy. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
