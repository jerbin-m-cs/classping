// src/services/timetable.service.ts
import { supabase } from '../lib/supabase/client';

export interface TimetableEntry {
  id: string;
  subject_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  hour: number | null; // <-- We added this
  room: string | null;
  staff_name: string | null;
  period_number: number | null;
  subjects?: { name: string; code: string | null };
}

export const timetableService = {
  async getEntries() {
    const { data, error } = await supabase
      .from('timetable_entries')
      .select(`
        *,
        subjects (name, code)
      `)
      .order('start_time');
    if (error) throw error;
    return data as TimetableEntry[];
  },

  async createEntry(entry: Omit<TimetableEntry, 'id' | 'subjects'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('timetable_entries')
      .insert([{ ...entry, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteEntry(id: string) {
    const { error } = await supabase.from('timetable_entries').delete().eq('id', id);
    if (error) throw error;
  }
};