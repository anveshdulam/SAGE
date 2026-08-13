import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Swords, Menu, X, Brain, LineChart, Settings as SettingsIcon, Dumbbell, User } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';

export default function Sidebar({ isMobileOpen, onMobileClose }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Workout & Practice', path: '/workout', icon: Dumbbell },
    { name: 'Battle Arena', path: '/arena', icon: Swords },
    { name: 'Progress Analytics', path: '/progress', icon: LineChart },
    { name: 'Scholar Profile', path: '/profile', icon: User },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  const springConfig = { type: "spring", stiffness: 400, damping: 30, mass: 0.8 };

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        role="navigation"
        aria-label="Main navigation"
        className={`
          frosted-glass border-r border-border transition-all duration-300 flex flex-col h-full shrink-0
          
          /* Desktop: normal sidebar */
          hidden md:flex
          ${isCollapsed ? 'md:w-20' : 'md:w-64'}
          
          /* Mobile: slide-over overlay */
          ${isMobileOpen ? '!flex fixed inset-y-0 left-0 z-50 w-72 shadow-2xl' : ''}
        `}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border shrink-0">
          {(!isCollapsed || isMobileOpen) && (
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="bg-primary p-1.5 rounded-lg shrink-0 hairline-elevation">
                <img src="/logo.png" alt="SAGE Logo" className="w-5 h-5 object-contain" onError={(e) => { e.target.onerror = null; e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z'/%3E%3Cpath d='M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z'/%3E%3C/svg%3E" }} />
              </div>
              <span className="text-xl font-bold font-display text-text-primary whitespace-nowrap">SAGE</span>
            </div>
          )}

          {/* Close button on mobile, collapse toggle on desktop */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={springConfig}
            onClick={() => {
              if (isMobileOpen) {
                onMobileClose();
              } else {
                setIsCollapsed(!isCollapsed);
              }
            }}
            className="p-2 rounded-lg hover:bg-surface text-text-muted hover:text-text-primary transition-colors cursor-pointer"
            aria-label={isMobileOpen ? 'Close navigation menu' : (isCollapsed ? 'Expand sidebar' : 'Collapse sidebar')}
          >
            {isMobileOpen ? <X size={20} /> : (isCollapsed ? <Menu size={20} /> : <X size={20} />)}
          </motion.button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => { if (isMobileOpen) onMobileClose(); }}
              className="outline-none"
              title={isCollapsed && !isMobileOpen ? item.name : undefined}
            >
              {({ isActive }) => (
                  <motion.div
                    whileHover={{ scale: 1.02, backgroundColor: isActive ? '' : 'var(--surface)' }}
                    whileTap={{ scale: 0.97 }}
                    transition={springConfig}
                    className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300 group ${isActive
                        ? 'bg-primary/10 text-primary border border-primary/30 hairline-elevation font-semibold shadow-[0_0_15px_var(--primary-glow)]'
                        : 'text-text-muted hover:text-text-primary border border-transparent'
                      }`}
                  >
                  <item.icon size={22} className="shrink-0" />
                  {(!isCollapsed || isMobileOpen) && (
                    <span className="font-medium whitespace-nowrap font-sans">{item.name}</span>
                  )}
                </motion.div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-border shrink-0">
        </div>
      </aside>
    </>
  );
}
