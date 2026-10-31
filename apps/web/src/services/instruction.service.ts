// src/services/instruction.service.ts
import { supabase } from '../lib/supabase/client';

export interface Instruction {
  id: string;
  subject_id: string | null;
  title: string;
  content: string | null;
  due_date: string | null;
  is_pinned: boolean;
  is_completed: boolean;
  created_at: string;
  subjects?: { name: string } | null;
}

export const instructionService = {
  async getInstructions() {
    const { data, error } = await supabase
      .from('instructions')
      .select(`
        *,
        subjects (name)
      `)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as Instruction[];
  },

  async createInstruction(instruction: Omit<Instruction, 'id' | 'created_at' | 'subjects'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('instructions')
      .insert([{ ...instruction, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateInstruction(id: string, updates: Partial<Instruction>) {
    const { data, error } = await supabase
      .from('instructions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteInstruction(id: string) {
    const { error } = await supabase.from('instructions').delete().eq('id', id);
    if (error) throw error;
  }
};