# ocr_engine/preprocessing/cleaner.py
import cv2
import numpy as np
import os

def preprocess_image(image_path: str, output_path: str):
    """
    Cleans a timetable image to prepare it for text detection.
    """
    print(f"Loading image from: {image_path}")
    
    # 1. Load image
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError(f"Could not read image at {image_path}")

    # 2. Convert to Grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 3. Resize if too large (saves memory and speeds up processing)
    # We want a max width of 2000px to keep text readable but manageable.
    height, width = gray.shape
    if width > 2000:
        ratio = 2000 / width
        new_dim = (2000, int(height * ratio))
        gray = cv2.resize(gray, new_dim, interpolation=cv2.INTER_AREA)

    # 4. Noise Removal (Bilateral Filter)
    # This removes noise but keeps the edges of the letters sharp.
    denoised = cv2.bilateralFilter(gray, 9, 75, 75)

    # 5. Contrast Enhancement (Adaptive Thresholding)
    # Instead of a global threshold, it calculates the threshold for small regions.
    # This handles uneven lighting (like shadows in a photo).
    thresh = cv2.adaptiveThreshold(
        denoised, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        11, # Block size
        2   # Constant subtracted from the mean
    )

    # 6. Save output
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    cv2.imwrite(output_path, thresh)
    print(f"Preprocessed image saved to: {output_path}")
    return output_path

if __name__ == "__main__":
    # Quick test script
    import sys
    
    # You can test it by passing the path to your timetable image
    if len(sys.argv) < 2:
        print("Usage: python cleaner.py <path_to_image>")
        sys.exit(1)
        
    input_img = sys.argv[1]
    output_img = "../datasets/test_output.png" # Save to a test folder
    preprocess_image(input_img, output_img)