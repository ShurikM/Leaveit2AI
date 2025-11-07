# Smile Detector with Ollama

A web application that uses your webcam and Ollama's local vision models to detect when you're smiling. When a smile is detected, it plays a success sound announcing "You are smiling!"

## Features

- 📸 Real-time webcam access and video feed
- 🤖 Ollama local vision models for smile detection (private & free!)
- 🎯 Automatic periodic capture and analysis (every 3 seconds)
- 🔊 Audio feedback when smile detected (with text-to-speech fallback)
- 📊 Statistics tracking (checks performed, smiles detected)
- 💅 Beautiful, modern UI with animations

## Technology Stack

**Frontend:**
- HTML5
- Vanilla JavaScript
- WebRTC API (for webcam access)
- Canvas API (for frame capture)
- Web Speech API (text-to-speech fallback)

**Backend:**
- Node.js
- Express.js
- Ollama (Local Vision Models)

## Prerequisites

- Node.js (v14 or higher)
- Ollama installed on your Mac
- A vision-capable model (llama3.2-vision, llava, etc.)
- Webcam
- Modern browser (Chrome, Firefox, Safari, Edge)

## Installation

1. **Install Ollama:**
   ```bash
   brew install ollama
   ```

2. **Pull a vision model:**
   ```bash
   # Recommended for most Macs (16GB+ RAM)
   ollama pull llama3.2-vision:11b
   
   # OR for lighter Macs (8GB+ RAM)
   ollama pull llava:7b
   ```

3. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

4. **Set up environment variables (optional):**
   
   Create a `.env` file if you want to customize:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` to change model or settings:
   ```
   PORT=3000
   OLLAMA_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.2-vision:11b
   ```

## Usage

1. **Start the server:**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

2. **Open your browser:**
   
   Navigate to `http://localhost:3000`

3. **Use the application:**
   - Click "Start Detection" to begin
   - Allow webcam access when prompted
   - The app will analyze your face every 3 seconds
   - Try smiling! 😊
   - When a smile is detected, you'll hear "You are smiling!"

## How It Works

### Architecture Flow

1. **Frontend captures video frames:**
   - Uses WebRTC to access your webcam
   - Displays live video feed
   - Every 3 seconds, captures current frame to canvas
   - Converts frame to base64-encoded JPEG

2. **Backend processes requests:**
   - Receives base64 image from frontend
   - Forwards to Ollama local API with prompt
   - Returns analysis result to frontend

3. **AI analysis (runs locally on your Mac):**
   - Ollama vision model analyzes the image
   - Answers: "Is the person smiling?"
   - Returns "yes" or "no"

4. **User feedback:**
   - If smiling: plays sound, shows success message, stops detection
   - If not smiling: continues checking

## API Endpoints

### `GET /api/health`
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

### `POST /api/analyze-smile`
Analyzes an image for smile detection.

**Request:**
```json
{
  "image": "data:image/jpeg;base64,..."
}
```

**Response:**
```json
{
  "isSmiling": true,
  "rawResponse": "yes",
  "model": "llama3.2-vision:11b",
  "timestamp": "2025-11-07T10:30:00.000Z"
}
```

## Configuration

You can modify these settings in `public/app.js`:

```javascript
const CONFIG = {
    API_URL: 'http://localhost:3000/api',
    CAPTURE_INTERVAL: 3000,  // Milliseconds between checks
    VIDEO_WIDTH: 640,
    VIDEO_HEIGHT: 480
};
```

## Adding Custom Success Sound

The app uses text-to-speech by default. To use a custom sound:

1. Add an audio file named `success.mp3` to the `public/` folder
2. The app will automatically use it instead of text-to-speech

## Troubleshooting

**Webcam not accessible:**
- Make sure you granted camera permissions
- Check if another application is using the webcam
- Try a different browser

**Ollama errors:**
- Make sure Ollama is installed: `brew install ollama`
- Verify model is pulled: `ollama list`
- Check Ollama is running: `curl http://localhost:11434/api/tags`
- See OLLAMA_SETUP.md for detailed troubleshooting

**Server won't start:**
- Make sure port 3000 is not already in use
- Check that `.env` file exists with valid API key
- Verify all npm packages are installed

## Privacy & Security Notes

✅ **100% Private** - All processing happens locally on your Mac  
✅ **No cloud API** - Images never leave your computer  
✅ **No API keys needed** - Completely free to use  
✅ **Offline capable** - Works without internet connection  
- CORS is enabled - configure for production use
- Consider adding rate limiting for production

## License

MIT

## Credits

Built with Ollama - Run large language models locally
https://ollama.ai/

