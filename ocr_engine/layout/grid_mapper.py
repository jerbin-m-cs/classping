# ocr_engine/layout/grid_mapper.py
import cv2
import matplotlib.pyplot as plt
import json

def map_grid(image_path, output_json):
    img = cv2.imread(image_path)
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    
    print("STEP 1: Click the vertical lines between the columns.")
    print("Click 12 times from left to right (Day line, Hour 1 line, Hour 2 line, etc.)")
    print("Press ENTER when done.")
    
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.imshow(img_rgb)
    # Let user click vertical lines
    v_points = plt.ginput(12, timeout=0)
    plt.close()

    if len(v_points) < 12:
        print("You must click 12 vertical points. Aborting.")
        return

    # Sort x coordinates from left to right
    v_lines = sorted([int(p[0]) for p in v_points])
    print(f"Vertical lines saved: {v_lines}")

    print("\nSTEP 2: Click the horizontal lines between the rows.")
    print("Click 6 times from top to bottom (Header line, Mon line, Tue line, etc.)")
    print("Press ENTER when done.")

    fig, ax = plt.subplots(figsize=(12, 8))
    ax.imshow(img_rgb)
    # Let user click horizontal lines
    h_points = plt.ginput(6, timeout=0)
    plt.close()

    if len(h_points) < 6:
        print("You must click 6 horizontal points. Aborting.")
        return

    # Sort y coordinates from top to bottom
    h_lines = sorted([int(p[1]) for p in h_points])
    print(f"Horizontal lines saved: {h_lines}")

    grid_data = {
        "vertical_lines": v_lines,
        "horizontal_lines": h_lines
    }
    
    with open(output_json, "w") as f:
        json.dump(grid_data, f, indent=4)
    print(f"\nPerfect grid coordinates saved to {output_json}!")

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python grid_mapper.py <path_to_image>")
        sys.exit(1)
    map_grid(sys.argv[1], "grid_config.json")