// src/services/profile.service.ts
import { supabase } from '../lib/supabase/client';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  college_name: string | null;
  department: string | null;
  academic_year: string | null;
  semester: string | null;
  timezone: string;
}

export const profileService = {
  async getProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    if (error) throw error;
    return data as Profile;
  },

  async updateProfile(updates: Partial<Profile>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};