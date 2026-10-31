// src/pages/app/Settings.tsx
import { useState, useEffect } from 'react';
import { profileService, type Profile } from '../../services/profile.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from 'next-themes';
import { User, Bell, Shield, LogOut } from 'lucide-react';

export default function Settings() {
  const { signOut } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [profile, setProfile] = useState<Partial<Profile>>({
    full_name: '',
    college_name: '',
    department: '',
    academic_year: '',
    semester: '',
    timezone: 'Asia/Kolkata'
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await profileService.getProfile();
        setProfile(data);
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg('');
    try {
      await profileService.updateProfile(profile);
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-slate-500 dark:text-slate-400">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sidebar Navigation (Optional, but good for UX) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg font-medium">
            <User className="h-5 w-5" /> Profile Details
          </div>
          <div className="flex items-center gap-2 p-3 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-not-allowed">
            <Bell className="h-5 w-5" /> Notifications (Coming Soon)
          </div>
          <div className="flex items-center gap-2 p-3 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-not-allowed">
            <Shield className="h-5 w-5" /> Security
          </div>
        </div>

        {/* Main Content */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Profile Details</h3>
            
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              {successMsg && (
                <div className="bg-green-50 text-green-700 p-3 rounded-md text-sm border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/50">
                  {successMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                  <Input 
                    value={profile.full_name || ''} 
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email (Read-only)</label>
                  <Input value={profile.email || ''} disabled className="bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">College Name</label>
                  <Input 
                    value={profile.college_name || ''} 
                    onChange={(e) => setProfile({ ...profile, college_name: e.target.value })} 
                    placeholder="e.g. IIT Bombay"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <Input 
                    value={profile.department || ''} 
                    onChange={(e) => setProfile({ ...profile, department: e.target.value })} 
                    placeholder="e.g. Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Academic Year</label>
                  <Input 
                    value={profile.academic_year || ''} 
                    onChange={(e) => setProfile({ ...profile, academic_year: e.target.value })} 
                    placeholder="e.g. 3rd Year"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Semester</label>
                  <Input 
                    value={profile.semester || ''} 
                    onChange={(e) => setProfile({ ...profile, semester: e.target.value })} 
                    placeholder="e.g. 5th Semester"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Button type="submit" isLoading={isSaving}>Save Changes</Button>
              </div>
            </form>
          </div>

          {/* Preferences */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">App Preferences</h3>
            
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200">Theme</p>
                <p className="text-sm text-slate-500">Toggle between light and dark mode</p>
              </div>
              <select 
                className="h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </div>

            <div className="flex items-center justify-between py-4 mt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200">Log out</p>
                <p className="text-sm text-slate-500">Sign out of your ClassPing account</p>
              </div>
              <Button variant="secondary" onClick={() => signOut()} className="text-red-600 dark:text-red-400">
                <LogOut className="mr-2 h-4 w-4" /> Log out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}