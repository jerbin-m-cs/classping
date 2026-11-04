# ocr_engine/training/finetune.py
import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from PIL import Image
import torchvision.transforms as transforms
import sys

# Append the root directory so we can import the model
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from recognition.model import CRNN

# 1. Define the Vocabulary (Must match the original model)
VOCAB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.:/()"
CHAR_TO_IDX = {char: idx + 1 for idx, char in enumerate(VOCAB)}
NUM_CLASSES = len(VOCAB) + 1

# 2. Dataset Loader
class CustomTimetableDataset(Dataset):
    def __init__(self, data_dir, transform=None):
        self.data_dir = data_dir
        self.transform = transform
        self.samples = []
        
        labels_path = os.path.join(data_dir, "labels.txt")
        with open(labels_path, 'r', encoding='utf-8') as f:
            for line in f:
                parts = line.strip().split('\t')
                if len(parts) == 2:
                    img_name, text = parts
                    self.samples.append((img_name, text))

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        img_name, text = self.samples[idx]
        img_path = os.path.join(self.data_dir, img_name)
        
        image = Image.open(img_path).convert('L')
        if self.transform:
            image = self.transform(image)
            
        target = [CHAR_TO_IDX.get(c, 0) for c in text]
        return image, torch.tensor(target, dtype=torch.long), text

def collate_fn(batch):
    images, targets, raw_texts = zip(*batch)
    images = torch.stack(images, 0)
    target_lengths = torch.tensor([len(t) for t in targets], dtype=torch.long)
    targets = torch.cat(targets)
    return images, targets, target_lengths, raw_texts

def main():
    # Path to your labeled real data
    data_dir = "../datasets/custom_train"
    
    # Use the same transform as before
    transform = transforms.Compose([
        transforms.Resize((32, 256)),
        transforms.ToTensor(),
        transforms.Normalize((0.5,), (0.5,))
    ])
    
    dataset = CustomTimetableDataset(data_dir, transform=transform)
    if len(dataset) == 0:
        print("Error: No data found in custom_train folder.")
        return

    # Using a small batch size because we have less data
    dataloader = DataLoader(dataset, batch_size=2, shuffle=True, collate_fn=collate_fn)

    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Fine-tuning on device: {device}")
    print(f"Loaded {len(dataset)} custom images.")

    model = CRNN(num_classes=NUM_CLASSES).to(device)
    
    # Load the pre-trained weights from Colab!
    checkpoint_path = "../checkpoints/crnn_model.pth"
    if os.path.exists(checkpoint_path):
        print(f"Loading base model from {checkpoint_path}...")
        model.load_state_dict(torch.load(checkpoint_path, map_location=device))
    else:
        print("Warning: Base model not found. Training from scratch.")
    
    criterion = nn.CTCLoss(blank=0, zero_infinity=True)
    
    # LOWER LEARNING RATE for fine-tuning!
    # We don't want to destroy the base knowledge, just nudge it.
    optimizer = optim.Adam(model.parameters(), lr=0.0001)

    print("Starting fine-tuning loop...")
    epochs = 50 # We can do more epochs since the dataset is small
    
    for epoch in range(epochs):
        model.train()
        total_loss = 0
        
        for batch_idx, (images, targets, target_lengths, raw_texts) in enumerate(dataloader):
            images = images.to(device)
            targets = targets.to(device)
            
            optimizer.zero_grad()
            
            preds = model(images) 
            preds = preds.permute(1, 0, 2) 
            seq_len = preds.size(0)
            batch_size = preds.size(1)
            
            input_lengths = torch.full(size=(batch_size,), fill_value=seq_len, dtype=torch.long).to(device)
            
            loss = criterion(preds, targets, input_lengths, target_lengths)
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            
        if (epoch + 1) % 10 == 0 or epoch == 0:
            print(f"Epoch {epoch+1}/{epochs} completed. Average Loss: {total_loss/len(dataloader):.4f}")

    # Save the fine-tuned model!
    os.makedirs("../checkpoints", exist_ok=True)
    torch.save(model.state_dict(), "../checkpoints/crnn_finetuned.pth")
    print("Fine-tuned model saved to checkpoints/crnn_finetuned.pth")

if __name__ == "__main__":
    main()