// src/services/reminder.service.ts
import { supabase } from '../lib/supabase/client';

export interface Reminder {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  due_time: string;
  priority: 'Low' | 'Medium' | 'High';
  is_completed: boolean;
  created_at: string;
}

export const reminderService = {
  async getReminders() {
    const { data, error } = await supabase
      .from('personal_reminders')
      .select('*')
      .order('is_completed', { ascending: true }) // Incomplete first
      .order('due_date', { ascending: true })
      .order('due_time', { ascending: true });
    if (error) throw error;
    return data as Reminder[];
  },

  async createReminder(reminder: Omit<Reminder, 'id' | 'created_at'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('personal_reminders')
      .insert([{ ...reminder, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateReminder(id: string, updates: Partial<Reminder>) {
    const { data, error } = await supabase
      .from('personal_reminders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteReminder(id: string) {
    const { error } = await supabase.from('personal_reminders').delete().eq('id', id);
    if (error) throw error;
  }
};