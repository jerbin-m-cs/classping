// src/components/layout/Sidebar.tsx
import { Link } from 'react-router-dom';
import { LayoutDashboard, Calendar, BookOpen, FileText, Bell, Settings, CheckSquare } from 'lucide-react';

export default function Sidebar() {
  return (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-16 flex items-center px-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-bold text-blue-600 dark:text-blue-500">ClassPing</h1>
      </div>
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        <NavItem to="/" icon={<LayoutDashboard size={20} />} label="Dashboard" />
        <NavItem to="/timetable" icon={<Calendar size={20} />} label="My Timetable" />
        <NavItem to="/subjects" icon={<BookOpen size={20} />} label="My Subjects" />
        <NavItem to="/notes" icon={<FileText size={20} />} label="Notes" />
        <NavItem to="/instructions" icon={<CheckSquare size={20} />} label="Notice Board" />
        <NavItem to="/reminders" icon={<Bell size={20} />} label="Tasks & Reminders" />
        <NavItem to="/notifications" icon={<Bell size={20} />} label="Notifications" />
        <NavItem to="/settings" icon={<Settings size={20} />} label="Settings" />
      </nav>
    </aside>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </Link>
  );
}