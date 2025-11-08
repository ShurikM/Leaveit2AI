# AI Vision Detector with Ollama

A versatile web application that uses your webcam and Ollama's local vision models to detect **anything you describe**. Want to detect a dog? A person smiling? Boiling water? A free parking spot? Just type what you're looking for and let AI vision do the rest!

## Features

- 🔍 **Detect Anything** - Describe what you want to detect in natural language
- 📸 Real-time webcam access and video feed
- 🤖 Ollama local vision models (private, free, and powerful!)
- 🎯 Automatic periodic capture and analysis (every 3 seconds)
- 🔊 Audio feedback when detection successful (with text-to-speech)
- 📊 Statistics tracking (checks performed, successful detections)
- 💅 Beautiful, modern UI with quick example buttons
- 🎨 Support for multiple cameras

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
   - Enter what you want to detect in the text field (or use quick examples)
   - Click "Start Detection" to begin
   - Allow webcam access when prompted
   - The app will analyze your video feed every 3 seconds
   - When your target is detected, you'll hear an announcement and detection stops!

## How It Works

### Architecture Flow

1. **User defines detection target:**
   - Enter natural language description (e.g., "a dog", "water boiling", "a person smiling")
   - Use quick example buttons for common detections

2. **Frontend captures video frames:**
   - Uses WebRTC to access your webcam
   - Displays live video feed
   - Every 3 seconds, captures current frame to canvas
   - Converts frame to base64-encoded JPEG

3. **Backend processes requests:**
   - Receives base64 image and detection query from frontend
   - Builds dynamic prompt based on user's query
   - Forwards to Ollama local API
   - Returns analysis result to frontend

4. **AI analysis (runs locally on your Mac):**
   - Ollama vision model analyzes the image
   - Answers: "Can you see [user's query] in the image?"
   - Returns "yes" or "no"

5. **User feedback:**
   - If detected: plays sound, shows success message, stops detection
   - If not detected: continues checking

## Use Cases

This application can detect virtually anything visible in a webcam feed:

- **Personal**: Detect smiles, hand gestures, posture
- **Pets**: Detect when your dog/cat appears
- **Cooking**: Detect boiling water, food readiness
- **Safety**: Detect smoke, unusual activity
- **Parking**: Detect available parking spots
- **Objects**: Detect specific items (phone, keys, packages)
- **And much more!** The only limit is your imagination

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

### `POST /api/detect`
Analyzes an image for custom detection based on user's query.

**Request:**
```json
{
  "image": "data:image/jpeg;base64,...",
  "query": "a dog"
}
```

**Response:**
```json
{
  "detected": true,
  "query": "a dog",
  "rawResponse": "yes",
  "model": "llama3.2-vision:11b",
  "timestamp": "2025-11-08T10:30:00.000Z"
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

The app uses text-to-speech by default, announcing what was detected. To use a custom sound:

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

