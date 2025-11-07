#!/bin/bash

# Smile Detector - Quick Install Script for Ollama Version

echo "🤖 Smile Detector - Ollama Setup"
echo "================================"
echo ""

# Check if Homebrew is installed
if ! command -v brew &> /dev/null; then
    echo "❌ Homebrew is not installed. Please install it first:"
    echo "   /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
    exit 1
fi

echo "✅ Homebrew found"

# Check if Ollama is installed
if ! command -v ollama &> /dev/null; then
    echo "📦 Installing Ollama..."
    brew install ollama
    echo "✅ Ollama installed"
else
    echo "✅ Ollama already installed"
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install it first:"
    echo "   brew install node"
    exit 1
fi

echo "✅ Node.js found (version: $(node -v))"

# Install npm dependencies
echo ""
echo "📦 Installing Node.js dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install npm packages"
    exit 1
fi

echo "✅ Dependencies installed"

# Check available RAM to suggest appropriate model
echo ""
echo "🧠 Detecting your Mac specs..."
total_ram=$(sysctl -n hw.memsize | awk '{print int($1/1024/1024/1024)}')
echo "   Total RAM: ${total_ram}GB"

# Suggest model based on RAM
if [ $total_ram -ge 32 ]; then
    suggested_model="llama3.2-vision:11b"
    alternative_model="llama3.2-vision:90b (for best quality)"
elif [ $total_ram -ge 16 ]; then
    suggested_model="llama3.2-vision:11b"
    alternative_model="llava:7b (for faster performance)"
elif [ $total_ram -ge 8 ]; then
    suggested_model="llava:7b"
    alternative_model="moondream (for maximum speed)"
else
    suggested_model="moondream"
    alternative_model="llava:7b (if you have 8GB+)"
fi

echo ""
echo "📊 Recommended model for your Mac: $suggested_model"
echo "   Alternative: $alternative_model"
echo ""

# Ask user which model to install
read -p "Which model would you like to install? (press Enter for recommended): " user_model

if [ -z "$user_model" ]; then
    model=$suggested_model
else
    model=$user_model
fi

echo ""
echo "📥 Pulling Ollama model: $model"
echo "   (This may take several minutes depending on your internet connection)"

ollama pull $model

if [ $? -ne 0 ]; then
    echo "❌ Failed to pull model. You can do it manually later:"
    echo "   ollama pull $model"
else
    echo "✅ Model downloaded successfully"
fi

# Create .env file
echo ""
echo "⚙️  Creating .env configuration file..."
cat > .env << EOF
# Server Configuration
PORT=3000

# Ollama Configuration
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=$model
EOF

echo "✅ Configuration file created (.env)"

# Verify Ollama is running
echo ""
echo "🔍 Checking if Ollama is running..."
if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "✅ Ollama is running"
else
    echo "⚠️  Ollama is not responding. It should start automatically on macOS."
    echo "   If you have issues, try: brew services restart ollama"
fi

# Final instructions
echo ""
echo "🎉 Installation Complete!"
echo ""
echo "To start the application:"
echo "  1. Run: npm start"
echo "  2. Open: http://localhost:3000"
echo "  3. Click 'Start Detection' and smile! 😊"
echo ""
echo "For troubleshooting, see: OLLAMA_SETUP.md"
echo ""

