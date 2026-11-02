// src/services/image.service.ts
import { supabase } from '../lib/supabase/client';

export const imageService = {
  async uploadTimetableImage(file: File) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('timetable-images')
      .upload(filePath, file);

    if (uploadError) throw uploadError;
    return filePath;
  }
};