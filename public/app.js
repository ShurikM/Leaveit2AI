// Configuration
const CONFIG = {
    API_URL: 'http://localhost:3000/api',
    CAPTURE_INTERVAL: 3000, // Check every 3 seconds
    VIDEO_WIDTH: 640,
    VIDEO_HEIGHT: 480
};

// State management
let state = {
    stream: null,
    isDetecting: false,
    intervalId: null,
    selectedDeviceId: null,
    availableCameras: [],
    stats: {
        checkCount: 0,
        smileCount: 0
    }
};

// DOM elements
const elements = {
    video: document.getElementById('webcam'),
    canvas: document.getElementById('canvas'),
    startBtn: document.getElementById('startBtn'),
    stopBtn: document.getElementById('stopBtn'),
    status: document.getElementById('status'),
    overlay: document.getElementById('overlay'),
    successSound: document.getElementById('successSound'),
    checkCount: document.getElementById('checkCount'),
    smileCount: document.getElementById('smileCount'),
    lastCheck: document.getElementById('lastCheck'),
    cameraSelect: document.getElementById('cameraSelect')
};

// Initialize application
async function init() {
    console.log('Initializing Smile Detector...');
    
    // Check if API is available
    try {
        const response = await fetch(`${CONFIG.API_URL}/health`);
        const data = await response.json();
        console.log('API Status:', data);
        
        // Display Ollama status
        if (data.ollama) {
            if (data.ollama.connected && data.ollama.modelAvailable) {
                console.log(`✅ Ollama connected with model: ${data.ollama.model}`);
            } else if (data.ollama.connected && !data.ollama.modelAvailable) {
                updateStatus('⚠️', `Model '${data.ollama.model}' not found. Run: ollama pull ${data.ollama.model}`, 'no-smile');
            } else {
                updateStatus('⚠️', 'Ollama not running. Make sure Ollama is installed and running.', 'no-smile');
            }
        }
    } catch (error) {
        console.error('Cannot connect to API server:', error);
        updateStatus('❌', 'Cannot connect to server. Make sure the server is running.', 'no-smile');
    }

    // Enumerate available cameras
    await listCameras();

    // Setup event listeners
    elements.startBtn.addEventListener('click', startDetection);
    elements.stopBtn.addEventListener('click', stopDetection);
    elements.cameraSelect.addEventListener('change', handleCameraChange);

    // Setup canvas
    elements.canvas.width = CONFIG.VIDEO_WIDTH;
    elements.canvas.height = CONFIG.VIDEO_HEIGHT;
}

// List available cameras
async function listCameras() {
    try {
        // First, try to enumerate devices without requesting permission
        let devices = await navigator.mediaDevices.enumerateDevices();
        let videoDevices = devices.filter(device => device.kind === 'videoinput');
        
        // If we get devices but no labels, we need permission
        const needsPermission = videoDevices.length > 0 && !videoDevices[0].label;
        
        if (needsPermission) {
            console.log('Camera permission needed, will request when user clicks Start');
            
            // Show devices without labels
            elements.cameraSelect.innerHTML = '';
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.text = `Camera ${index + 1}`;
                elements.cameraSelect.appendChild(option);
            });
            
            state.selectedDeviceId = videoDevices[0].deviceId;
            updateStatus('👋', `Found ${videoDevices.length} camera(s). Click "Start Detection" to grant permissions and begin.`, '');
            return;
        }
        
        // If we have labels already, show them
        if (videoDevices.length > 0) {
            console.log('Available cameras:', videoDevices);
            
            state.availableCameras = videoDevices;
            
            // Populate dropdown with labels
            elements.cameraSelect.innerHTML = '';
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.text = device.label || `Camera ${index + 1}`;
                elements.cameraSelect.appendChild(option);
            });
            
            // Select first camera by default
            state.selectedDeviceId = videoDevices[0].deviceId;
            
            console.log(`Found ${videoDevices.length} camera(s)`);
            updateStatus('👋', `Found ${videoDevices.length} camera(s). Select your USB camera and click "Start Detection"`, '');
            return;
        }
        
        // No cameras found at all
        elements.cameraSelect.innerHTML = '<option value="">No cameras detected</option>';
        updateStatus('❌', 'No cameras detected. Please connect a webcam and refresh the page.', 'no-smile');
        elements.startBtn.disabled = true;
        
    } catch (error) {
        console.error('Error enumerating cameras:', error);
        
        // Even if enumeration fails, still allow user to try
        elements.cameraSelect.innerHTML = '<option value="">Click Start to detect cameras</option>';
        updateStatus('⚠️', 'Click "Start Detection" to search for cameras.', '');
    }
}

// Handle camera selection change
function handleCameraChange(event) {
    state.selectedDeviceId = event.target.value;
    console.log('Selected camera:', state.selectedDeviceId);
    
    // If already detecting, restart with new camera
    if (state.isDetecting) {
        stopDetection();
        setTimeout(startDetection, 500);
    }
}

// Start webcam and detection
async function startDetection() {
    try {
        updateStatus('📷', 'Starting webcam...', 'analyzing');
        
        // First, try without specific device ID if none selected
        let constraints;
        
        if (state.selectedDeviceId) {
            // Try with specific device first
            constraints = {
                video: {
                    deviceId: { exact: state.selectedDeviceId },
                    width: { ideal: CONFIG.VIDEO_WIDTH },
                    height: { ideal: CONFIG.VIDEO_HEIGHT }
                },
                audio: false
            };
        } else {
            // Fall back to any available camera
            constraints = {
                video: {
                    width: { ideal: CONFIG.VIDEO_WIDTH },
                    height: { ideal: CONFIG.VIDEO_HEIGHT }
                },
                audio: false
            };
        }
        
        console.log('Requesting camera with constraints:', constraints);
        
        // Request webcam access
        try {
            state.stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (firstError) {
            // If specific device fails, try without device constraint
            if (state.selectedDeviceId) {
                console.log('Specific device failed, trying any camera...');
                constraints = {
                    video: {
                        width: { ideal: CONFIG.VIDEO_WIDTH },
                        height: { ideal: CONFIG.VIDEO_HEIGHT }
                    },
                    audio: false
                };
                state.stream = await navigator.mediaDevices.getUserMedia(constraints);
            } else {
                throw firstError;
            }
        }

        // After getting stream, update camera list with labels
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        
        if (videoDevices.length > 0 && videoDevices[0].label) {
            // Update dropdown with actual camera names
            state.availableCameras = videoDevices;
            elements.cameraSelect.innerHTML = '';
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.text = device.label;
                
                // Select the active camera
                const track = state.stream.getVideoTracks()[0];
                const settings = track.getSettings();
                if (settings.deviceId === device.deviceId) {
                    option.selected = true;
                    state.selectedDeviceId = device.deviceId;
                }
                
                elements.cameraSelect.appendChild(option);
            });
            console.log('Updated camera list:', videoDevices);
        }

        // Attach stream to video element
        elements.video.srcObject = state.stream;
        
        // Wait for video to be ready
        await new Promise((resolve) => {
            elements.video.onloadedmetadata = () => {
                elements.video.play();
                resolve();
            };
        });

        // Update UI
        elements.startBtn.disabled = true;
        elements.stopBtn.disabled = false;
        elements.cameraSelect.disabled = true;
        state.isDetecting = true;

        const track = state.stream.getVideoTracks()[0];
        const cameraName = track.label || 'Camera';
        
        updateStatus('👀', `Webcam active (${cameraName}). Analyzing your face...`, 'analyzing');

        // Start detection loop
        state.intervalId = setInterval(captureAndAnalyze, CONFIG.CAPTURE_INTERVAL);
        
        // Do first capture immediately
        setTimeout(captureAndAnalyze, 1000);

    } catch (error) {
        console.error('Error starting webcam:', error);
        
        let errorMessage = 'Could not access webcam. ';
        if (error.name === 'NotFoundError') {
            errorMessage += 'No camera found. Please connect a USB camera and refresh the page.';
        } else if (error.name === 'NotAllowedError') {
            errorMessage += 'Camera permission denied. Please click "Allow" when prompted.';
        } else if (error.name === 'NotReadableError') {
            errorMessage += 'Camera is in use by another application (Teams, Zoom, etc.). Close those apps and try again.';
        } else if (error.name === 'OverconstrainedError') {
            errorMessage += 'Camera does not meet requirements. Try a different camera.';
        } else {
            errorMessage += error.message;
        }
        
        updateStatus('❌', errorMessage, 'no-smile');
        stopDetection();
    }
}

// Stop detection and cleanup
function stopDetection() {
    if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }

    if (state.stream) {
        state.stream.getTracks().forEach(track => track.stop());
        state.stream = null;
    }

    elements.video.srcObject = null;
    elements.startBtn.disabled = false;
    elements.stopBtn.disabled = true;
    elements.cameraSelect.disabled = false;
    elements.overlay.classList.remove('active');
    state.isDetecting = false;

    updateStatus('👋', 'Detection stopped. Click "Start Detection" to try again.', '');
}

// Capture frame and send to API for analysis
async function captureAndAnalyze() {
    if (!state.isDetecting) return;

    try {
        // Show scanning indicator
        elements.overlay.classList.add('active');

        // Capture current video frame
        const ctx = elements.canvas.getContext('2d');
        ctx.drawImage(elements.video, 0, 0, CONFIG.VIDEO_WIDTH, CONFIG.VIDEO_HEIGHT);

        // Convert to base64
        const imageData = elements.canvas.toDataURL('image/jpeg', 0.8);

        // Update stats
        state.stats.checkCount++;
        updateStatsDisplay();

        console.log(`Analyzing frame #${state.stats.checkCount}...`);

        // Send to API
        const response = await fetch(`${CONFIG.API_URL}/analyze-smile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: imageData })
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const result = await response.json();
        console.log('Analysis result:', result);

        // Hide scanning indicator
        elements.overlay.classList.remove('active');

        // Handle result
        if (result.isSmiling) {
            handleSmileDetected();
        } else {
            updateStatus('😐', 'Not smiling yet... Keep trying!', 'no-smile');
        }

    } catch (error) {
        console.error('Error analyzing frame:', error);
        elements.overlay.classList.remove('active');
        updateStatus('⚠️', `Error: ${error.message}`, 'no-smile');
    }
}

// Handle successful smile detection
function handleSmileDetected() {
    console.log('Smile detected! 🎉');
    
    state.stats.smileCount++;
    updateStatsDisplay();

    // Update status
    updateStatus('🎉', 'You are smiling! Great job!', 'success');

    // Play success sound
    playSuccessSound();

    // Stop detection
    setTimeout(() => {
        stopDetection();
    }, 2000);
}

// Play success sound (with fallback if audio file doesn't exist)
function playSuccessSound() {
    // Try to play the audio file
    elements.successSound.play().catch(() => {
        // If audio file doesn't exist, use Speech Synthesis API
        speakText('You are smiling!');
    });
}

// Text-to-speech fallback
function speakText(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.2;
        utterance.volume = 1.0;
        window.speechSynthesis.speak(utterance);
    } else {
        console.log('Speech synthesis not supported');
    }
}

// Update status display
function updateStatus(icon, text, className) {
    elements.status.className = 'status-box ' + className;
    elements.status.innerHTML = `
        <div class="status-icon">${icon}</div>
        <div class="status-text">${text}</div>
    `;
}

// Update statistics display
function updateStatsDisplay() {
    elements.checkCount.textContent = state.stats.checkCount;
    elements.smileCount.textContent = state.stats.smileCount;
    elements.lastCheck.textContent = new Date().toLocaleTimeString();
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

