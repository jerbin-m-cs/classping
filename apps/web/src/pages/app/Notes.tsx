// src/pages/app/Notes.tsx
import { useState, useEffect } from 'react';
import { noteService, type Note } from '../../services/note.service';
import { subjectService, type Subject } from '../../services/subject.service';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Edit2, Trash2, X, Star } from 'lucide-react';

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [isImportant, setIsImportant] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [notesData, subjectsData] = await Promise.all([
        noteService.getNotes(),
        subjectService.getSubjects()
      ]);
      setNotes(notesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) return alert('Please select a subject');

    try {
      if (editingId) {
        await noteService.updateNote(editingId, { title, content, subject_id: subjectId, is_important: isImportant });
      } else {
        await noteService.createNote({ title, content, subject_id: subjectId, is_important: isImportant });
      }
      closeModal();
      fetchData();
    } catch (error) {
      console.error('Error saving note:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await noteService.deleteNote(id);
      fetchData();
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const toggleImportant = async (note: Note) => {
    try {
      await noteService.updateNote(note.id, { is_important: !note.is_important });
      fetchData();
    } catch (error) {
      console.error('Error toggling importance:', error);
    }
  };

  const openEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setSubjectId(note.subject_id);
    setIsImportant(note.is_important);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setTitle('');
    setContent('');
    setIsImportant(false);
  };

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          note.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = filterSubject === 'all' || note.subject_id === filterSubject;
    return matchesSearch && matchesSubject;
  });

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading notes...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">My Notes</h2>
          <p className="text-slate-500 dark:text-slate-400">Manage your study materials</p>
        </div>
        <Button onClick={() => {
          if (subjects.length === 0) return alert('Please add a subject first!');
          setSubjectId(subjects[0].id);
          setIsModalOpen(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add Note
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <Input 
          placeholder="Search notes..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1"
        />
        <select 
          className="flex h-10 w-full sm:w-64 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
        >
          <option value="all">All Subjects</option>
          {subjects.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 dark:text-slate-400">No notes found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <div key={note.id} className={`bg-white dark:bg-slate-900 p-5 rounded-xl border shadow-sm flex flex-col ${note.is_important ? 'border-yellow-400 dark:border-yellow-600' : 'border-slate-200 dark:border-slate-800'}`}>
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 px-2 py-1 rounded-full">
                  {note.subjects?.name || 'Unknown Subject'}
                </span>
                <button onClick={() => toggleImportant(note)}>
                  <Star className={`h-5 w-5 ${note.is_important ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`} />
                </button>
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-1">{note.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-4 flex-1 whitespace-pre-wrap">
                {note.content}
              </p>
              <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Button variant="ghost" size="icon" onClick={() => openEdit(note)}>
                  <Edit2 className="h-4 w-4 text-slate-500" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(note.id)}>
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
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-lg p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Note' : 'Add New Note'}
              </h3>
              <Button variant="ghost" size="icon" onClick={closeModal}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
                <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Content</label>
                <textarea 
                  required 
                  value={content} 
                  onChange={(e) => setContent(e.target.value)} 
                  placeholder="Write your notes here..."
                  className="flex min-h-[150px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="important" 
                  checked={isImportant} 
                  onChange={(e) => setIsImportant(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <label htmlFor="important" className="text-sm font-medium text-slate-700 dark:text-slate-300">Mark as Important</label>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                <Button type="submit">{editingId ? 'Save Changes' : 'Add Note'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}