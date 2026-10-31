// src/pages/app/Instructions.tsx
import { useState, useEffect } from 'react';
import { instructionService, type Instruction } from '../../services/instruction.service';
import { subjectService, type Subject } from '../../services/subject.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Edit2, Trash2, X, Pin, CheckCircle, Circle } from 'lucide-react';

export default function Instructions() {
  const [instructions, setInstructions] = useState<Instruction[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState<string>(''); // Empty string = General
  const [dueDate, setDueDate] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [instructionsData, subjectsData] = await Promise.all([
        instructionService.getInstructions(),
        subjectService.getSubjects()
      ]);
      setInstructions(instructionsData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title,
        content: content || null,
        subject_id: subjectId || null,
        due_date: dueDate || null,
        is_pinned: isPinned,
        is_completed: false
      };

      if (editingId) {
        await instructionService.updateInstruction(editingId, payload);
      } else {
        await instructionService.createInstruction(payload);
      }
      closeModal();
      fetchData();
    } catch (error) {
      console.error('Error saving instruction:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this instruction?')) return;
    try {
      await instructionService.deleteInstruction(id);
      fetchData();
    } catch (error) {
      console.error('Error deleting instruction:', error);
    }
  };

  const toggleComplete = async (inst: Instruction) => {
    try {
      await instructionService.updateInstruction(inst.id, { is_completed: !inst.is_completed });
      fetchData();
    } catch (error) {
      console.error('Error toggling complete:', error);
    }
  };

  const togglePin = async (inst: Instruction) => {
    try {
      await instructionService.updateInstruction(inst.id, { is_pinned: !inst.is_pinned });
      fetchData();
    } catch (error) {
      console.error('Error toggling pin:', error);
    }
  };

  const openEdit = (inst: Instruction) => {
    setEditingId(inst.id);
    setTitle(inst.title);
    setContent(inst.content || '');
    setSubjectId(inst.subject_id || '');
    setDueDate(inst.due_date || '');
    setIsPinned(inst.is_pinned);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setTitle('');
    setContent('');
    setSubjectId('');
    setDueDate('');
    setIsPinned(false);
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading notice board...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Notice Board</h2>
          <p className="text-slate-500 dark:text-slate-400">Save important college and faculty announcements here.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Notice
        </Button>
      </div>

      <div className="space-y-4">
        {instructions.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">No notices found.</p>
          </div>
        ) : (
          instructions.map((inst) => (
            <div 
              key={inst.id} 
              className={`p-5 rounded-xl border shadow-sm flex flex-col md:flex-row gap-4 items-start md:items-center transition-all
                ${inst.is_completed ? 'opacity-60 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}
                ${inst.is_pinned && !inst.is_completed ? 'border-l-4 border-l-blue-500' : ''}
              `}
            >
              <button onClick={() => toggleComplete(inst)} className="mt-1 flex-shrink-0">
                {inst.is_completed ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <Circle className="h-6 w-6 text-slate-400 hover:text-blue-500 transition-colors" />
                )}
              </button>

              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className={`font-bold text-lg ${inst.is_completed ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                    {inst.title}
                  </h3>
                  {inst.is_pinned && <Pin className="h-4 w-4 text-blue-500 fill-blue-500" />}
                  <span className="text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 px-2 py-0.5 rounded-full">
                    {inst.subjects?.name || 'General'}
                  </span>
                </div>
                
                {inst.content && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2 whitespace-pre-wrap">{inst.content}</p>
                )}
                
                {inst.due_date && (
                  <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
                    Due: {new Date(inst.due_date).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex gap-2 flex-shrink-0 self-end md:self-center">
                <Button variant="ghost" size="icon" onClick={() => togglePin(inst)}>
                  <Pin className={`h-4 w-4 ${inst.is_pinned ? 'text-blue-500' : 'text-slate-400'}`} />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openEdit(inst)}>
                  <Edit2 className="h-4 w-4 text-slate-500" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(inst.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-lg p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Notice' : 'Add Notice'}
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
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  <option value="">General (No specific subject)</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Content / Details</label>
                <textarea 
                  value={content} 
                  onChange={(e) => setContent(e.target.value)} 
                  placeholder="Provide instructions here..."
                  className="flex min-h-[100px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date (Optional)</label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="pinned" 
                  checked={isPinned} 
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <label htmlFor="pinned" className="text-sm font-medium text-slate-700 dark:text-slate-300">Pin to top</label>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                <Button type="submit">{editingId ? 'Save Changes' : 'Add Notice'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}