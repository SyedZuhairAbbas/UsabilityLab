import { Sun, Flame } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark crimson theme'}
      title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Crimson Theme'}
      className={`fixed top-4 right-4 z-[60] inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold tracking-wide shadow-lg backdrop-blur-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer ${
        isDark
          ? 'bg-[#000000]/90 text-[#FF0000] border border-[#BC0202] shadow-[#830000]/40 hover:bg-[#830000]/30 hover:border-[#FF0000]'
          : 'bg-white/90 text-[#1B365D] border border-[#A0E0EF] shadow-[#1B365D]/10 hover:bg-[#F4FAFC] hover:border-[#005A9C]'
      }`}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-[#FF0000]" />
          <span>LIGHT</span>
        </>
      ) : (
        <>
          <Flame className="w-3.5 h-3.5 text-[#BC0202]" />
          <span>DARK</span>
        </>
      )}
    </button>
  );
}