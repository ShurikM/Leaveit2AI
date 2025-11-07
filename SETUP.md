# Quick Setup Guide - Ollama Version

## Step-by-Step Instructions

### 1. Install Ollama
```bash
brew install ollama
```

Or download from: https://ollama.ai/download

**Note:** Ollama runs automatically as a background service on macOS after installation.

### 2. Pull a Vision Model

Choose based on your Mac:

**M1/M2/M3 Mac with 16GB+ RAM (Recommended):**
```bash
ollama pull llama3.2-vision:11b
```

**Older Mac or 8GB RAM:**
```bash
ollama pull llava:7b
```

**Need faster performance:**
```bash
ollama pull moondream
```

### 3. Verify Model is Installed
```bash
ollama list
```

You should see your model in the list.

### 4. Install Node.js Dependencies
```bash
npm install
```

### 5. (Optional) Configure Model

If you want to use a different model, create a `.env` file:
```bash
echo "PORT=3000" > .env
echo "OLLAMA_URL=http://localhost:11434" >> .env
echo "OLLAMA_MODEL=llama3.2-vision:11b" >> .env
```

Change the model name to match what you pulled in step 2.

### 6. Start the Server
```bash
npm start
```

You should see:
```
Server is running on http://localhost:3000
Using Ollama at: http://localhost:11434
Model: llama3.2-vision:11b
```

### 7. Open the Application
Open your browser and go to:
```
http://localhost:3000
```

### 8. Use the Application
1. Click "Start Detection"
2. Allow webcam access when browser asks
3. See yourself on screen
4. Try smiling! 😊
5. The app checks every 3 seconds
6. When you smile, it will say "You are smiling!"

## Troubleshooting

**"Cannot connect to Ollama"**
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not, Ollama should auto-start on macOS. Try:
brew services restart ollama
```

**"Model not found"**
```bash
# Check what models you have
ollama list

# Pull the model
ollama pull llama3.2-vision:11b
```

**"Too slow" or "Running out of memory"**
- Use a smaller model:
  ```bash
  ollama pull llava:7b
  ```
- Update `.env`:
  ```
  OLLAMA_MODEL=llava:7b
  ```
- Close other applications to free RAM

**Server won't start**
- Make sure port 3000 is not in use
- Check that `npm install` completed successfully

## Model Recommendations by Mac

| Your Mac | Recommended Model | Command |
|----------|------------------|---------|
| M3 Max/Ultra, 32GB+ | llama3.2-vision:90b | `ollama pull llama3.2-vision:90b` |
| M1/M2/M3, 16GB+ | **llama3.2-vision:11b** | `ollama pull llama3.2-vision:11b` |
| Any Mac, 8-16GB | llava:7b | `ollama pull llava:7b` |
| Older Mac, <8GB | moondream | `ollama pull moondream` |

## Why Ollama is Great

✅ **Free** - No API costs ever  
✅ **Private** - Your images stay on your Mac  
✅ **Fast** - Local processing, no internet needed  
✅ **Offline** - Works anywhere  
✅ **Unlimited** - No rate limits  

## Need More Help?

See `OLLAMA_SETUP.md` for detailed Ollama configuration and troubleshooting.
