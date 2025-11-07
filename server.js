const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2-vision:11b';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase limit for base64 images
app.use(express.static('public')); // Serve static files from 'public' folder

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    // Check if Ollama is running
    const ollamaResponse = await axios.get(`${OLLAMA_URL}/api/tags`);
    const models = ollamaResponse.data.models || [];
    const modelExists = models.some(m => m.name === OLLAMA_MODEL);
    
    res.json({ 
      status: 'ok', 
      message: 'Server is running',
      ollama: {
        connected: true,
        model: OLLAMA_MODEL,
        modelAvailable: modelExists,
        availableModels: models.map(m => m.name)
      }
    });
  } catch (error) {
    res.json({ 
      status: 'warning', 
      message: 'Server is running but Ollama is not accessible',
      ollama: {
        connected: false,
        error: error.message
      }
    });
  }
});

// Main endpoint to analyze image for smile detection
app.post('/api/analyze-smile', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'No image provided' });
    }

    console.log('Analyzing image for smile using Ollama...');

    // Extract base64 data from data URL
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    // Call Ollama API with vision model
    const response = await axios.post(`${OLLAMA_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt: "Look at this image carefully. Is the person smiling? Answer with ONLY 'yes' or 'no'. Be generous in your interpretation - even a slight smile counts as yes. Just say yes or no, nothing else.",
      images: [base64Data],
      stream: false,
      options: {
        temperature: 0.1,  // Lower temperature for more consistent yes/no answers
        num_predict: 10    // Limit tokens to get quick response
      }
    });

    const answer = response.data.response.trim().toLowerCase();
    const isSmiling = answer.includes('yes');

    console.log(`Analysis result: ${answer} - Smiling: ${isSmiling}`);

    res.json({
      isSmiling,
      rawResponse: answer,
      model: OLLAMA_MODEL,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error analyzing image:', error);
    
    // Provide helpful error messages
    let errorMessage = error.message;
    if (error.code === 'ECONNREFUSED') {
      errorMessage = 'Cannot connect to Ollama. Make sure Ollama is running (run: ollama serve)';
    } else if (error.response?.status === 404) {
      errorMessage = `Model '${OLLAMA_MODEL}' not found. Run: ollama pull ${OLLAMA_MODEL}`;
    }
    
    res.status(500).json({
      error: 'Failed to analyze image',
      message: errorMessage
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Using Ollama at: ${OLLAMA_URL}`);
  console.log(`Model: ${OLLAMA_MODEL}`);
  console.log('\nMake sure Ollama is running:');
  console.log('  1. Install: brew install ollama');
  console.log(`  2. Pull model: ollama pull ${OLLAMA_MODEL}`);
  console.log('  3. Ollama runs automatically on macOS');
});

