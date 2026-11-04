# ocr_engine/training/train.py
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

# 1. Define the Vocabulary
VOCAB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.:/()"
CHAR_TO_IDX = {char: idx + 1 for idx, char in enumerate(VOCAB)} # 0 is reserved for CTC blank
IDX_TO_CHAR = {idx: char for char, idx in CHAR_TO_IDX.items()}
NUM_CLASSES = len(VOCAB) + 1

# 2. Custom Dataset Loader
class TimetableDataset(Dataset):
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
        
        # Load image as grayscale
        image = Image.open(img_path).convert('L')
        
        if self.transform:
            image = self.transform(image)
            
        # Convert text to tensor of indices
        target = [CHAR_TO_IDX.get(c, 0) for c in text]
        
        return image, torch.tensor(target, dtype=torch.long), text

# 3. Collate Function (Handles variable length text targets for CTC Loss)
def collate_fn(batch):
    images, targets, raw_texts = zip(*batch)
    images = torch.stack(images, 0)
    
    # CTC Loss requires a flattened target and input lengths
    target_lengths = torch.tensor([len(t) for t in targets], dtype=torch.long)
    targets = torch.cat(targets)
    
    return images, targets, target_lengths, raw_texts

def main():
    data_dir = "../datasets/synthetic_train"
    
    # Transform images to fixed size 32x256
    transform = transforms.Compose([
        transforms.Resize((32, 256)),
        transforms.ToTensor(),
        transforms.Normalize((0.5,), (0.5,))
    ])
    
    dataset = TimetableDataset(data_dir, transform=transform)
    dataloader = DataLoader(dataset, batch_size=16, shuffle=True, collate_fn=collate_fn)

    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Training on device: {device}")

    model = CRNN(num_classes=NUM_CLASSES).to(device)
    
    # CTC Loss function (handles sequence alignment)
    criterion = nn.CTCLoss(blank=0, zero_infinity=True)
    optimizer = optim.Adam(model.parameters(), lr=0.001)

    print("Starting training loop...")
    epochs = 15
    for epoch in range(epochs):
        model.train()
        total_loss = 0
        
        for batch_idx, (images, targets, target_lengths, raw_texts) in enumerate(dataloader):
            images = images.to(device)
            targets = targets.to(device)
            
            optimizer.zero_grad()
            
            # Forward pass
            preds = model(images) # (Batch, Seq_Length, Num_Classes)
            
            # Prepare for CTC Loss
            preds = preds.permute(1, 0, 2) # (Seq_Length, Batch, Num_Classes)
            seq_len = preds.size(0)
            batch_size = preds.size(1)
            
            input_lengths = torch.full(size=(batch_size,), fill_value=seq_len, dtype=torch.long).to(device)
            
            # Calculate Loss
            loss = criterion(preds, targets, input_lengths, target_lengths)
            
            # Backward pass
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            
            if batch_idx % 5 == 0:
                print(f"Epoch {epoch+1}/{epochs} | Batch {batch_idx}/{len(dataloader)} | Loss: {loss.item():.4f}")
                
        print(f"=== Epoch {epoch+1} completed. Average Loss: {total_loss/len(dataloader):.4f} ===")

    # Save the trained model checkpoint
    os.makedirs("../checkpoints", exist_ok=True)
    torch.save(model.state_dict(), "../checkpoints/crnn_model.pth")
    print("Model saved to checkpoints/crnn_model.pth")

if __name__ == "__main__":
    main()
    