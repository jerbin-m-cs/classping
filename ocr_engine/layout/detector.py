# ocr_engine/layout/detector.py
import cv2
import numpy as np
import os

def detect_grid_lines(image_path: str, output_path: str):
    """
    Detects the grid lines in a timetable image.
    """
    print(f"Loading preprocessed image from: {image_path}")
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    
    if img is None:
        raise ValueError("Could not read image.")

    # 1. Invert the image (make background black, text/lines white)
    # OpenCV's line detection works better on white objects against a black background.
    inverted = cv2.bitwise_not(img)

    # 2. Define kernels for horizontal and vertical line extraction
    # A kernel is a small matrix. We make it a long horizontal or vertical line.
    horizontal_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (40, 1))
    vertical_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, 40))

    # 3. Extract horizontal and vertical lines using morphological operations
    # This erodes everything that isn't the shape of the kernel
    horizontal_lines = cv2.morphologyEx(inverted, cv2.MORPH_OPEN, horizontal_kernel, iterations=2)
    vertical_lines = cv2.morphologyEx(inverted, cv2.MORPH_OPEN, vertical_kernel, iterations=2)

    # 4. Combine the lines
    grid_mask = cv2.addWeighted(horizontal_lines, 0.5, vertical_lines, 0.5, 0.0)

    # 5. Find intersections (Contours)
    # This finds the empty boxes (cells) created by the grid
    contours, _ = cv2.findContours(grid_mask, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)

    print(f"Detected {len(contours)} potential grid cells.")

    # 6. Draw the boxes we found on a copy of the original image (for visual verification)
    # Convert original image to color so we can draw red boxes
    output_img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    
    for c in contours:
        # Approximate the polygon (box)
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.02 * peri, True)
        
        # If it's a rectangle (4 corners) and it's not tiny (noise), draw it
        x, y, w, h = cv2.boundingRect(approx)
        if w > 30 and h > 30: # Ignore tiny boxes
            cv2.rectangle(output_img, (x, y), (x + w, y + h), (0, 0, 255), 2) # Red box

    # 7. Save the output
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    cv2.imwrite(output_path, output_img)
    print(f"Grid detection output saved to: {output_path}")

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python detector.py <path_to_preprocessed_image>")
        sys.exit(1)
        
    input_img = sys.argv[1]
    output_img = "../datasets/grid_detection.png"
    detect_grid_lines(input_img, output_img)