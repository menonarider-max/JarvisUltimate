#!/bin/bash
# JARVIS Development Environment Setup Script

echo "🚀 Setting up JARVIS Development Environment..."

# Create virtual environment
echo "📦 Creating Python virtual environment..."
python3 -m venv jarvis_env

# Activate virtual environment
echo "🔄 Activating virtual environment..."
source jarvis_env/bin/activate

# Upgrade pip
echo "⬆️ Upgrading pip..."
pip install --upgrade pip

# Install required packages
echo "📚 Installing required Python packages..."
pip install \
    anthropic \
    openai \
    psycopg2-binary \
    sqlalchemy \
    fastapi \
    uvicorn \
    streamlit \
    speechrecognition \
    pyttsx3 \
    pyaudio \
    pandas \
    numpy \
    python-dotenv \
    requests \
    pydantic

echo "✅ Python environment setup complete!"

# Create environment file template
echo "📝 Creating environment file template..."
cat > .env << EOL
# JARVIS Development Environment Variables
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENAI_API_KEY=your_openai_key_here
DATABASE_URL=postgresql://jarvis_user:jarvis_password@localhost/jarvis_dev
SQUARE_ACCESS_TOKEN=your_square_token
SQUARE_APPLICATION_ID=your_square_app_id
SQUARE_ENVIRONMENT=sandbox
EOL

echo "🎯 Next steps:"
echo "1. Get your API keys:"
echo "   - Anthropic: https://console.anthropic.com/"
echo "   - OpenAI: https://platform.openai.com/api-keys"
echo "2. Update the .env file with your actual API keys"
echo "3. Run: source jarvis_env/bin/activate"
echo "4. Run: python src/database/setup_database.py"

echo "🚀 JARVIS development environment ready!"