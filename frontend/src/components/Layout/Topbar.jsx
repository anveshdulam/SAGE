import { UserButton } from '@clerk/clerk-react';
import { useTheme } from '../../context/ThemeContext';
import { FiSun, FiMoon } from 'react-icons/fi';
import { Menu } from 'lucide-react';
import PomodoroTimer from '../Workflows/PomodoroTimer';
import { useLocation } from 'react-router-dom';

export default function Topbar({ onMobileMenuToggle }) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  // Basic breadcrumb logic
  const getPageTitle = () => {
    if (location.pathname.startsWith('/dashboard')) return 'Dashboard';
    if (location.pathname.startsWith('/workout')) return 'Workout & Practice';
    if (location.pathname.startsWith('/arena')) return 'Battle Arena';
    if (location.pathname.startsWith('/progress')) return 'Progress Analytics';
    if (location.pathname.startsWith('/profile')) return 'Scholar Profile';
    if (location.pathname.startsWith('/settings')) return 'Settings';
    if (location.pathname.startsWith('/notebooks')) return 'Notebook';
    return 'SAGE';
  };

  return (
    <header className="h-16 frosted-glass border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0 w-full z-10">
      {/* Left side: Mobile menu + Title */}
      <div className="flex items-center gap-3">
        {/* Hamburger menu — visible only on mobile */}
        <button 
          onClick={onMobileMenuToggle}
          className="p-2 rounded-lg hover:bg-surface text-text-muted hover:text-text-primary transition-colors md:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu size={22} />
        </button>

        <h1 className="text-lg md:text-xl font-bold font-display text-text-primary tracking-tight">
          {getPageTitle()}
        </h1>
      </div>

      {/* Right side: Actions */}
      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden sm:block">
          <PomodoroTimer />
        </div>
        
        <button 
          onClick={toggleTheme} 
          className="p-2.5 rounded-xl bg-surface/60 hover:bg-surface text-text-muted hover:text-amber-400 border border-border transition-all cursor-pointer"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? <FiMoon size={18} /> : <FiSun size={18} className="text-amber-400" />}
        </button>

        <div className="pl-2 md:pl-4 border-l border-border flex items-center">
          <UserButton afterSignOutUrl="/login" />
        </div>
      </div>
    </header>
  );
}
