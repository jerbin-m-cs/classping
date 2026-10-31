// src/components/layout/MobileNav.tsx
import { Link } from 'react-router-dom';
import { Home, Calendar, FileText, Bell, Menu } from 'lucide-react';

export default function MobileNav() {
  return (
    <nav className="md:hidden fixed bottom-0 w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around h-16 z-50">
      <Link to="/" className="flex flex-col items-center text-slate-600 dark:text-slate-400">
        <Home size={20} />
        <span className="text-[10px] mt-1">Home</span>
      </Link>
      <Link to="/timetable" className="flex flex-col items-center text-slate-600 dark:text-slate-400">
        <Calendar size={20} />
        <span className="text-[10px] mt-1">Timetable</span>
      </Link>
      <Link to="/notes" className="flex flex-col items-center text-slate-600 dark:text-slate-400">
        <FileText size={20} />
        <span className="text-[10px] mt-1">Notes</span>
      </Link>
      <Link to="/reminders" className="flex flex-col items-center text-slate-600 dark:text-slate-400">
        <Bell size={20} />
        <span className="text-[10px] mt-1">Reminders</span>
      </Link>
      <Link to="/settings" className="flex flex-col items-center text-slate-600 dark:text-slate-400">
        <Menu size={20} />
        <span className="text-[10px] mt-1">More</span>
      </Link>
    </nav>
  );
}