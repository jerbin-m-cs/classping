# ocr_engine/datasets/label_crops.py
import os
import cv2
from PIL import Image

def label_images(folder_path):
    labels_file = os.path.join(folder_path, "labels.txt")
    
    # Load existing labels to skip already labeled images
    existing_labels = {}
    if os.path.exists(labels_file):
        with open(labels_file, "r", encoding="utf-8") as f:
            for line in f:
                parts = line.strip().split('\t')
                if len(parts) == 2:
                    existing_labels[parts[0]] = parts[1]

    images = [f for f in os.listdir(folder_path) if f.endswith(('.png', '.jpg'))]
    
    print(f"Found {len(images)} images. Let's label them!")
    print("Type 'skip' to skip an image, or 'quit' to stop.")

    for img_name in images:
        if img_name in existing_labels:
            continue # Skip already labeled
            
        img_path = os.path.join(folder_path, img_name)
        
        # Open the image in your default Windows photo viewer!
        img = Image.open(img_path)
        img.show() 
        
        print(f"\nImage: {img_name}")
        
        # Wait for user input in the terminal
        text = input("Enter the exact text (or type 'skip'): ")
        
        if text.lower() == 'skip':
            continue
            
        if text.lower() == 'quit':
            break
            
        # Save the label
        with open(labels_file, "a", encoding="utf-8") as f:
            f.write(f"{img_name}\t{text}\n")
        print(f"Saved: {img_name} -> {text}")

if __name__ == "__main__":
    label_images("custom_train")