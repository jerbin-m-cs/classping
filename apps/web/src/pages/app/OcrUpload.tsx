// src/pages/app/OcrUpload.tsx
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, UploadCloud, FileText, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { imageService } from '../../services/image.service';
import { subjectService } from '../../services/subject.service';
import { timetableService } from '../../services/timetable.service';
import { supabase } from '../../lib/supabase/client';

export default function OcrUpload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  
  const [isUploading, setIsUploading] = useState(false);
  const [structuredData, setStructuredData] = useState<any>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const HOURS = ["Hour 1", "Hour 2", "Hour 3", "Hour 4", "Hour 5", "Hour 6", "Hour 7", "Hour 8", "Hour 9", "Hour 10", "Hour 11"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setError('');
      setStructuredData(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('https://classping-a2ie.onrender.com/api/ocr/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('OCR processing failed.');
      
      const data = await response.json();
      await imageService.uploadTimetableImage(file);
      
      setStructuredData(data.structured_data);
    } catch (err: any) {
      setError(err.message || 'Failed to process image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleTextChange = (day: string, hour: string, newText: string) => {
    setStructuredData((prev: any) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [hour]: { ...prev[day][hour], raw_text: newText }
      }
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      // 1. Set up a default Time Mapping (Hour 1 = 9:00 AM, etc.)
      const defaultMappings = [];
      for (let i = 1; i <= 11; i++) {
        const startHour = 8 + i; // Starts at 9:00 AM
        defaultMappings.push({
          user_id: user.id,
          hour_number: i,
          start_time: `${startHour.toString().padStart(2, '0')}:00:00`,
          end_time: `${(startHour + 1).toString().padStart(2, '0')}:00:00`
        });
      }
      
      // Upsert mappings (ignore if they already exist)
      await supabase.from('period_mappings').upsert(defaultMappings, { onConflict: 'user_id, hour_number' });

      // 2. Loop through the grid and save subjects/classes
      for (const day of DAYS) {
        const dayIndex = DAYS.indexOf(day) + 1; // 1 = Monday, 2 = Tuesday...
        if (!structuredData[day]) continue;

        for (const hour of HOURS) {
          const cell = structuredData[day][hour];
          if (!cell || !cell.raw_text || cell.raw_text.trim() === '') continue;

          const rawText = cell.raw_text.trim();
          const hourNumber = parseInt(hour.split(' ')[1]);

          // Crude parser to get subject name (usually the first line)
          const lines = rawText.split('\n');
          let subjectName = lines[0].substring(0, 50); // Fallback to first line
          
          // Clean up text
          subjectName = subjectName.replace(/^[0-9A-Z]+\s+/, ''); // Remove subject code prefix if present
          
          // Check if subject exists, if not, create it
          let subjectId = '';
          const { data: existingSub } = await supabase
            .from('subjects')
            .select('id')
            .eq('user_id', user.id)
            .ilike('name', `%${subjectName}%`)
            .maybeSingle();

          if (existingSub) {
            subjectId = existingSub.id;
          } else {
            const newSub = await subjectService.createSubject({
              name: subjectName || 'Unknown Subject',
              code: null,
              staff_name: null,
              classroom: null,
              description: `Added via OCR on ${new Date().toLocaleDateString()}`
            });
            subjectId = newSub.id;
          }

          // Save the timetable entry
          await timetableService.createEntry({
            subject_id: subjectId,
            day_of_week: dayIndex,
            start_time: '00:00:00', // Will be resolved by the mapping later
            end_time: '00:00:00',
            hour: hourNumber, // We save the Hour number!
            room: null,
            staff_name: null,
            period_number: null
          });
        }
      }

      alert('Timetable successfully saved to your account!');
      navigate('/timetable');

    } catch (err) {
      console.error(err);
      alert('Failed to save timetable.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/timetable')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Upload Timetable</h2>
          <p className="text-slate-500 dark:text-slate-400">Extract and verify your schedule</p>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>}

      {!structuredData ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 shadow-sm flex flex-col items-center text-center">
          <UploadCloud className="h-16 w-16 text-blue-500 mb-4" />
          <h3 className="text-lg font-bold mb-2">Select a Timetable Image</h3>
          <p className="text-slate-500 mb-6">Our custom AI will extract the text</p>
          
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" id="file-upload" />
          
          <label 
            htmlFor="file-upload" 
            className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-blue-600 text-white hover:bg-blue-700 h-10 px-4 py-2"
          >
            Browse Files
          </label>
          
          {file && (
            <Button onClick={handleUpload} className="mt-4" isLoading={isUploading}>
              {isUploading ? 'AI is reading your timetable...' : 'Extract Text'}
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
            <h3 className="font-bold flex items-center gap-2"><FileText className="h-5 w-5" /> 3. Verify & Edit</h3>
            <Button variant="secondary" onClick={() => setStructuredData(null)}>Upload New</Button>
          </div>
          
          <div className="overflow-x-auto p-4">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr>
                  <th className="p-2 border bg-slate-50 dark:bg-slate-800 min-w-[100px]">Day / Hour</th>
                  {HOURS.map(h => (
                    <th key={h} className="p-2 border bg-slate-50 dark:bg-slate-800 min-w-[150px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map(day => (
                  <tr key={day}>
                    <td className="p-2 border font-bold bg-slate-50 dark:bg-slate-800">{day}</td>
                    {HOURS.map(hour => {
                      const cell = structuredData[day]?.[hour];
                      return (
                        <td key={hour} className="p-1 border align-top">
                          {cell ? (
                            <textarea
                              value={cell.raw_text}
                              onChange={(e) => handleTextChange(day, hour, e.target.value)}
                              className="w-full h-24 text-xs p-2 border rounded resize-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                            />
                          ) : (
                            <span className="text-slate-300 text-xs italic flex justify-center pt-8">Empty</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-800/50">
            <Button onClick={handleSave} isLoading={isSaving}>
              <CheckCircle className="mr-2 h-4 w-4" /> Confirm & Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}