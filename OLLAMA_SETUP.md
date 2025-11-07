# Ollama Setup Guide for Mac

## Quick Start

### 1. Install Ollama

```bash
brew install ollama
```

Or download from: https://ollama.ai/download

### 2. Ollama runs automatically on macOS after installation
Once installed, Ollama runs as a background service automatically.

### 3. Pull a Vision Model

Choose one based on your Mac specs:

**For M1/M2/M3 Macs with 16GB+ RAM (Recommended):**
```bash
ollama pull llama3.2-vision:11b
```

**For High-End Macs (32GB+ RAM):**
```bash
ollama pull llama3.2-vision:90b
```

**For Older or Lower-Spec Macs:**
```bash
ollama pull llava:7b
```

**For Maximum Speed (Lightweight):**
```bash
ollama pull moondream
```

### 4. Verify Installation

```bash
# List installed models
ollama list

# Test the model
ollama run llama3.2-vision:11b
```

### 5. Configure Your App

Create `.env` file:
```bash
PORT=3000
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2-vision:11b
```

Change `OLLAMA_MODEL` to match the model you pulled.

### 6. Start Your Application

```bash
npm install
npm start
```

## Model Comparison

| Model | Size | RAM Required | Speed | Quality | Best For |
|-------|------|--------------|-------|---------|----------|
| llama3.2-vision:11b | 11GB | 16GB+ | Fast | Excellent | **Recommended for most Macs** |
| llama3.2-vision:90b | 90GB | 64GB+ | Slower | Best | Mac Studio/Pro with lots of RAM |
| llava:7b | 7GB | 8GB+ | Very Fast | Good | Older Macs or quick testing |
| llava:13b | 13GB | 16GB+ | Fast | Very Good | Alternative to llama3.2 |
| moondream | 2GB | 4GB+ | Fastest | Decent | Maximum speed priority |

## Checking Your Mac Specs

To see your Mac's specs:
1. Click Apple menu () → About This Mac
2. Check "Memory" (RAM)
3. Check chip (M1/M2/M3 vs Intel)

## Troubleshooting

### "Cannot connect to Ollama"

Check if Ollama is running:
```bash
# Check if Ollama service is running
curl http://localhost:11434/api/tags

# If not running, start it
ollama serve
```

On macOS, Ollama should start automatically. If not:
```bash
# Start Ollama service
brew services start ollama
```

### "Model not found"

Pull the model first:
```bash
ollama pull llama3.2-vision:11b
```

Verify it's installed:
```bash
ollama list
```

### Slow Performance

1. Use a smaller model:
   ```bash
   ollama pull llava:7b
   ```
   
2. Update your `.env`:
   ```
   OLLAMA_MODEL=llava:7b
   ```

3. Close other applications to free up RAM

### Model Takes Too Much RAM

Switch to a smaller model:
```bash
ollama pull moondream
```

Update `.env`:
```
OLLAMA_MODEL=moondream
```

## Testing Ollama Directly

Test vision capability:
```bash
# Start interactive session
ollama run llama3.2-vision:11b

# Then type a prompt (won't work with actual images in CLI, but tests if model loads)
>>> Describe what you see
```

## Updating Models

```bash
# Update a model to latest version
ollama pull llama3.2-vision:11b

# Remove old model
ollama rm llama3.2-vision:11b
```

## Performance Tips

1. **Close unused applications** - Free up RAM
2. **Use smaller models** - If detection is slow
3. **Adjust capture interval** - Increase from 3s to 5s in `public/app.js`
4. **Keep Mac plugged in** - Better performance when not on battery

## Advantages of Ollama vs ChatGPT API

✅ **Free** - No API costs  
✅ **Private** - Images never leave your Mac  
✅ **Offline** - Works without internet  
✅ **No rate limits** - Use as much as you want  
✅ **Fast** - Local processing  

## Need Help?

- Ollama Documentation: https://ollama.ai/
- Ollama GitHub: https://github.com/ollama/ollama
- Model Library: https://ollama.ai/library

