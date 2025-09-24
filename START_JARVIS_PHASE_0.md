# 🚀 START JARVIS PHASE 0 - QUICK SETUP

## 🎯 **YOU'RE 90% READY!**

We've successfully installed all Python packages and created the basic JARVIS framework. Here's what you need to do to get JARVIS working:

---

## ⚡ **FINAL SETUP STEPS (5 minutes)**

### **1. START POSTGRESQL**
```bash
# Run this in your terminal (you have sudo access):
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### **2. GET BOTH API KEYS (3 minutes)**
1. **Anthropic Claude API Key** (REQUIRED):
   - Go to: https://console.anthropic.com/
   - Sign up/login (free tier available)
   - Create API key
   - Copy the key

2. **OpenAI GPT-4 API Key** (HIGHLY RECOMMENDED):
   - Go to: https://platform.openai.com/api-keys
   - Sign up/login (since you have ChatGPT Plus, you get API access)
   - Create API key
   - Copy the key

**Why both?** JARVIS intelligently routes tasks:
- Claude: Better for business reasoning, customer relations
- GPT-4: Better for code, SQL, technical tasks

### **3. UPDATE YOUR .env FILE**
```bash
# Edit the .env file with your API keys:
nano .env

# Add your keys:
ANTHROPIC_API_KEY=your_actual_key_here
OPENAI_API_KEY=your_openai_key_here  # optional
DATABASE_URL=postgresql://postgres@localhost/jarvis_dev
```

---

## 🎤 **START JARVIS (3 commands)**

### **Step 1: Activate JARVIS Environment**
```bash
cd /home/morales/JARVIS-PROJECT
source jarvis_env/bin/activate
```

### **Step 2: Set up Database**
```bash
python src/database/setup_database.py
```

### **Step 3: Test Enhanced JARVIS**
```bash
# Option 1: Enhanced multi-AI system (RECOMMENDED)
python src/ai/enhanced_jarvis.py

# Option 2: Simple single-AI test
python src/ai/test_voice_command.py
```

---

## 🎯 **WHAT YOU'LL SEE**

After running the test, JARVIS will process these commands:
- ✅ "Show me all customers"
- ✅ "What's my cucumber inventory?"
- ✅ "Show me customer info for El Patron"
- ✅ "List all products in inventory"

**Example Output:**
```
🎤 Processing: Show me customer info for El Patron
🤖 JARVIS: I'll look up El Patron's information for you.
🗃️ Executing: SELECT * FROM customers WHERE name ILIKE '%El Patron%'...
📊 Results:
   {'id': 1, 'name': 'El Patron Restaurant', 'phone': '555-0101', ...}
```

---

## 💡 **TROUBLESHOOTING**

### **PostgreSQL Won't Start?**
```bash
# Check status
sudo systemctl status postgresql

# Force start
sudo systemctl restart postgresql
```

### **Permission Issues?**
```bash
# Create postgres user (if needed)
sudo -u postgres createuser --superuser $USER
```

### **API Key Issues?**
- Double-check your .env file has no spaces around the `=`
- Make sure API key is valid and active
- Free tier limits: Anthropic has generous free usage

---

## 🎉 **SUCCESS INDICATORS**

✅ **Database connects** (no connection errors)
✅ **JARVIS responds** to voice commands
✅ **SQL queries execute** successfully
✅ **Conversations logged** in database

---

## 🚀 **NEXT PHASE PREVIEW**

Once this works, we'll add:
- **Real voice input** (microphone)
- **Voice synthesis** (JARVIS talks back)
- **Invoice creation** via voice
- **Square integration**
- **Advanced business intelligence**

---

## 📞 **READY TO GO?**

1. **Start PostgreSQL**: `sudo systemctl start postgresql`
2. **Add API key**: Edit `.env` file
3. **Run JARVIS**: `python src/ai/test_voice_command.py`

**You're about to see JARVIS work for the first time! 🎯**