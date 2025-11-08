// Configuration
const CONFIG = {
    API_URL: 'http://localhost:3000/api',
    CAPTURE_INTERVAL: 3000, // Check every 3 seconds (give time for analysis)
    VIDEO_WIDTH: 640,
    VIDEO_HEIGHT: 480,
    ANALYSIS_WIDTH: 512,  // Good balance of speed and quality
    ANALYSIS_HEIGHT: 384,
    HEALTH_CHECK_INTERVAL: 10000, // Check backend health every 10 seconds
    DEBUG: false // Set to true to see detailed connection/API logs
};

// State management
let state = {
    stream: null,
    isDetecting: false,
    intervalId: null,
    healthCheckIntervalId: null,
    selectedDeviceId: null,
    availableCameras: [],
    detectionQuery: '',
    detectionTasks: [], // Array of {id, query, status: 'pending'|'detected', detectedAt}
    backendConnected: false,
    currentDetectionController: null, // For aborting in-flight detection requests
    isAnalyzing: false, // Flag to prevent concurrent requests
    pendingTimeouts: [], // Track all timeouts to clear them on stop
    analysisStartTime: null, // Track when analysis starts
    stats: {
        checkCount: 0,
        detectionCount: 0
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
    detectionCount: document.getElementById('detectionCount'),
    lastCheck: document.getElementById('lastCheck'),
    cameraSelect: document.getElementById('cameraSelect'),
    detectionQuery: document.getElementById('detectionQuery'),
    capturedImageSection: document.getElementById('capturedImageSection'),
    capturedImage: document.getElementById('capturedImage'),
    capturedLabel: document.getElementById('capturedLabel'),
    connectionStatus: document.getElementById('connectionStatus'),
    taskList: document.getElementById('taskList'),
    tasks: document.getElementById('tasks')
};

// Initialize application
async function init() {
    console.log('Initializing AI Vision Detector...');
    
    // Initialize detection query from input field
    state.detectionQuery = elements.detectionQuery.value.trim();
    
    // Check if API is available
    await checkBackendHealth();

    // Start periodic health checks
    state.healthCheckIntervalId = setInterval(checkBackendHealth, CONFIG.HEALTH_CHECK_INTERVAL);

    // Enumerate available cameras
    await listCameras();

    // Setup event listeners
    elements.startBtn.addEventListener('click', startDetection);
    elements.stopBtn.addEventListener('click', stopDetection);
    elements.cameraSelect.addEventListener('change', handleCameraChange);
    elements.detectionQuery.addEventListener('input', handleQueryChange);
    
    // Add event listeners for example buttons
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.detectionQuery.value = btn.dataset.query;
            state.detectionQuery = btn.dataset.query;
        });
    });

    // Setup canvas
    elements.canvas.width = CONFIG.VIDEO_WIDTH;
    elements.canvas.height = CONFIG.VIDEO_HEIGHT;
}

// Check backend health and update connection status
async function checkBackendHealth() {
    try {
        // Create abort controller for timeout (compatible with all browsers)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // Increased to 10 seconds
        
        const response = await fetch(`${CONFIG.API_URL}/health`, {
            method: 'GET',
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        if (CONFIG.DEBUG) console.log('API Status:', data);
        
        // Update connection status
        state.backendConnected = true;
        updateConnectionStatus('connected');
        
        // Display Ollama status
        if (data.ollama) {
            if (data.ollama.connected && data.ollama.modelAvailable) {
                if (CONFIG.DEBUG) console.log(`✅ Ollama connected with model: ${data.ollama.model}`);
                updateConnectionStatus('connected', `Connected - Model: ${data.ollama.model}`);
            } else if (data.ollama.connected && !data.ollama.modelAvailable) {
                updateStatus('⚠️', `Model '${data.ollama.model}' not found. Run: ollama pull ${data.ollama.model}`, 'error');
                updateConnectionStatus('warning', 'Server OK, but Ollama model missing');
            } else {
                updateStatus('⚠️', 'Ollama not running. Make sure Ollama is installed and running.', 'error');
                updateConnectionStatus('warning', 'Server OK, but Ollama not running');
            }
        }
    } catch (error) {
        if (CONFIG.DEBUG) console.error('Cannot connect to API server:', error);
        
        // Don't show error for aborted requests (happens on timeout)
        if (error.name === 'AbortError') {
            if (CONFIG.DEBUG) console.log('Health check timed out');
        }
        
        state.backendConnected = false;
        updateConnectionStatus('disconnected', 'Backend server not responding');
        
        // Only update main status if not currently detecting and not showing a successful detection
        const statusText = elements.status.textContent || '';
        if (!state.isDetecting && !statusText.includes('Detected:') && !statusText.includes('Detection stopped')) {
            updateStatus('❌', 'Cannot connect to server. Make sure the server is running on port 3000.', 'error');
        }
    }
}

// Update connection status indicator
function updateConnectionStatus(status, message = '') {
    const statusDot = elements.connectionStatus.querySelector('.status-dot');
    const statusText = elements.connectionStatus.querySelector('.status-text');
    
    // Remove all status classes
    elements.connectionStatus.classList.remove('connected', 'disconnected', 'warning');
    
    // Add appropriate class
    elements.connectionStatus.classList.add(status);
    
    // Update text
    let displayText = '';
    switch(status) {
        case 'connected':
            displayText = message || 'Backend Connected';
            break;
        case 'disconnected':
            displayText = message || 'Backend Disconnected';
            break;
        case 'warning':
            displayText = message || 'Backend Warning';
            break;
    }
    
    statusText.textContent = displayText;
}

// Handle detection query change
function handleQueryChange(event) {
    state.detectionQuery = event.target.value.trim();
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
        updateStatus('❌', 'No cameras detected. Please connect a webcam and refresh the page.', 'error');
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

// Parse detection query into tasks
function parseDetectionTasks(query) {
    const rawQuery = query.trim();
    let taskStrings = [];
    
    // Strategy 1: If there are commas, split by commas (explicit multi-task)
    if (rawQuery.includes(',')) {
        taskStrings = rawQuery.split(',')
            .map(t => t.trim())
            .filter(t => t.length > 0);
    }
    // Strategy 2: If there's " and " (with spaces), try to intelligently split
    else if (rawQuery.includes(' and ')) {
        // Extract tasks from natural language like "i am smiling and holding a remote control"
        // Pattern: "action1 and action2" or "object1 and object2"
        
        // Try to identify task boundaries around "and"
        const parts = rawQuery.split(' and ');
        
        // Smart parsing: look for patterns
        if (parts.length === 2) {
            const [part1, part2] = parts;
            
            // Pattern: "I am X and Y" → ["X", "Y"]
            const iaMatch1 = part1.match(/(?:i am|i'm)\s+(.+)/i);
            const iaMatch2 = part2.match(/(?:i am|i'm)\s+(.+)/i);
            
            if (iaMatch1 && iaMatch2) {
                taskStrings = [iaMatch1[1].trim(), iaMatch2[1].trim()];
            }
            // Pattern: "I am X and [doing/holding] Y" → ["X", "Y"] 
            else if (iaMatch1) {
                const verb2Match = part2.match(/^(?:holding|doing|showing|wearing|using|with|have|has)\s+(.+)/i);
                if (verb2Match) {
                    taskStrings = [iaMatch1[1].trim(), verb2Match[1].trim()];
                } else {
                    // Just use the full second part
                    taskStrings = [iaMatch1[1].trim(), part2.trim()];
                }
            }
            // Pattern: "a X and a Y" or "X and Y"
            else {
                taskStrings = [part1.trim(), part2.trim()];
            }
        } else {
            // Multiple "and"s - just split on "and"
            taskStrings = parts.map(p => p.trim()).filter(p => p.length > 0);
        }
    }
    // Strategy 3: Single task
    else {
        taskStrings = [rawQuery];
    }
    
    // Clean up and normalize task strings
    taskStrings = taskStrings.map(task => {
        // Remove "I am" prefix if present
        task = task.replace(/^(?:i am|i'm)\s+/i, '');
        // Remove "holding/showing/with" prefix for objects
        task = task.replace(/^(?:holding|showing|with|have|has)\s+/i, '');
        // Ensure proper article for objects
        if (!task.match(/^(?:a|an|the|my|your|his|her)\s+/i) && 
            !task.match(/^(?:smiling|laughing|sitting|standing|running|walking)/i)) {
            // It's probably an object without an article
            task = 'a ' + task;
        }
        return task;
    });
    
    console.log(`Parsed "${rawQuery}" into ${taskStrings.length} task(s):`, taskStrings);
    
    const tasks = taskStrings
        .filter(t => t.length > 0)
        .map((task, index) => ({
            id: `task-${Date.now()}-${index}`,
            query: task,
            status: 'pending',
            detectedAt: null
        }));
    
    return tasks;
}

// Update task list UI
function updateTaskListUI() {
    if (state.detectionTasks.length === 0) {
        elements.taskList.style.display = 'none';
        return;
    }
    
    elements.taskList.style.display = 'block';
    elements.tasks.innerHTML = state.detectionTasks.map(task => {
        const icon = task.status === 'detected' ? '✅' : '⏳';
        const className = task.status === 'detected' ? 'task-completed' : 'task-pending';
        const timeInfo = task.detectedAt ? ` (${task.detectedAt})` : '';
        return `<div class="task-item ${className}">
            <span class="task-icon">${icon}</span>
            <span class="task-text">${task.query}</span>
            <span class="task-time">${timeInfo}</span>
        </div>`;
    }).join('');
}

// Start webcam and detection
async function startDetection() {
    try {
        // Check backend connection first
        if (!state.backendConnected) {
            updateStatus('❌', 'Cannot start: Backend server is not running. Please start the server first.', 'error');
            return;
        }
        
        // Validate detection query
        if (!state.detectionQuery) {
            updateStatus('⚠️', 'Please enter what you want to detect first!', 'error');
            elements.detectionQuery.focus();
            return;
        }
        
        // Parse tasks
        state.detectionTasks = parseDetectionTasks(state.detectionQuery);
        if (state.detectionTasks.length === 0) {
            updateStatus('⚠️', 'Please enter at least one item to detect!', 'error');
            return;
        }
        
        // Show task list
        updateTaskListUI();
        
        // Clear and hide captured image from previous detection
        elements.capturedImageSection.style.display = 'none';
        elements.capturedImage.src = '';
        elements.capturedLabel.textContent = '';
        
        const taskCount = state.detectionTasks.length;
        const taskText = taskCount === 1 ? '1 task' : `${taskCount} tasks`;
        updateStatus('📷', `Starting webcam for ${taskText}...`, 'analyzing');
        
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

        // Attach stream to video element with low latency settings
        elements.video.srcObject = state.stream;
        
        // Configure video for minimal latency
        elements.video.playsInline = true;
        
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
        
        const pendingCount = state.detectionTasks.filter(t => t.status === 'pending').length;
        updateStatus('👀', `Webcam active. Monitoring ${pendingCount} task(s)...`, 'analyzing');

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
        
        updateStatus('❌', errorMessage, 'error');
        stopDetection();
    }
}

// Stop detection and cleanup
function stopDetection() {
    if (CONFIG.DEBUG) console.log('🛑 Stopping detection and cleaning up...');
    
    // FIRST: Mark as not detecting to prevent new captures
    state.isDetecting = false;
    state.isAnalyzing = false;
    
    // SECOND: Abort any in-flight detection request
    if (state.currentDetectionController) {
        if (CONFIG.DEBUG) console.log('Aborting in-flight detection request');
        state.currentDetectionController.abort();
        state.currentDetectionController = null;
    }
    
    // THIRD: Clear ALL pending timeouts
    if (CONFIG.DEBUG) console.log(`Clearing ${state.pendingTimeouts.length} pending timeouts`);
    state.pendingTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    state.pendingTimeouts = [];
    
    // FOURTH: Clear the interval
    if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }

    // FIFTH: Stop the webcam stream
    if (state.stream) {
        state.stream.getTracks().forEach(track => track.stop());
        state.stream = null;
    }

    elements.video.srcObject = null;
    
    // Reset video and canvas display
    elements.video.style.display = 'block';
    elements.canvas.style.display = 'none';
    
    // Don't hide the captured image section here - let it stay visible
    // so user can review it. It will be cleared when they start a new detection.
    
    elements.startBtn.disabled = false;
    elements.stopBtn.disabled = true;
    elements.cameraSelect.disabled = false;
    elements.overlay.classList.remove('active');

    console.log('🛑 Detection stopped');
    updateStatus('👋', 'Detection stopped. Click "Start Detection" to try again.', '');
}

// Capture frame and send to API for analysis
async function captureAndAnalyze() {
    // Double-check we should still be detecting
    if (!state.isDetecting) {
        if (CONFIG.DEBUG) console.log('Detection already stopped, skipping capture');
        return;
    }
    
    // CRITICAL: Skip if still analyzing previous request
    if (state.isAnalyzing) {
        if (CONFIG.DEBUG) console.log('⏭️ Still analyzing previous frame, skipping this one');
        return;
    }
    
    // Mark as analyzing to prevent concurrent requests
    state.isAnalyzing = true;

    try {
        // Show scanning indicator
        elements.overlay.classList.add('active');

        // Wait a tiny bit to ensure we get the absolute latest frame from video
        const waitTimeout = setTimeout(() => {}, 50);
        state.pendingTimeouts.push(waitTimeout);
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Double-check again after the delay
        if (!state.isDetecting) {
            elements.overlay.classList.remove('active');
            return;
        }

        // Capture current video frame at REDUCED size for faster AI processing
        const ctx = elements.canvas.getContext('2d');
        
        // Clear canvas first to avoid ghosting
        ctx.clearRect(0, 0, CONFIG.VIDEO_WIDTH, CONFIG.VIDEO_HEIGHT);
        
        // Draw the current video frame at SMALLER size for AI (faster processing)
        ctx.drawImage(elements.video, 0, 0, CONFIG.ANALYSIS_WIDTH, CONFIG.ANALYSIS_HEIGHT);

        // Visual feedback: flash the video briefly to show capture moment
        elements.video.style.opacity = '0.5';
        const flashTimeout = setTimeout(() => {
            if (elements.video) {
                elements.video.style.opacity = '1';
            }
        }, 100);
        state.pendingTimeouts.push(flashTimeout);

        // Convert to base64 with good quality for accuracy
        const imageData = elements.canvas.toDataURL('image/jpeg', 0.8);
        
        // Update stats
        state.stats.checkCount++;
        updateStatsDisplay();

        // Get pending tasks
        const pendingTasks = state.detectionTasks.filter(t => t.status === 'pending');
        if (pendingTasks.length === 0) {
            // All tasks completed!
            console.log('✨ All tasks completed!');
            handleAllTasksCompleted();
            return;
        }
        
        // Track analysis start time
        state.analysisStartTime = Date.now();
        const taskQueries = pendingTasks.map(t => t.query).join(', ');
        console.log(`📸 Frame #${state.stats.checkCount}: Looking for ${pendingTasks.length} item(s)...`);

        // Check again before sending (in case detection was stopped while capturing)
        if (!state.isDetecting) {
            elements.overlay.classList.remove('active');
            state.isAnalyzing = false;
            return;
        }

        // Create abort controller for this detection request
        state.currentDetectionController = new AbortController();
        const detectionTimeoutId = setTimeout(() => {
            console.log('⏱️ Analysis timed out (30s)');
            if (state.currentDetectionController) {
                state.currentDetectionController.abort();
                state.currentDetectionController = null;
            }
            state.isAnalyzing = false; // Reset analyzing flag on timeout
        }, 30000); // 30 second timeout for detection
        
        state.pendingTimeouts.push(detectionTimeoutId);

        // Send to API with all pending tasks
        const response = await fetch(`${CONFIG.API_URL}/detect-multi`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                image: imageData,
                tasks: pendingTasks.map(t => ({ id: t.id, query: t.query }))
            }),
            signal: state.currentDetectionController.signal
        });
        
        clearTimeout(detectionTimeoutId);
        // Remove from pending timeouts
        const index = state.pendingTimeouts.indexOf(detectionTimeoutId);
        if (index > -1) state.pendingTimeouts.splice(index, 1);
        
        state.currentDetectionController = null;

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const result = await response.json();
        
        // Calculate duration
        const duration = ((Date.now() - state.analysisStartTime) / 1000).toFixed(1);
        const completionTime = new Date().toLocaleTimeString();
        
        // Handle results for each task
        let detectedCount = 0;
        result.results.forEach(taskResult => {
            if (taskResult.detected) {
                // Mark task as detected
                const task = state.detectionTasks.find(t => t.id === taskResult.id);
                if (task && task.status === 'pending') {
                    task.status = 'detected';
                    task.detectedAt = new Date().toLocaleTimeString();
                    detectedCount++;
                    console.log(`✅ DETECTED: "${task.query}" at ${task.detectedAt} (${duration}s)`);
                }
            }
        });
        
        // Update UI
        updateTaskListUI();
        
        if (detectedCount > 0) {
            // Play sound for detection
            playSuccessSound();
        }
        
        // Check if all tasks are complete
        const pendingCount = state.detectionTasks.filter(t => t.status === 'pending').length;
        
        if (pendingCount === 0) {
            // All tasks completed!
            handleAllTasksCompleted(imageData);
        } else {
            console.log(`⏳ ${pendingCount} task(s) remaining (${duration}s)`);
            updateStatus('🔍', `Monitoring: ${pendingCount} task(s) remaining...`, 'analyzing');
        }

        // Check one more time before handling result
        if (!state.isDetecting) {
            elements.overlay.classList.remove('active');
            state.isAnalyzing = false;
            return;
        }

        // Hide scanning indicator
        elements.overlay.classList.remove('active');

    } catch (error) {
        console.error('Error analyzing frame:', error);
        elements.overlay.classList.remove('active');
        
        // Clear the controller
        state.currentDetectionController = null;
        
        // If it was aborted, it's because we stopped detection - ignore it
        if (error.name === 'AbortError') {
            if (CONFIG.DEBUG) console.log('Detection request was aborted (expected after stop)');
            state.isAnalyzing = false;
            return;
        }
        
        // Check if it's a connection error
        if (error.message.includes('fetch') || error.name === 'TypeError' || error.message.includes('Failed to fetch')) {
            state.backendConnected = false;
            updateConnectionStatus('disconnected', 'Backend lost connection');
            updateStatus('❌', 'Lost connection to server. Detection stopped.', 'error');
            stopDetection();
        } else {
            updateStatus('⚠️', `Error: ${error.message}`, 'error');
        }
    } finally {
        // Always reset analyzing flag when done
        state.isAnalyzing = false;
    }
}

// Handle all tasks completed
function handleAllTasksCompleted(imageData) {
    console.log('🎉 All tasks completed!');
    
    // IMMEDIATELY mark as not detecting to prevent any more captures
    state.isDetecting = false;
    
    // IMMEDIATELY stop the interval to prevent more captures
    if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }
    
    const completedCount = state.detectionTasks.length;
    state.stats.detectionCount += completedCount;
    updateStatsDisplay();
    
    // Pause the video to freeze on the detected frame
    elements.video.pause();
    
    // Draw the detected frame onto the canvas and make it visible
    const ctx = elements.canvas.getContext('2d');
    ctx.drawImage(elements.video, 0, 0, CONFIG.VIDEO_WIDTH, CONFIG.VIDEO_HEIGHT);
    
    // Hide the video, show the canvas with the frozen frame
    elements.video.style.display = 'none';
    elements.canvas.style.display = 'block';
    elements.canvas.style.width = '100%';
    elements.canvas.style.height = 'auto';
    elements.canvas.style.borderRadius = '15px';
    
    // Hide the overlay
    elements.overlay.classList.remove('active');
    
    // Display in the captured image section
    if (imageData) {
        elements.capturedImage.src = imageData;
        const taskList = state.detectionTasks.map(t => t.query).join(', ');
        elements.capturedLabel.textContent = `✅ All detected: ${taskList}`;
        elements.capturedImageSection.style.display = 'block';
    }

    // Update status
    const taskText = completedCount === 1 ? '1 task' : `${completedCount} tasks`;
    updateStatus('🎉', `Success! All ${taskText} detected!`, 'success');

    // Play success sound or speak
    playSuccessSound();

    // Stop detection and cleanup immediately
    stopDetection();
}

// Play success sound (with fallback if audio file doesn't exist)
function playSuccessSound() {
    // Try to play the audio file
    elements.successSound.play().catch(() => {
        // If audio file doesn't exist, use Speech Synthesis API
        const completedTasks = state.detectionTasks.filter(t => t.status === 'detected');
        let message;
        if (completedTasks.length === 1) {
            message = `Detected: ${completedTasks[0].query}`;
        } else {
            message = `Detected ${completedTasks.length} items`;
        }
        speakText(message);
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
    elements.detectionCount.textContent = state.stats.detectionCount;
    elements.lastCheck.textContent = new Date().toLocaleTimeString();
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

