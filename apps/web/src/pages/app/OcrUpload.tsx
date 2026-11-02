// src/pages/app/OcrUpload.tsx
import { useState } from 'react';
import Tesseract from 'tesseract.js';
import { Button } from '../../components/ui/Button';
import { UploadCloud, FileText, CheckCircle, ArrowLeft, Wand2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { parseTimetableText, type ParsedClass } from '../../utils/ocrParser';
import { imageService } from '../../services/image.service';
import { timetableService } from '../../services/timetable.service';
import { subjectService, type Subject } from '../../services/subject.service';

export default function OcrUpload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extractedText, setExtractedText] = useState('');
  
  const [parsedClasses, setParsedClasses] = useState<ParsedClass[]>([]);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setError('');
      setExtractedText('');
      setIsReviewing(false);
    }
  };

  const processImage = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError('');
    
    try {
      const result = await Tesseract.recognize(file, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100));
        },
      });
      setExtractedText(result.data.text);
    } catch (err) {
      setError('Failed to read the image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleParse = async () => {
    const parsed = parseTimetableText(extractedText);
    if (parsed.length === 0) {
      return setError('Could not find any classes in the text. Please check the format.');
    }
    
    // Load subjects so we can map them later
    try {
      const subjectsData = await subjectService.getSubjects();
      setSubjects(subjectsData);
    } catch (err) {
      console.error('Failed to load subjects', err);
    }

    setParsedClasses(parsed);
    setIsReviewing(true);
  };

  const updateParsedClass = (index: number, field: keyof ParsedClass, value: string | number) => {
    const updated = [...parsedClasses];
    updated[index] = { ...updated[index], [field]: value };
    setParsedClasses(updated);
  };

    const handleSaveToDb = async () => {
    if (!file) return;
    setIsSaving(true);
    try {
      // 1. Upload image
      await imageService.uploadTimetableImage(file);

      // 2. Map subjects and save classes
      for (const cls of parsedClasses) {
        // Find if the subject already exists by name (case-insensitive)
        let subject = subjects.find(s => s.name.toLowerCase().includes(cls.subject_name.toLowerCase()));
        let subjectId: string = subject?.id || '';

        // If it doesn't exist, create it automatically!
        if (!subjectId) {
          const newSub = await subjectService.createSubject({
            name: cls.subject_name || 'Unknown Subject', // Fallback to prevent undefined
            code: null,
            staff_name: cls.staff_name || null,
            classroom: cls.room || null,
            description: 'Added via OCR'
          });
          subjectId = newSub.id;
        }

        // 3. Save timetable entry
        await timetableService.createEntry({
          subject_id: subjectId, // TypeScript now knows this is a guaranteed string
          day_of_week: cls.day_of_week,
          start_time: cls.start_time + ':00',
          end_time: cls.end_time + ':00',
          room: cls.room || null,
          staff_name: cls.staff_name || null,
          period_number: null
        });
      }

      alert('Timetable saved successfully!');
      navigate('/timetable');
    } catch (err) {
      console.error(err);
      setError('Failed to save timetable. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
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

      {!isReviewing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upload Area */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><UploadCloud className="h-5 w-5" /> 1. Upload Image</h3>
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 relative min-h-[300px]">
              <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              {preview ? <img src={preview} className="max-h-[250px] object-contain rounded-md" /> : <p className="text-slate-500">Click to browse</p>}
            </div>
            {file && !extractedText && (
              <Button onClick={processImage} className="w-full mt-4" isLoading={isProcessing}>
                {isProcessing ? `Scanning... ${progress}%` : 'Scan Image'}
              </Button>
            )}
          </div>

          {/* Extracted Text Area */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
            <h3 className="font-bold mb-4 flex items-center gap-2"><FileText className="h-5 w-5" /> 2. Review Text</h3>
            <textarea
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Text will appear here..."
              className="flex-1 min-h-[250px] w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            {extractedText && (
              <Button onClick={handleParse} className="w-full mt-4">
                <Wand2 className="mr-2 h-4 w-4" /> Parse to Classes
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* Review Table Area */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
            <h3 className="font-bold text-slate-900 dark:text-white">3. Verify & Edit</h3>
            <Button variant="secondary" onClick={() => setIsReviewing(false)}>Back to Text</Button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-100 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Day</th>
                  <th className="px-4 py-3">Start Time</th>
                  <th className="px-4 py-3">End Time</th>
                  <th className="px-4 py-3">Subject Name</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Staff</th>
                </tr>
              </thead>
              <tbody>
                {parsedClasses.map((cls, index) => (
                  <tr key={index} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-2">
                      <select 
                        value={cls.day_of_week} 
                        onChange={(e) => updateParsedClass(index, 'day_of_week', parseInt(e.target.value))}
                        className="bg-transparent border border-slate-300 rounded px-2 py-1 w-full"
                      >
                        <option value={1}>Monday</option>
                        <option value={2}>Tuesday</option>
                        <option value={3}>Wednesday</option>
                        <option value={4}>Thursday</option>
                        <option value={5}>Friday</option>
                        <option value={6}>Saturday</option>
                        <option value={0}>Sunday</option>
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input type="time" value={cls.start_time} onChange={(e) => updateParsedClass(index, 'start_time', e.target.value)} className="bg-transparent border border-slate-300 rounded px-2 py-1 w-28" />
                    </td>
                    <td className="px-4 py-2">
                      <input type="time" value={cls.end_time} onChange={(e) => updateParsedClass(index, 'end_time', e.target.value)} className="bg-transparent border border-slate-300 rounded px-2 py-1 w-28" />
                    </td>
                    <td className="px-4 py-2">
                      <input type="text" value={cls.subject_name} onChange={(e) => updateParsedClass(index, 'subject_name', e.target.value)} className="bg-transparent border border-slate-300 rounded px-2 py-1 w-full" />
                    </td>
                    <td className="px-4 py-2">
                      <input type="text" value={cls.room} onChange={(e) => updateParsedClass(index, 'room', e.target.value)} className="bg-transparent border border-slate-300 rounded px-2 py-1 w-full" />
                    </td>
                    <td className="px-4 py-2">
                      <input type="text" value={cls.staff_name} onChange={(e) => updateParsedClass(index, 'staff_name', e.target.value)} className="bg-transparent border border-slate-300 rounded px-2 py-1 w-full" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
            <p className="text-sm text-slate-500">Review the data carefully. New subjects will be created automatically.</p>
            <Button onClick={handleSaveToDb} isLoading={isSaving}>
              <Save className="mr-2 h-4 w-4" /> Confirm & Save All
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}