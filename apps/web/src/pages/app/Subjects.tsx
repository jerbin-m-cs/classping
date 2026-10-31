// src/pages/app/Subjects.tsx
import { useState, useEffect } from 'react';
import { subjectService, type Subject } from '../../services/subject.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Edit2, Trash2, X } from 'lucide-react';

export default function Subjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [staffName, setStaffName] = useState('');
  const [classroom, setClassroom] = useState('');

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      setIsLoading(true);
      const data = await subjectService.getSubjects();
      setSubjects(data);
    } catch (error) {
      console.error('Error fetching subjects:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await subjectService.updateSubject(editingId, { name, code, staff_name: staffName, classroom });
      } else {
        await subjectService.createSubject({ name, code, staff_name: staffName, classroom, description: null });
      }
      closeModal();
      fetchSubjects();
    } catch (error) {
      console.error('Error saving subject:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this subject?')) return;
    try {
      await subjectService.deleteSubject(id);
      fetchSubjects();
    } catch (error) {
      console.error('Error deleting subject:', error);
    }
  };

  const openEdit = (subject: Subject) => {
    setEditingId(subject.id);
    setName(subject.name);
    setCode(subject.code || '');
    setStaffName(subject.staff_name || '');
    setClassroom(subject.classroom || '');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setName('');
    setCode('');
    setStaffName('');
    setClassroom('');
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading subjects...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">My Subjects</h2>
          <p className="text-slate-500 dark:text-slate-400">Manage your academic courses</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 dark:text-slate-400">No subjects added yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subject) => (
            <div key={subject.id} className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">{subject.name}</h3>
                  <span className="text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-1 rounded-full">
                    {subject.code || 'No Code'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Staff: {subject.staff_name || 'TBA'}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Room: {subject.classroom || 'TBA'}</p>
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Button variant="ghost" size="icon" onClick={() => openEdit(subject)}>
                  <Edit2 className="h-4 w-4 text-slate-500" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(subject.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <Button variant="ghost" size="icon" onClick={closeModal}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Subject Name *</label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Database Management" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Subject Code</label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CS301" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Staff Name</label>
                <Input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="e.g. Mr. Kumar" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Classroom</label>
                <Input value={classroom} onChange={(e) => setClassroom(e.target.value)} placeholder="e.g. Block A, Room 204" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                <Button type="submit">{editingId ? 'Save Changes' : 'Add Subject'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}