// src/utils/ocrParser.ts
export interface ParsedClass {
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject_name: string;
  staff_name: string;
  room: string;
}

// Map string days to our DB integer days (0 = Sunday, 1 = Monday...)
const DAY_MAP: Record<string, number> = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6
};

export function parseTimetableText(text: string): ParsedClass[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const parsedClasses: ParsedClass[] = [];
  
  let currentDay = 1; // Default to Monday if not found

  for (const line of lines) {
    const lowerLine = line.toLowerCase();

    // 1. Check if the line is just a day name (or starts with one)
    let foundDay = false;
    for (const [key, value] of Object.entries(DAY_MAP)) {
      if (lowerLine === key || lowerLine.startsWith(key + ' ')) {
        currentDay = value;
        foundDay = true;
        break;
      }
    }
    
    // If the line was just a day header, skip to the next line
    if (foundDay && line.length < 12) continue;

    // 2. Look for a time range (e.g., 09:00 - 10:00, 9:00-10:00, 10:00 AM - 11:00 AM)
    // Regex matches: 09:00, 9:00, 10:00 AM, etc.
    const timeRegex = /(\d{1,2}[:.]\d{2})\s*(?:[aApP][mM])?\s*[-to]+\s*(\d{1,2}[:.]\d{2})\s*(?:[aApP][mM])?/;
    const match = line.match(timeRegex);

    if (match) {
      // Clean up the times to standard HH:MM format
      let start = match[1].replace('.', ':');
      let end = match[2].replace('.', ':');
      
      // If it's a single digit hour like "9:00", pad it to "09:00"
      if (start.length === 4) start = '0' + start;
      if (end.length === 4) end = '0' + end;

      // Extract the remaining text for subject/staff/room
      let remainingText = line.replace(match[0], '').trim();
      // Remove common separators like "-", "|", ":"
      remainingText = remainingText.replace(/^[-|:]+/, '').trim();

      // Basic heuristic to split subject and room/staff
      let subject = remainingText;
      let room = '';
      let staff = '';

      // Look for keywords like "Room", "Block", "Lab"
      const roomMatch = remainingText.match(/(Room|Block|Lab|Hall)\s*[\w\d]+/i);
      if (roomMatch) {
        room = roomMatch[0];
        subject = remainingText.replace(room, '').trim();
      }

      // If the subject is still very long, it might contain the staff name
      // (This is a basic parser, users will fix it in the UI)
      
      parsedClasses.push({
        day_of_week: currentDay,
        start_time: start,
        end_time: end,
        subject_name: subject || 'Unknown Subject',
        room: room,
        staff_name: staff
      });
    }
  }

  return parsedClasses;
}