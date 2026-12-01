import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, LogOut, ChevronDown, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out of UsabilityLab');
      navigate('/login');
    } catch (err) {
      toast.error('Could not sign out cleanly');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'R';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#000000]/95 backdrop-blur-md border-b border-[#A0E0EF]/60 dark:border-[#830000] transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Brand */}
        <div
          onClick={() => navigate('/studies')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1B365D] to-[#005A9C] dark:from-[#830000] dark:to-[#FF0000] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
            <FlaskConical className="w-5 h-5 text-[#A0E0EF] dark:text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight text-[#1B365D] dark:text-white">
              UsabilityLab
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] dark:bg-[#830000]/50 dark:text-[#FF0000] dark:border dark:border-[#BC0202]/60">
              HCI Suite
            </span>
          </div>
        </div>

        {/* Right Researcher Pill */}
        <div className="relative mr-14 sm:mr-18" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-[#F4FAFC] hover:bg-[#E6F5FA] border border-[#A0E0EF] dark:bg-[#000000] dark:hover:bg-[#830000]/25 dark:border-[#BC0202]/70 transition-all duration-200 hover:shadow-sm active:scale-95 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[#1B365D] text-[#A0E0EF] dark:bg-[#830000] dark:text-white font-bold text-xs flex items-center justify-center ring-2 ring-[#60C1E5]/50 dark:ring-[#FF0000]/60 transition-transform duration-200">
              {getInitials(user?.name)}
            </div>
            <span className="text-sm font-semibold text-[#1B365D] dark:text-white hidden sm:block">
              {user?.name?.split(' ')[0] || 'Researcher'}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#005A9C] dark:text-[#FF0000] transition-transform duration-300 ease-out ${
                menuOpen ? 'rotate-180 scale-110' : 'rotate-0'
              }`}
            />
          </button>

          {menuOpen && (
            <div className="animate-dropdown absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#050000] shadow-xl border border-[#A0E0EF]/70 dark:border-[#BC0202] py-2 z-50">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-[#830000]/60">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#005A9C] dark:text-[#FF0000] mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#60C1E5] dark:text-[#BC0202]" />
                  <span>Lead Researcher</span>
                </div>
                <p className="text-sm font-bold text-[#1B365D] dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-red-200/70 truncate">
                  {user?.email}
                </p>
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-[#FF0000] hover:bg-red-50 dark:hover:bg-[#830000]/30 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}