// src/pages/app/Timetable.tsx
import { useState, useEffect } from 'react';
import { timetableService, type TimetableEntry } from '../../services/timetable.service';
import { subjectService, type Subject } from '../../services/subject.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Trash2, X, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

export default function Timetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number>(1);

  // Form state
  const [subjectId, setSubjectId] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');
  const [staff, setStaff] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);

      const [entriesData, subjectsData] = await Promise.all([
        timetableService.getEntries(),
        subjectService.getSubjects()
      ]);

      setEntries(entriesData);
      setSubjects(subjectsData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Add Class
  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subjectId) {
      return alert('Please select a subject');
    }

    try {
      await timetableService.createEntry({
        subject_id: subjectId,
        day_of_week: selectedDay,
        start_time: startTime + ':00',
        end_time: endTime + ':00',
        room: room || null,
        staff_name: staff || null,
        period_number: null,
        hour: null // <-- Added this to satisfy the interface
      });

      closeModal();
      fetchData();

    } catch (error) {
      console.error('Error adding class:', error);
    }
  };

  // Delete Class
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this class?')) return;

    try {
      await timetableService.deleteEntry(id);
      fetchData();

    } catch (error) {
      console.error('Error deleting class:', error);
    }
  };

  // Open Add Class Modal
  const openModal = (dayIndex: number) => {
    setSelectedDay(dayIndex);

    if (subjects.length === 0) {
      alert('Please add a subject first!');
      return;
    }

    setSubjectId(subjects[0].id);
    setIsModalOpen(true);
  };

  // Close Modal
  const closeModal = () => setIsModalOpen(false);

  // Format Time
  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const formattedH = h % 12 || 12;

    return `${formattedH}:${minutes} ${ampm}`;
  };

  // Loading Screen
  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading timetable...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Weekly Timetable
          </h2>

          <p className="text-slate-500 dark:text-slate-400">
            Your regular class schedule
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex gap-2">

          <Link to="/timetable/upload">
            <Button variant="secondary">
              <Upload className="mr-2 h-4 w-4" />
              Upload Image
            </Button>
          </Link>

          <Button onClick={() => openModal(1)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Class
          </Button>

        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">

        {DAYS.map((day, index) => {
          const dayEntries = entries.filter(
            (e) => e.day_of_week === index
          );

          return (
            <div
              key={day}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full min-h-[300px]"
            >

              {/* Day Header */}
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 rounded-t-xl">

                <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                  {day}
                </h3>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => openModal(index)}
                >
                  <Plus className="h-4 w-4" />
                </Button>

              </div>

              {/* Timetable Entries */}
              <div className="p-3 flex-1 space-y-3 overflow-y-auto max-h-[400px]">

                {dayEntries.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center mt-4 italic">
                    No classes
                  </p>
                ) : (

                  dayEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-900/50 relative group"
                    >

                      {/* Subject Name */}
                      <div className="font-medium text-blue-900 dark:text-blue-100 text-sm">
                        {entry.subjects?.name || 'Unknown Subject'}
                      </div>

                      {/* Display Hour Number or Actual Time */}
                      <div className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                        {entry.hour != null
                          ? `Hour ${entry.hour}`
                          : `${formatTime(entry.start_time)} - ${formatTime(entry.end_time)}`
                        }
                      </div>

                      {/* Room and Staff Information */}
                      {(entry.room || entry.staff_name) && (
                        <div className="text-[11px] text-blue-600/70 dark:text-blue-400/70 mt-1">

                          {entry.room && (
                            <div>📍 {entry.room}</div>
                          )}

                          {entry.staff_name && (
                            <div>👤 {entry.staff_name}</div>
                          )}

                        </div>
                      )}

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                    </div>
                  ))

                )}

              </div>

            </div>
          );
        })}

      </div>

      {/* Add Class Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">

          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-800">

            {/* Modal Header */}
            <div className="flex justify-between items-center mb-4">

              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Add Class on {DAYS[selectedDay]}
              </h3>

              <Button
                variant="ghost"
                size="icon"
                onClick={closeModal}
              >
                <X className="h-5 w-5" />
              </Button>

            </div>

            {/* Form */}
            <form onSubmit={handleAddClass} className="space-y-4">

              {/* Subject Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>

                <select
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.code ? `(${s.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start and End Time */}
              <div className="grid grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Time
                  </label>

                  <Input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    End Time
                  </label>

                  <Input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>

              </div>

              {/* Room */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Room (Optional)
                </label>

                <Input
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="e.g. Block A"
                />
              </div>

              {/* Staff Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Staff Name (Optional)
                </label>

                <Input
                  value={staff}
                  onChange={(e) => setStaff(e.target.value)}
                  placeholder="e.g. Mr. Kumar"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex justify-end gap-2">

                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeModal}
                >
                  Cancel
                </Button>

                <Button type="submit">
                  Save Class
                </Button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}