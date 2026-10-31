// src/pages/app/Dashboard.tsx
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { timetableService, type TimetableEntry } from '../../services/timetable.service';
import { supabase } from '../../lib/supabase/client';
import { Calendar, Bell, BookOpen, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [profileName, setProfileName] = useState('');
  const [todayClasses, setTodayClasses] = useState<TimetableEntry[]>([]);
  const [nextClass, setNextClass] = useState<TimetableEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const currentDate = new Date();
  const dayOfWeek = currentDate.getDay(); // 0 (Sun) to 6 (Sat)
  const dateString = currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);

        // 1. Get Profile Name
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user?.id)
          .single();
        
        if (profile?.full_name) setProfileName(profile.full_name.split(' ')[0]);

        // 2. Get Timetable Entries
        const entries = await timetableService.getEntries();
        
        // 3. Filter for today
        const todayEntries = entries.filter((e) => e.day_of_week === dayOfWeek);
        setTodayClasses(todayEntries);

        // 4. Find the next upcoming class
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:00`;
        
        const upcoming = todayEntries.find(e => e.start_time > currentTime);
        if (upcoming) setNextClass(upcoming);

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (user) fetchDashboardData();
  }, [user, dayOfWeek]);

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const formattedH = h % 12 || 12;
    return `${formattedH}:${minutes} ${ampm}`;
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading dashboard...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Welcome Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Good {currentDate.getHours() < 12 ? 'morning' : currentDate.getHours() < 18 ? 'afternoon' : 'evening'}, {profileName || 'Student'}!
        </h2>
        <p className="text-slate-500 dark:text-slate-400">{dateString}</p>
      </div>

      {/* Next Class Hero Card */}
      <div className="bg-blue-600 text-white p-6 rounded-xl shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-blue-100 font-medium mb-1 flex items-center gap-2">
            <Clock className="h-4 w-4" /> Next Upcoming Class
          </h3>
          {nextClass ? (
            <>
              <p className="text-2xl font-bold mt-2">{nextClass.subjects?.name}</p>
              <div className="flex gap-4 mt-2 text-sm text-blue-100">
                <span>{formatTime(nextClass.start_time)} - {formatTime(nextClass.end_time)}</span>
                {nextClass.room && <span>Room: {nextClass.room}</span>}
                {nextClass.staff_name && <span>Staff: {nextClass.staff_name}</span>}
              </div>
            </>
          ) : (
            <p className="text-xl font-medium mt-2">No more classes today. You're all done!</p>
          )}
        </div>
        {/* Decorative background circle */}
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-blue-500 rounded-full opacity-50 blur-2xl"></div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Today's Classes List */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" /> Today's Schedule
            </h3>
            <Link to="/timetable" className="text-sm text-blue-600 hover:underline">View Full</Link>
          </div>
          <div className="space-y-3">
            {todayClasses.length === 0 ? (
              <p className="text-sm text-slate-500 italic py-4 text-center">No classes scheduled for today.</p>
            ) : (
              todayClasses.map((c) => (
                <div key={c.id} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="w-16 text-center font-semibold text-blue-600 dark:text-blue-400 text-sm">
                    {formatTime(c.start_time).replace(' ', '\n')}
                  </div>
                  <div className="flex-1 border-l-2 border-blue-200 dark:border-blue-800 pl-3">
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm">{c.subjects?.name}</p>
                    <p className="text-xs text-slate-500">{c.room || 'Room TBA'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions & Pending Tasks */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-orange-500" /> Reminders
            </h3>
            <p className="text-sm text-slate-500 mb-4">You have no pending reminders.</p>
            <Link to="/reminders" className="text-sm font-medium text-white bg-slate-900 dark:bg-slate-700 px-4 py-2 rounded-md inline-block">Manage Reminders</Link>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-green-500" /> Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/timetable" className="text-sm text-center p-2 bg-slate-50 dark:bg-slate-800 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition">Add Class</Link>
              <Link to="/subjects" className="text-sm text-center p-2 bg-slate-50 dark:bg-slate-800 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition">Add Subject</Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}