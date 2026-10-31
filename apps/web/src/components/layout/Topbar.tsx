// src/components/layout/Topbar.tsx
import { useAuthStore } from '../../store/authStore';
import { LogOut, Moon, Sun, Bell } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '../ui/Button';

export default function Topbar() {
  const { signOut } = useAuthStore();
  const { theme, setTheme } = useTheme();

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6">
      <div className="md:hidden">
        <h1 className="text-xl font-bold text-blue-600 dark:text-blue-500">ClassPing</h1>
      </div>
      <div className="hidden md:block">
        <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">Welcome back</h2>
      </div>
      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          <Sun className="h-5 w-5 dark:hidden" />
          <Moon className="h-5 w-5 hidden dark:block" />
        </Button>
        {/* Notifications */}
        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5" />
        </Button>
        {/* Logout */}
        <Button variant="ghost" size="icon" onClick={() => signOut()}>
          <LogOut className="h-5 w-5 text-red-500" />
        </Button>
      </div>
    </header>
  );
}