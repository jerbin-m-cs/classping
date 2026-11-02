// src/services/preference.service.ts
import { supabase } from '../lib/supabase/client';

export interface UserPreferences {
  user_id: string;
  email_notifications: boolean;
  push_notifications: boolean;
  class_reminders: boolean;
  reminder_timing_minutes: number;
}

export const preferenceService = {
  async getPreferences() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single();
    if (error) throw error;
    return data as UserPreferences;
  },

  async updatePreferences(updates: Partial<UserPreferences>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('user_preferences')
      .update(updates)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};