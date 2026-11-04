# ocr_engine/layout/slicer.py
import cv2
import os
import uuid
import json

def slice_timetable(image_path, output_dir, config_path="grid_config.json"):
    print("Starting slicer...")
    os.makedirs(output_dir, exist_ok=True)
    
    # Check for config
    if not os.path.exists(config_path):
        config_path = os.path.join(os.path.dirname(__file__), "grid_config.json")
        
    if not os.path.exists(config_path):
        print(f"ERROR: Could not find grid_config.json at {config_path}")
        return []

    with open(config_path, "r") as f:
        config = json.load(f)

    print(f"Loaded config with {len(config['vertical_lines'])} vertical and {len(config['horizontal_lines'])} horizontal lines.")

    img = cv2.imread(image_path)
    if img is None:
        print(f"ERROR: Could not load image {image_path}")
        return []

    v_lines = config["vertical_lines"]
    h_lines = config["horizontal_lines"]
    
    cell_paths = []
    
    for row in range(1, len(h_lines)):
        for col in range(1, len(v_lines)):
            x1 = v_lines[col - 1]
            x2 = v_lines[col]
            y1 = h_lines[row - 1]
            y2 = h_lines[row]
            
            pad = 4
            crop_x1, crop_y1 = max(0, x1 + pad), max(0, y1 + pad)
            crop_x2, crop_y2 = min(img.shape[1], x2 - pad), min(img.shape[0], y2 - pad)
            
            cell_img = img[crop_y1:crop_y2, crop_x1:crop_x2]
            
            if cell_img.size == 0:
                print(f"Row {row-1} Col {col-1}: Crop size is 0!")
                continue
            
            # REMOVED the cv2.mean check. Let's save everything.
            filename = f"r{row-1}_c{col-1}.png"
            filepath = os.path.join(output_dir, filename)
            cv2.imwrite(filepath, cell_img)
            
            cell_paths.append({
                "path": filepath,
                "day": row - 1,
                "hour": col - 1,
                "x": crop_x1,
                "y": crop_y1,
                "w": crop_x2 - crop_x1,
                "h": crop_y2 - crop_y1
            })

    print(f"Saved {len(cell_paths)} images to {output_dir}")
    return cell_paths

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python slicer.py <path_to_image>")
        sys.exit(1)
    slice_timetable(sys.argv[1], "../temp_uploads/cells")