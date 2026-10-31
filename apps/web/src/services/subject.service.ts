// src/services/subject.service.ts
import { supabase } from '../lib/supabase/client';

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  code: string | null;
  staff_name: string | null;
  classroom: string | null;
  description: string | null;
  created_at: string;
}

export const subjectService = {
  async getSubjects() {
    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('name');
    if (error) throw error;
    return data as Subject[];
  },

  async createSubject(subject: Omit<Subject, 'id' | 'user_id' | 'created_at'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('subjects')
      .insert([{ ...subject, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateSubject(id: string, updates: Partial<Subject>) {
    const { data, error } = await supabase
      .from('subjects')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteSubject(id: string) {
    const { error } = await supabase
      .from('subjects')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};