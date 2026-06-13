import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, ArrowRight, Sparkles } from 'lucide-react';
import useAuthStore from '@/store/authStore';

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState('staff');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [mounted] = useState(true);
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
      {/* Left Panel - Blue Gradient Background */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden flex-col justify-between p-12 gradient-primary noise-overlay">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-40 right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/3 w-48 h-48 bg-white/5 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
          {/* Grid Pattern Overlay */}
          <div className="absolute inset-0 pattern-dots opacity-10" />
        </div>

        <div className="relative z-10">
          <div className={`inline-flex items-center gap-2 glass-dark rounded-full px-4 py-2 mb-8 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-white text-sm font-medium tracking-wide">ENROLLING NOW</span>
          </div>
          
          <h1 className={`text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-6 transition-all duration-700 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            Transform Your<br />
            <span className="text-white/90">IT & Design Skills.</span>
          </h1>
          
          <p className={`text-white/80 text-lg max-w-md leading-relaxed transition-all duration-700 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            Master industry-standard tools and techniques with expert-led courses designed for your career growth.
          </p>

          {/* Feature Pills */}
          <div className={`flex flex-wrap gap-3 mt-8 transition-all duration-700 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            {['Expert-Led Training', 'Placement Assistance', 'Hands-on Projects'].map((feature) => (
              <span key={feature} className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 text-white/90 text-sm">
                <Sparkles className="w-3.5 h-3.5" />
                {feature}
              </span>
            ))}
          </div>
        </div>
        
        <div className={`relative z-10 flex items-center gap-6 text-white/60 text-sm transition-all duration-700 delay-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <span className="hover:text-white/90 cursor-pointer transition-colors">Privacy</span>
          <span className="w-1 h-1 bg-white/40 rounded-full" />
          <span className="hover:text-white/90 cursor-pointer transition-colors">Terms</span>
          <span className="w-1 h-1 bg-white/40 rounded-full" />
          <span className="hover:text-white/90 cursor-pointer transition-colors">Support</span>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-8 bg-white relative">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 pattern-dots opacity-[0.02]" />
        
        <div className={`w-full max-w-md relative z-10 transition-all duration-700 delay-300 ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'}`}>
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-foreground">Toptel Skill Academy</h1>
              <p className="text-xs text-muted-foreground">LMS & CRM Portal</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-1">Welcome back</h2>
            <p className="text-muted-foreground">Sign in to access your dashboard</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-surface rounded-xl p-1 mb-8">
            <button
              onClick={() => setActiveTab('staff')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                activeTab === 'staff'
                  ? 'bg-white text-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Staff Login
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                activeTab === 'student'
                  ? 'bg-white text-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Student Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-4 rounded-xl bg-destructive/10 text-destructive text-sm flex items-center gap-2 animate-scale-in">
                <div className="w-2 h-2 bg-destructive rounded-full" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                {activeTab === 'staff' ? 'Email Address' : 'Student ID'}
              </label>
              <div className="relative group">
                <input
                  type={activeTab === 'staff' ? 'email' : 'text'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={activeTab === 'staff' ? 'admin@toptel.com' : 'TSA-2024-001'}
                  className="w-full h-12 pl-12 pr-4 rounded-xl border border-border bg-white text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/30 group-hover:border-primary/20"
                  required
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Password</label>
                <button type="button" className="text-sm text-primary hover:text-primary/80 font-medium transition-colors">
                  Forgot Password?
                </button>
              </div>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-12 pr-12 rounded-xl border border-border bg-white text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/30 group-hover:border-primary/20"
                  required
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary transition-colors"
              />
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">Keep me signed in</span>
            </label>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 gradient-primary hover:opacity-90 text-white font-semibold rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-glow hover:shadow-glow-lg group"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              Need a portal account?{' '}
              <button className="text-primary font-semibold hover:text-primary/80 transition-colors underline-offset-4 hover:underline">
                Request Portal Access
              </button>
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-border flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <span>English (US)</span>
            <span className="w-1 h-1 bg-border rounded-full" />
            <span className="hover:text-foreground cursor-pointer transition-colors">Help & Support</span>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground/60">
            © 2024 Toptel Skill Academy. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
