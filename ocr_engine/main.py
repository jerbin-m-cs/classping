# ocr_engine/main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from parser.timetable_parser import parse_ocr_results
import shutil
import os
import uuid
import cv2

# Import our custom modules
from preprocessing.cleaner import preprocess_image
from recognition.predict import predict_image
from layout.slicer import slice_timetable

app = FastAPI(title="ClassPing Custom OCR API", version="1.0.0")

# Allow the React frontend to talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, change this to your frontend URL
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.get("/api/ocr/health")
def health_check():
    return {"status": "healthy", "model_loaded": os.path.exists("checkpoints/crnn_model.pth")}



# Replace the existing /api/ocr/upload endpoint with this:
@app.post("/api/ocr/upload")
async def process_ocr(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(('.png', '.jpg', '.jpeg')):
        raise HTTPException(status_code=400, detail="Only PNG and JPG files are supported.")

    job_id = str(uuid.uuid4())
    temp_input = os.path.join(UPLOAD_DIR, f"{job_id}_raw.png")
    temp_clean = os.path.join(UPLOAD_DIR, f"{job_id}_clean.png")
    cells_dir = os.path.join(UPLOAD_DIR, f"{job_id}_cells")
    
    with open(temp_input, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        # 1. Preprocess the whole image
        preprocess_image(temp_input, temp_clean)

        # 2. Slice into cells
        cell_paths = slice_timetable(temp_clean, cells_dir)

        # 3. Run OCR on each cell
                # 3. Run OCR on each cell
        extracted_data = []
        for cell in cell_paths: # cell is now a dictionary
            predicted_text = predict_image(cell["path"], model_path="checkpoints/crnn_finetuned.pth")
            
            # If the model found text and it's not just random noise
            if predicted_text.strip() and len(predicted_text.strip()) > 2:
                extracted_data.append({
                    "text": predicted_text,
                    "x": cell["x"],
                    "y": cell["y"],
                    "w": cell["w"],
                    "h": cell["h"]
                })

        # 4. Clean up temp files
        os.remove(temp_input)
        os.remove(temp_clean)
        #shutil.rmtree(cells_dir) # Delete the cell images after processing

                # Group the data by Day and Hour
        structured_data = parse_ocr_results(extracted_data)

        return {
            "success": True,
            "job_id": job_id,
            "total_cells": len(cell_paths),
            "structured_data": structured_data
        }

    except Exception as e:
        if os.path.exists(temp_input): os.remove(temp_input)
        if os.path.exists(temp_clean): os.remove(temp_clean)
        if os.path.exists(cells_dir): shutil.rmtree(cells_dir)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)