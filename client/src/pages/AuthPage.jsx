import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FlaskConical, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, user } = useAuth();

  const [isFlipped, setIsFlipped] = useState(location.pathname === '/register');
  const [isTransitioningOut, setIsTransitioningOut] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Sign In state
  const [loginData, setLoginData] = useState({ email: '', password: '' });

  // Register state
  const [regData, setRegData] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    setIsFlipped(location.pathname === '/register');
    setError('');
  }, [location.pathname]);

  useEffect(() => {
    if (user && !isTransitioningOut) {
      navigate('/studies', { replace: true });
    }
  }, [user, isTransitioningOut, navigate]);

  const handleFlip = (toRegister) => {
    setError('');
    setIsFlipped(toRegister);
    window.history.replaceState(null, '', toRegister ? '/register' : '/login');
  };

  const triggerSuccessTransition = () => {
    setIsTransitioningOut(true);
    setTimeout(() => {
      navigate('/studies');
    }, 650);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(loginData.email, loginData.password);
      triggerSuccessTransition();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(regData.name, regData.email, regData.password);
      triggerSuccessTransition();
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F4FAFC] via-[#E8F6FA] to-[#D6EFF7] dark:from-[#000000] dark:via-[#1a0000] dark:to-[#000000] p-4 overflow-hidden transition-colors duration-300">
      {/* Decorative subtle background orbs */}
      <div className="fixed -top-32 -left-32 w-96 h-96 rounded-full bg-[#A0E0EF]/30 dark:bg-[#830000]/30 blur-3xl pointer-events-none" />
      <div className="fixed -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#60C1E5]/20 dark:bg-[#BC0202]/20 blur-3xl pointer-events-none" />

      {/* Main Card Container with Exit Transition */}
      <div
        className={`w-full max-w-md transition-all duration-500 ease-out ${
          isTransitioningOut
            ? 'opacity-0 scale-95 -translate-y-4'
            : 'opacity-100 scale-100 translate-y-0'
        }`}
      >
        {isTransitioningOut ? (
          <div className="bg-white/95 dark:bg-[#000000]/95 backdrop-blur-md border border-[#A0E0EF] dark:border-[#BC0202] rounded-2xl shadow-xl p-10 text-center animate-pulse">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#A0E0EF]/40 dark:bg-[#830000]/40 flex items-center justify-center text-[#005A9C] dark:text-[#FF0000]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-[#1B365D] dark:text-white">
              Workspace Ready
            </h2>
            <p className="text-sm text-[#005A9C] dark:text-[#FF0000] mt-1">
              Entering UsabilityLab...
            </p>
          </div>
        ) : (
          <div className="perspective-1000">
            <div
              className={`relative w-full transition-transform duration-700 preserve-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
              style={{ minHeight: '490px' }}
            >
              {/* FRONT FACE: SIGN IN */}
              <div className="absolute inset-0 backface-hidden bg-white dark:bg-[#000000] rounded-2xl shadow-[0_12px_40px_rgba(27,54,93,0.08)] dark:shadow-[0_12px_40px_rgba(131,0,0,0.35)] border border-[#A0E0EF]/60 dark:border-[#830000] p-8 flex flex-col justify-between transition-colors duration-300">
                <div>
                  {/* Brand Header */}
                  <div className="flex items-center gap-3 mb-7">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1B365D] to-[#005A9C] dark:from-[#830000] dark:to-[#FF0000] flex items-center justify-center text-white shadow-md shadow-[#005A9C]/20 dark:shadow-[#830000]/40">
                      <FlaskConical className="w-6 h-6 text-[#A0E0EF] dark:text-white" />
                    </div>
                    <div>
                      <h1 className="text-xl font-bold tracking-tight text-[#1B365D] dark:text-white">
                        UsabilityLab
                      </h1>
                      <p className="text-xs font-medium text-[#005A9C]/80 dark:text-[#FF0000]/90">
                        HCI Research & Evaluation Workbench
                      </p>
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-[#1B365D] dark:text-white">
                    Researcher Sign In
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5 mb-5">
                    Access your usability studies, tasks, and metrics.
                  </p>

                  {error && !isFlipped && (
                    <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#830000]/30 border border-red-200 dark:border-[#FF0000] text-xs font-medium text-red-700 dark:text-[#FF0000]">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={loginData.email}
                        onChange={(e) =>
                          setLoginData({ ...loginData, email: e.target.value })
                        }
                        placeholder="researcher@university.edu"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/40 dark:focus:ring-[#BC0202]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1.5">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        value={loginData.password}
                        onChange={(e) =>
                          setLoginData({ ...loginData, password: e.target.value })
                        }
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/40 dark:focus:ring-[#BC0202]/40 transition-all"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1B365D] to-[#005A9C] hover:from-[#005A9C] hover:to-[#0070C0] dark:from-[#830000] dark:to-[#BC0202] dark:hover:from-[#BC0202] dark:hover:to-[#FF0000] text-white font-semibold text-sm shadow-md shadow-[#005A9C]/25 dark:shadow-[#830000]/40 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>

                <p className="text-center text-sm text-slate-600 dark:text-neutral-400 pt-4 border-t border-slate-100 dark:border-[#830000]/50">
                  New researcher?{' '}
                  <button
                    type="button"
                    onClick={() => handleFlip(true)}
                    className="font-semibold text-[#005A9C] hover:text-[#1B365D] underline decoration-[#60C1E5] dark:text-[#FF0000] dark:hover:text-[#BC0202] dark:decoration-[#BC0202] decoration-2 underline-offset-4 transition-colors cursor-pointer"
                  >
                    Create an account
                  </button>
                </p>
              </div>

              {/* BACK FACE: CREATE ACCOUNT */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white dark:bg-[#000000] rounded-2xl shadow-[0_12px_40px_rgba(27,54,93,0.08)] dark:shadow-[0_12px_40px_rgba(131,0,0,0.35)] border border-[#A0E0EF]/60 dark:border-[#830000] p-8 flex flex-col justify-between transition-colors duration-300">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#005A9C] to-[#60C1E5] dark:from-[#BC0202] dark:to-[#FF0000] flex items-center justify-center text-white shadow-md shadow-[#60C1E5]/30 dark:shadow-[#830000]/40">
                      <FlaskConical className="w-6 h-6 text-[#1B365D] dark:text-white" />
                    </div>
                    <div>
                      <h1 className="text-xl font-bold tracking-tight text-[#1B365D] dark:text-white">
                        UsabilityLab
                      </h1>
                      <p className="text-xs font-medium text-[#005A9C]/80 dark:text-[#FF0000]/90">
                        New Researcher Onboarding
                      </p>
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-[#1B365D] dark:text-white">
                    Create Account
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5 mb-4">
                    Set up your lab profile to run evaluations.
                  </p>

                  {error && isFlipped && (
                    <div className="mb-3 p-3 rounded-lg bg-red-50 dark:bg-[#830000]/30 border border-red-200 dark:border-[#FF0000] text-xs font-medium text-red-700 dark:text-[#FF0000]">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={regData.name}
                        onChange={(e) =>
                          setRegData({ ...regData, name: e.target.value })
                        }
                        placeholder="Zuhair Abbas"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/40 dark:focus:ring-[#BC0202]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={regData.email}
                        onChange={(e) =>
                          setRegData({ ...regData, email: e.target.value })
                        }
                        placeholder="researcher@university.edu"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/40 dark:focus:ring-[#BC0202]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1B365D] dark:text-neutral-200 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regData.password}
                        onChange={(e) =>
                          setRegData({ ...regData, password: e.target.value })
                        }
                        placeholder="Minimum 6 characters"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0a0000] border border-slate-200 dark:border-[#830000] text-sm text-[#1B365D] dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#005A9C] dark:focus:border-[#FF0000] focus:ring-2 focus:ring-[#60C1E5]/40 dark:focus:ring-[#BC0202]/40 transition-all"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#005A9C] to-[#1B365D] hover:from-[#1B365D] hover:to-[#005A9C] dark:from-[#BC0202] dark:to-[#830000] dark:hover:from-[#FF0000] dark:hover:to-[#BC0202] text-white font-semibold text-sm shadow-md shadow-[#1B365D]/25 dark:shadow-[#830000]/40 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Create Lab Account</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>

                <p className="text-center text-sm text-slate-600 dark:text-neutral-400 pt-3 border-t border-slate-100 dark:border-[#830000]/50">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => handleFlip(false)}
                    className="font-semibold text-[#005A9C] hover:text-[#1B365D] underline decoration-[#60C1E5] dark:text-[#FF0000] dark:hover:text-[#BC0202] dark:decoration-[#BC0202] decoration-2 underline-offset-4 transition-colors cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}