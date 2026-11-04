# ocr_engine/recognition/predict.py
import torch
import cv2
import numpy as np
import os
from recognition.model import CRNN

# Vocabulary must match the one used in training
VOCAB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.:/()"
IDX_TO_CHAR = {idx + 1: char for idx, char in enumerate(VOCAB)}
IDX_TO_CHAR[0] = '' # 0 is the CTC blank token

def decode_prediction(preds):
    """
    Takes the raw output from the model and decodes it into text using CTC Greedy Decoder.
    """
    # Get the index of the highest probability character at each timestep
    best_path = torch.argmax(preds, dim=2) # Shape: (Sequence_Length, Batch_Size)
    
    # We only process the first item in the batch
    best_path = best_path[:, 0].tolist()
    
    # CTC Decoding rules:
    # 1. Merge repeated characters
    # 2. Remove blanks (0)
    decoded_text = []
    prev_char = 0
    for char_idx in best_path:
        if char_idx != 0 and char_idx != prev_char:
            decoded_text.append(IDX_TO_CHAR.get(char_idx, ''))
        prev_char = char_idx
        
    return "".join(decoded_text)

# Replace the predict_image function in recognition/predict.py with this:

def predict_image(image_path, model_path="../checkpoints/crnn_model.pth"):
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    num_classes = len(VOCAB) + 1
    model = CRNN(num_classes=num_classes).to(device)
    
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found at {model_path}.")
        
    model.load_state_dict(torch.load(model_path, map_location=device))
    model.eval()
    
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError("Could not read image.")
        
    # NEW: Smart Padding
    # If the image is too tall/narrow, pad it with white (255) to the right
    h, w = img.shape
    target_aspect = 256 / 32 # 8.0
    current_aspect = w / h
    
    if current_aspect < target_aspect:
        # Needs padding
        target_w = int(h * target_aspect)
        pad_amount = target_w - w
        img = cv2.copyMakeBorder(img, 0, 0, 0, pad_amount, cv2.BORDER_CONSTANT, value=255)

    # Resize to 32x256
    img = cv2.resize(img, (256, 32))
    
    img = img.astype(np.float32) / 255.0
    img = (img - 0.5) / 0.5
    
    img_tensor = torch.tensor(img).unsqueeze(0).unsqueeze(0).to(device)
    
    with torch.no_grad():
        preds = model(img_tensor)
        preds = preds.permute(1, 0, 2)
        
    predicted_text = decode_prediction(preds)
    return predicted_text

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python predict.py <path_to_test_image>")
        sys.exit(1)
        
    test_img = sys.argv[1]
    result = predict_image(test_img)
    print(f"\nInput Image: {test_img}")
    print(f"Predicted Text: '{result}'")