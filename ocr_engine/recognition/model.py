# ocr_engine/recognition/model.py
import torch
import torch.nn as nn

class CRNN(nn.Module):
    def __init__(self, num_classes, hidden_size=256):
        super(CRNN, self).__init__()
        
        # 1. CNN Feature Extraction
        # Input: (Batch, 1, 32, 256)
        self.cnn = nn.Sequential(
            # 32x256 -> 16x128
            nn.Conv2d(1, 64, kernel_size=3, padding=1), nn.ReLU(True), nn.MaxPool2d(2, 2),
            # 16x128 -> 8x64
            nn.Conv2d(64, 128, kernel_size=3, padding=1), nn.ReLU(True), nn.MaxPool2d(2, 2),
            # 8x64 -> 4x32
            nn.Conv2d(128, 256, kernel_size=3, padding=1), nn.ReLU(True),
            nn.Conv2d(256, 256, kernel_size=3, padding=1), nn.ReLU(True), nn.MaxPool2d((2, 1)), # Pool height only
            # 4x32 -> 2x32
            nn.Conv2d(256, 512, kernel_size=3, padding=1), nn.ReLU(True), 
            nn.Conv2d(512, 512, kernel_size=3, padding=1), nn.ReLU(True), nn.MaxPool2d((2, 1)), # Pool height only
            # 2x32 -> 1x32
            nn.Conv2d(512, 512, kernel_size=3, padding=1), nn.ReLU(True),
            nn.MaxPool2d((2, 1)) # Final pool to make height 1
        )
        
        # 2. RNN Sequence Modeling
                # 2. RNN Sequence Modeling
        # We define them separately instead of nn.Sequential to handle the tuple output
        self.rnn1 = nn.LSTM(512, hidden_size, bidirectional=True, batch_first=True)
        self.rnn2 = nn.LSTM(hidden_size * 2, hidden_size, bidirectional=True, batch_first=True)
        
        # 3. Linear Layer
        self.fc = nn.Linear(hidden_size * 2, num_classes)

    def forward(self, x):
        # CNN forward
        conv = self.cnn(x)
        
        # Reshape for RNN
        b, c, h, w = conv.size()
        
        # Assertion check
        assert h == 1, f"Height must be 1 after CNN, got {h}"
        
        conv = conv.squeeze(2) # Remove height dimension
        conv = conv.permute(0, 2, 1) # (Batch, Width, Channels)
        
        # RNN forward (Unpacking the tuple!)
        rnn_out1, _ = self.rnn1(conv)
        rnn_out2, _ = self.rnn2(rnn_out1)
        
        # Linear layer
        output = self.fc(rnn_out2)
        
        return output
    
if __name__ == "__main__":
    vocab = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.:/()"
    num_classes = len(vocab) + 1
    model = CRNN(num_classes=num_classes)
    
    dummy_input = torch.randn(2, 1, 32, 256)
    output = model(dummy_input)
    
    print("Model architecture is valid!")
    print(f"Output shape: {output.shape}") # Should be (2, 32, 78)