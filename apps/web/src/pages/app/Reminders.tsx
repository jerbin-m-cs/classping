// src/pages/app/Reminders.tsx
import { useState, useEffect } from 'react';
import { reminderService, type Reminder } from '../../services/reminder.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Edit2, Trash2, X, CheckCircle, Circle, AlertCircle } from 'lucide-react';

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('12:00');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      setIsLoading(true);
      const data = await reminderService.getReminders();
      setReminders(data);
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title,
        description: description || null,
        due_date: dueDate,
        due_time: dueTime + ':00', // Add seconds for Postgres time format
        priority,
        is_completed: false
      };

      if (editingId) {
        await reminderService.updateReminder(editingId, payload);
      } else {
        await reminderService.createReminder(payload);
      }
      closeModal();
      fetchReminders();
    } catch (error) {
      console.error('Error saving reminder:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await reminderService.deleteReminder(id);
      fetchReminders();
    } catch (error) {
      console.error('Error deleting reminder:', error);
    }
  };

  const toggleComplete = async (rem: Reminder) => {
    try {
      await reminderService.updateReminder(rem.id, { is_completed: !rem.is_completed });
      fetchReminders();
    } catch (error) {
      console.error('Error toggling complete:', error);
    }
  };

  const openEdit = (rem: Reminder) => {
    setEditingId(rem.id);
    setTitle(rem.title);
    setDescription(rem.description || '');
    setDueDate(rem.due_date);
    setDueTime(rem.due_time.substring(0, 5)); // Keep only HH:MM
    setPriority(rem.priority);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setTitle('');
    setDescription('');
    setDueDate(new Date().toISOString().split('T')[0]);
    setDueTime('12:00');
    setPriority('Medium');
  };

  const upcoming = reminders.filter(r => !r.is_completed);
  const completed = reminders.filter(r => r.is_completed);

  const getPriorityColor = (p: string) => {
    if (p === 'High') return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 border-red-200 dark:border-red-900/50';
    if (p === 'Medium') return 'text-orange-600 bg-orange-50 dark:bg-orange-900/20 dark:text-orange-400 border-orange-200 dark:border-orange-900/50';
    return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-900/50';
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading tasks...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Tasks & Reminders</h2>
          <p className="text-slate-500 dark:text-slate-400">Manage your actionable tasks and deadlines.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Task
        </Button>
      </div>

      <div className="space-y-6">
        {/* Upcoming Tasks */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-orange-500" /> Upcoming Tasks
          </h3>
          <div className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500 italic p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">No upcoming tasks. You're all caught up!</p>
            ) : (
              upcoming.map((rem) => (
                <div key={rem.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start gap-3">
                  <button onClick={() => toggleComplete(rem)} className="mt-1 flex-shrink-0">
                    <Circle className="h-5 w-5 text-slate-400 hover:text-green-500 transition-colors" />
                  </button>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h4 className="font-bold text-slate-900 dark:text-white">{rem.title}</h4>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getPriorityColor(rem.priority)}`}>
                        {rem.priority}
                      </span>
                    </div>
                    {rem.description && <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">{rem.description}</p>}
                    <p className="text-xs font-medium text-slate-500">
                      Due: {new Date(rem.due_date).toLocaleDateString()} at {rem.due_time.substring(0, 5)}
                    </p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(rem)}>
                      <Edit2 className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(rem.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Completed Tasks */}
        {completed.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" /> Completed Tasks
            </h3>
            <div className="space-y-3">
              {completed.map((rem) => (
                <div key={rem.id} className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-3 opacity-70">
                  <button onClick={() => toggleComplete(rem)} className="mt-1 flex-shrink-0">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  </button>
                  <div className="flex-1">
                    <h4 className="font-medium text-slate-500 line-through">{rem.title}</h4>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(rem.id)}>
                    <Trash2 className="h-4 w-4 text-slate-400" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Task' : 'Add Task'}
              </h3>
              <Button variant="ghost" size="icon" onClick={closeModal}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Title *</label>
                <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Submit DBMS Assignment" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Optional details..."
                  className="flex min-h-[80px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                  <Input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Time *</label>
                  <Input type="time" required value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High')}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                <Button type="submit">{editingId ? 'Save Changes' : 'Add Task'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}