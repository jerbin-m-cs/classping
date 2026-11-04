# ocr_engine/datasets/generate_data.py
import os
import random
from PIL import Image, ImageDraw, ImageFont

# The characters our model needs to learn (A-Z, a-z, 0-9, and some symbols)
VOCAB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.:/()"

# Sample words to build realistic timetable text
SUBJECTS = ["Data Science", "Theory of Computation", "Web Technology", "Quantum Computing", "Database Management"]
BATCHES = ["Batch 5 - CSE", "Batch 1", "Batch 5 - CTC II", "Batch 7 - Lecture Hall"]
ROOMS = ["CSLH006", "CSLH403", "Lab 10", "Room 204"]
CODES = ["23CS2046", "23CS2024", "23CS2013", "23CS2049"]

def generate_random_text():
    """Generates a random line of text that looks like a timetable entry."""
    choice = random.randint(0, 3)
    if choice == 0:
        return f"{random.choice(CODES)} {random.choice(SUBJECTS)}"
    elif choice == 1:
        return random.choice(SUBJECTS)
    elif choice == 2:
        return random.choice(BATCHES)
    else:
        return random.choice(ROOMS)

def create_image(text, font, output_path, img_w=256, img_h=64):
    """Draws text on a white background image."""
    img = Image.new('L', (img_w, img_h), color=255) # 'L' means grayscale (white bg)
    draw = ImageDraw.Draw(img)
    
    # Calculate text size to center it
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    
    # Draw the text in black
    x = 10 # Keep some padding on the left
    y = (img_h - text_h) // 2
    draw.text((x, y), text, font=font, fill=0) # 0 = black
    
    img.save(output_path)
    return text

def main():
    output_dir = "synthetic_train"
    os.makedirs(output_dir, exist_ok=True)
    
    # You will need a standard TTF font. Windows has Arial.
    # We will use Arial for this test.
    try:
        font = ImageFont.truetype("C:\\Windows\\Fonts\\arial.ttf", size=20)
    except IOError:
        print("Error: Could not find Arial font at C:\\Windows\\Fonts\\arial.ttf")
        return

    # Generate 100 sample images for now
    labels = []
    print("Generating 5000 synthetic training images...")
    for i in range(5000):
        text = generate_random_text()
        img_path = os.path.join(output_dir, f"img_{i}.png")
        create_image(text, font, img_path)
        labels.append(f"img_{i}.png\t{text}")
        
    # Save the ground truth labels (filename -> text)
    with open(os.path.join(output_dir, "labels.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(labels))
        
    print("Dataset generation complete! Check the 'synthetic_train' folder.")

if __name__ == "__main__":
    main()