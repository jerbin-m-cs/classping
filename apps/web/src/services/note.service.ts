// src/services/note.service.ts
import { supabase } from '../lib/supabase/client';

export interface Note {
  id: string;
  subject_id: string;
  title: string;
  content: string;
  is_important: boolean;
  created_at: string;
  subjects?: { name: string; code: string | null };
}

export const noteService = {
  async getNotes() {
    const { data, error } = await supabase
      .from('notes')
      .select(`
        *,
        subjects (name, code)
      `)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as Note[];
  },

  async createNote(note: Omit<Note, 'id' | 'created_at' | 'subjects'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('notes')
      .insert([{ ...note, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateNote(id: string, updates: Partial<Note>) {
    const { data, error } = await supabase
      .from('notes')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteNote(id: string) {
    const { error } = await supabase.from('notes').delete().eq('id', id);
    if (error) throw error;
  }
};