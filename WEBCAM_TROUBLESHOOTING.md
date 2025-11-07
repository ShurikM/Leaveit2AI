# USB Webcam Troubleshooting Guide

## Issue: "Requested device not found"

This error occurs when the browser cannot access your USB webcam. Here's how to fix it:

## ✅ Solution: Updated Code Features

The code has been updated with:
1. **Camera selection dropdown** - Lists all available cameras
2. **Better error messages** - Tells you exactly what's wrong
3. **Specific device selection** - Uses exact device ID instead of generic constraints

## 🔧 How to Use the Updated App

### Step 1: Refresh the Page
```
Press Cmd+Shift+R (hard refresh)
```

### Step 2: Allow Camera Permissions
When prompted, click "Allow" to give the browser access to your cameras.

### Step 3: Select Your USB Camera
You'll now see a dropdown menu labeled **"📷 Select Camera"** with all available cameras listed.

Look for your USB camera name (e.g., "USB Camera", "HD Pro Webcam", etc.) and select it from the dropdown.

### Step 4: Click "Start Detection"
The app will now use the specific camera you selected.

## 🐛 Common Issues & Fixes

### Issue 1: USB Camera Not in the List

**Possible Causes:**
- Camera is not connected properly
- Camera is being used by another app (Teams, Zoom, etc.)
- Browser doesn't have permission

**Solutions:**

1. **Close other apps using the camera:**
   ```bash
   # Close Teams, Zoom, Skype, FaceTime, etc.
   # Or quit them completely
   ```

2. **Reconnect the USB camera:**
   - Unplug the USB cable
   - Wait 3 seconds
   - Plug it back in
   - Refresh the browser page

3. **Check System Preferences (macOS):**
   - Go to: **System Preferences** → **Security & Privacy** → **Camera**
   - Make sure your browser (Chrome/Firefox/Safari) is checked

4. **Verify camera works in other apps:**
   ```bash
   # Open Photo Booth to test the camera
   open -a "Photo Booth"
   ```

### Issue 2: "Camera permission denied"

**Solution:**
1. Click the 🔒 lock icon in the browser address bar
2. Find "Camera" and change to "Allow"
3. Refresh the page

### Issue 3: "Camera is in use by another application"

**Solution:**
Close all other applications that might be using the camera:
- Microsoft Teams
- Zoom
- Skype
- FaceTime
- OBS Studio
- Any other video apps

Then refresh the browser page.

### Issue 4: Only Built-in Camera Shows Up

**If you have a MacBook with built-in camera:**

1. **Make sure USB camera is plugged in BEFORE opening the page**
2. **Refresh the page after plugging in USB camera:**
   ```
   Press Cmd+R to refresh
   ```

3. **Check which cameras are detected:**
   - Open the browser console (Cmd+Option+J)
   - Look for: "Available cameras:" in the log
   - All connected cameras will be listed

4. **Try a different USB port**

### Issue 5: Camera Works in Teams but Not in Browser

**This is normal!** Different apps have different ways of accessing cameras.

**Solutions:**

1. **Quit Teams completely** (not just close the window):
   ```
   Right-click Teams in Dock → Quit
   ```

2. **Try a different browser:**
   - Chrome: Usually best compatibility
   - Firefox: Good alternative
   - Safari: Built-in, may have different permissions

3. **Check browser permissions specifically:**
   Each browser has separate camera permissions in macOS System Preferences.

## 🔍 Debugging Steps

### Check What Cameras Are Detected

1. Open browser console: `Cmd+Option+J`
2. Look for this line in the console:
   ```
   Available cameras: [...]
   ```
3. You should see a list of all connected cameras

### Check Camera Names

In the console, you'll see something like:
```javascript
Available cameras: [
  {deviceId: "xxx", kind: "videoinput", label: "FaceTime HD Camera"},
  {deviceId: "yyy", kind: "videoinput", label: "USB Camera"}
]
```

Your USB camera should be in this list.

## 📋 Checklist Before Starting

- [ ] USB camera is plugged in
- [ ] All other camera apps are closed (Teams, Zoom, etc.)
- [ ] Browser has camera permissions
- [ ] Page is refreshed after connecting camera
- [ ] Correct camera is selected in dropdown

## 🚨 Still Not Working?

### Try This:

1. **Restart the browser completely**
2. **Restart your Mac** (sometimes needed for USB devices)
3. **Try opening this in Terminal:**
   ```bash
   # List video devices
   system_profiler SPCameraDataType
   ```
   This shows if macOS can see your camera.

4. **Test with a simple camera page:**
   - Go to: https://webcamtests.com/
   - See if your USB camera shows up there

## 📞 Browser-Specific Issues

### Chrome
- Go to: `chrome://settings/content/camera`
- Make sure site has access
- Clear cache: `Cmd+Shift+Delete`

### Firefox
- Go to: `about:preferences#privacy`
- Scroll to "Permissions" → "Camera"
- Remove any blocks for `localhost`

### Safari
- Go to: Safari → Preferences → Websites → Camera
- Set `localhost` to "Allow"

## 💡 Pro Tips

1. **Always close Teams/Zoom before using the app**
   - These apps often lock the camera exclusively

2. **Plug in USB camera BEFORE opening the page**
   - This ensures the browser can enumerate it

3. **Use Chrome for best compatibility**
   - Chrome generally has the best WebRTC support

4. **Check the dropdown carefully**
   - USB cameras often have generic names like "USB Camera" or "HD Webcam"

## ✨ Success!

Once you see your USB camera in the dropdown and select it:
1. Click "Start Detection"
2. You should see your video feed
3. Smile at the camera!
4. Wait for the AI to detect your smile (3-second intervals)

## 📝 Audio File Warnings (Not Critical)

You might see these errors in console:
```
success.mp3:1 Failed to load resource: 404
success.ogg:1 Failed to load resource: 404
```

**These are harmless!** The app uses text-to-speech as a fallback. If you want to add custom sounds, just add `success.mp3` to the `public/` folder.

## 🆘 Last Resort

If nothing works:

1. Create an issue with these details:
   - macOS version
   - Browser and version
   - USB camera model
   - Console errors
   - Output of: `system_profiler SPCameraDataType`

2. Try the OpenAI version instead (requires API key but may have different camera handling)

