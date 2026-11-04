# ocr_engine/parser/timetable_parser.py
def parse_ocr_results(extracted_data):
    """
    Groups the flat list of extracted text into a structured timetable.
    """
    DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    
    structured_timetable = {}
    
    for item in extracted_data:
        # We know the row and column from the slicer!
        # row 0 = Monday, col 0 = Hour 1
        day_idx = item.get("day", 0)
        hour_idx = item.get("hour", 0)
        
        # Ensure we don't go out of bounds
        if day_idx >= len(DAYS) or hour_idx >= len(HOURS):
            continue
            
        day_name = DAYS[day_idx]
        hour_name = f"Hour {HOURS[hour_idx]}"
        
        if day_name not in structured_timetable:
            structured_timetable[day_name] = {}
            
        structured_timetable[day_name][hour_name] = {
            "raw_text": item["text"],
            "confidence": 0.90 # Placeholder for now
        }
        
    return structured_timetable