"""
🤖 AI PROVIDERS MODULE
Multi-AI coordination and integration for JARVIS AI Hub
"""

import os
import json
import asyncio
from datetime import datetime
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
import anthropic
import openai
import google.generativeai as genai
import requests

@dataclass
class AIResponse:
    """Standardized AI response format"""
    ai_provider: str
    content: str
    task_type: str
    timestamp: datetime
    tokens_used: int
    execution_time: float
    follow_up_tasks: List[str] = None
    files_created: List[str] = None

    def __post_init__(self):
        if self.follow_up_tasks is None:
            self.follow_up_tasks = []
        if self.files_created is None:
            self.files_created = []

class MultiAICoordinator:
    """
    Central coordinator for all 4 AI providers
    Handles task delegation, context sharing, and response coordination
    """

    def __init__(self):
        self.initialize_ai_clients()
        self.ai_capabilities = self._load_ai_capabilities()
        self.conversation_history = []

    def initialize_ai_clients(self):
        """Initialize all available AI clients"""
        # Claude (Anthropic)
        try:
            claude_key = os.getenv("ANTHROPIC_API_KEY")
            if claude_key:
                self.claude = anthropic.Anthropic(api_key=claude_key)
                self.claude_available = True
            else:
                self.claude_available = False
                print("⚠️ Claude API key not found")
        except Exception as e:
            self.claude_available = False
            print(f"⚠️ Claude initialization failed: {e}")

        # OpenAI (GPT-4)
        try:
            openai_key = os.getenv("OPENAI_API_KEY")
            if openai_key:
                self.openai_client = openai.OpenAI(api_key=openai_key)
                self.openai_available = True
            else:
                self.openai_available = False
                print("⚠️ OpenAI API key not found")
        except Exception as e:
            self.openai_available = False
            print(f"⚠️ OpenAI initialization failed: {e}")

        # Gemini (Google AI)
        try:
            gemini_key = os.getenv("GOOGLE_API_KEY")
            if gemini_key and gemini_key != "your_google_key_here":
                import google.generativeai as genai
                genai.configure(api_key=gemini_key)
                self.gemini = genai.GenerativeModel('gemini-1.5-flash')
                self.gemini_available = True
                print("✅ Gemini initialized successfully")
            else:
                self.gemini_available = False
                print("⚠️ Gemini API key not configured (add real key to .env)")
        except Exception as e:
            self.gemini_available = False
            print(f"⚠️ Gemini initialization failed: {e}")

        # Grok (X AI)
        try:
            self.grok_key = os.getenv("GROK_API_KEY")
            if self.grok_key and self.grok_key != "your_grok_key_here":
                self.grok_available = True
                print("✅ Grok initialized successfully")
            else:
                self.grok_available = False
                print("⚠️ Grok API key not found")
        except Exception as e:
            self.grok_available = False
            print(f"⚠️ Grok initialization failed: {e}")

    def _load_ai_capabilities(self) -> Dict[str, Dict]:
        """Load AI capability mappings for optimal task delegation"""
        return {
            "claude": {
                "strengths": [
                    "system_architecture", "database_design", "complex_algorithms",
                    "long_form_code", "security_implementation", "business_logic",
                    "detailed_analysis", "code_review", "documentation"
                ],
                "optimal_for": [
                    "database", "architecture", "security", "analysis",
                    "complex", "system", "backend", "logic", "review"
                ],
                "token_limit": 200000,
                "response_quality": "high",
                "speed": "medium"
            },
            "gemini": {
                "strengths": [
                    "ui_design", "data_analysis", "multimodal_processing",
                    "visualization", "user_experience", "creative_design",
                    "image_processing", "chart_generation", "dashboards"
                ],
                "optimal_for": [
                    "ui", "design", "visual", "chart", "dashboard", "frontend",
                    "interface", "user", "experience", "mobile", "layout"
                ],
                "token_limit": 30720,
                "response_quality": "high",
                "speed": "fast"
            },
            "openai": {
                "strengths": [
                    "api_development", "rapid_prototyping", "code_generation",
                    "integration", "deployment", "testing", "debugging",
                    "refactoring", "optimization", "endpoints"
                ],
                "optimal_for": [
                    "api", "endpoint", "integration", "deploy", "test",
                    "debug", "optimize", "refactor", "prototype", "fast"
                ],
                "token_limit": 128000,
                "response_quality": "high",
                "speed": "fast"
            },
            "grok": {
                "strengths": [
                    "creative_solutions", "innovative_features", "mobile_development",
                    "voice_interfaces", "experimental_tech", "rapid_iteration",
                    "unconventional_approaches", "brainstorming", "prototyping"
                ],
                "optimal_for": [
                    "creative", "innovative", "mobile", "voice", "experiment",
                    "brainstorm", "unconventional", "android", "kotlin", "swift"
                ],
                "token_limit": 25000,
                "response_quality": "creative",
                "speed": "very_fast"
            }
        }

    def determine_optimal_ai(self, task_description: str, context: str = "") -> str:
        """
        Analyze task and determine the most suitable AI for execution
        """
        task_lower = task_description.lower()
        context_lower = context.lower()
        combined_text = f"{task_lower} {context_lower}"

        scores = {}

        for ai_name, capabilities in self.ai_capabilities.items():
            score = 0

            # Check if AI is available
            if not getattr(self, f"{ai_name}_available", False):
                scores[ai_name] = -1
                continue

            # Score based on optimal keywords
            for keyword in capabilities["optimal_for"]:
                if keyword in combined_text:
                    score += 2

            # Bonus scoring for specific patterns
            if ai_name == "claude" and any(word in combined_text for word in
                ["architecture", "design", "database", "security", "complex", "business logic"]):
                score += 3

            if ai_name == "gemini" and any(word in combined_text for word in
                ["ui", "interface", "design", "visual", "dashboard", "mobile ui"]):
                score += 3

            if ai_name == "openai" and any(word in combined_text for word in
                ["api", "endpoint", "integration", "deploy", "test", "fast"]):
                score += 3

            if ai_name == "grok" and any(word in combined_text for word in
                ["creative", "innovative", "mobile", "voice", "android"]):
                score += 3

            scores[ai_name] = score

        # Return highest scoring available AI
        best_ai = max(scores.items(), key=lambda x: x[1])

        if best_ai[1] == -1:
            # No AI available, return first available
            for ai_name in ["claude", "openai", "gemini", "grok"]:
                if getattr(self, f"{ai_name}_available", False):
                    return ai_name
            return "claude"  # Fallback

        return best_ai[0]

    def delegate_task(self, task: str, preferred_ai: str = "auto",
                     context: str = "", priority: str = "medium") -> AIResponse:
        """
        Delegate task to appropriate AI with full context
        """
        start_time = datetime.now()

        # Determine optimal AI
        if preferred_ai == "auto":
            selected_ai = self.determine_optimal_ai(task, context)
        else:
            selected_ai = preferred_ai.lower()

        # Prepare enriched prompt with context
        full_prompt = self._build_enriched_prompt(task, context, selected_ai)

        # Execute task with selected AI
        try:
            if selected_ai == "claude" and self.claude_available:
                response = self._execute_claude_task(full_prompt)
            elif selected_ai == "openai" and self.openai_available:
                response = self._execute_openai_task(full_prompt)
            elif selected_ai == "gemini" and self.gemini_available:
                response = self._execute_gemini_task(full_prompt)
            elif selected_ai == "grok" and self.grok_available:
                response = self._execute_grok_task(full_prompt)
                # If Grok times out, intelligent fallback
                if "consistently timing out" in response.content or "timeout" in response.content.lower():
                    if self.gemini_available:
                        fallback_prompt = f"[Voice/Mobile Task - Grok Pro busy] {full_prompt}"
                        response = self._execute_gemini_task(fallback_prompt)
                        # Update response with fallback info
                        response.ai_provider = "gemini"
                        response.content = f"🔄 **Gemini handling this task** (Grok Pro was busy)\n\n{response.content}"
                    elif self.claude_available:
                        fallback_prompt = f"[Voice/Mobile Task] {full_prompt}"
                        response = self._execute_claude_task(fallback_prompt)
                        response.ai_provider = "claude"
                        response.content = f"🔄 **Claude handling this task** (Grok Pro was busy)\n\n{response.content}"
            else:
                # Fallback to available AI
                response = self._execute_fallback_task(full_prompt)

        except Exception as e:
            response = AIResponse(
                ai_provider=selected_ai,
                content=f"❌ Error executing task: {str(e)}",
                task_type="error",
                timestamp=datetime.now(),
                tokens_used=0,
                execution_time=(datetime.now() - start_time).total_seconds()
            )

        # Log to conversation history
        self.conversation_history.append({
            "timestamp": response.timestamp,
            "ai": response.ai_provider,
            "task": task,
            "response": response.content[:200] + "..." if len(response.content) > 200 else response.content
        })

        return response

    def _build_enriched_prompt(self, task: str, context: str, ai_provider: str) -> str:
        """Build AI-specific prompt with full project context"""

        # AI-specific system context
        ai_contexts = {
            "claude": """You are Claude, the system architect for JARVIS AI-powered ERP.
Your role: Design robust, scalable systems with focus on business logic and security.
Expertise: Database architecture, complex algorithms, detailed implementation.""",

            "openai": """You are the rapid development specialist for JARVIS ERP.
Your role: Create fast, efficient APIs and integrations with clean code.
Expertise: REST APIs, authentication, deployment, testing, optimization.""",

            "gemini": """You are the UI/UX and data specialist for JARVIS ERP.
Your role: Design intuitive interfaces and analyze business data effectively.
Expertise: Mobile UI, dashboards, data visualization, user experience.""",

            "grok": """You are the innovation specialist for JARVIS ERP.
Your role: Create cutting-edge mobile features and voice interfaces.
Expertise: Android development, voice commands, creative solutions."""
        }

        # Build comprehensive prompt
        prompt = f"""{ai_contexts.get(ai_provider, ai_contexts["claude"])}

PROJECT CONTEXT:
{context}

CURRENT TEAM STATUS:
- Claude: System architecture and database design
- OpenAI: API development and integrations
- Gemini: UI design and data analysis
- Grok: Mobile app and voice features

TASK ASSIGNMENT:
{task}

REQUIREMENTS:
1. Provide detailed, production-ready solutions
2. Consider integration with other AI team members' work
3. Include specific implementation steps
4. Suggest follow-up tasks for other AIs if needed
5. Focus on your specialized strengths

RESPONSE FORMAT:
- Clear explanation of your approach
- Detailed implementation code/design
- Integration points with other team members
- Files that should be created/modified
- Recommended follow-up tasks for other AIs
"""

        return prompt

    def _execute_claude_task(self, prompt: str) -> AIResponse:
        """Execute task using Claude"""
        start_time = datetime.now()

        try:
            response = self.claude.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=4000,
                messages=[{
                    "role": "user",
                    "content": prompt
                }]
            )

            content = response.content[0].text
            tokens_used = response.usage.input_tokens + response.usage.output_tokens

            return AIResponse(
                ai_provider="claude",
                content=content,
                task_type="implementation",
                timestamp=datetime.now(),
                tokens_used=tokens_used,
                execution_time=(datetime.now() - start_time).total_seconds()
            )

        except Exception as e:
            raise Exception(f"Claude execution failed: {str(e)}")

    def _execute_openai_task(self, prompt: str) -> AIResponse:
        """Execute task using OpenAI"""
        start_time = datetime.now()

        try:
            response = self.openai_client.chat.completions.create(
                model="gpt-4-turbo-preview",
                messages=[{
                    "role": "user",
                    "content": prompt
                }],
                max_tokens=4000,
                temperature=0.7
            )

            content = response.choices[0].message.content
            tokens_used = response.usage.total_tokens

            return AIResponse(
                ai_provider="openai",
                content=content,
                task_type="implementation",
                timestamp=datetime.now(),
                tokens_used=tokens_used,
                execution_time=(datetime.now() - start_time).total_seconds()
            )

        except Exception as e:
            raise Exception(f"OpenAI execution failed: {str(e)}")

    def _execute_gemini_task(self, prompt: str) -> AIResponse:
        """Execute task using Gemini"""
        start_time = datetime.now()

        try:
            response = self.gemini.generate_content(prompt)
            content = response.text

            # Gemini doesn't provide token usage in free tier, estimate
            tokens_used = len(prompt.split()) + len(content.split())

            return AIResponse(
                ai_provider="gemini",
                content=content,
                task_type="implementation",
                timestamp=datetime.now(),
                tokens_used=tokens_used,
                execution_time=(datetime.now() - start_time).total_seconds()
            )

        except Exception as e:
            raise Exception(f"Gemini execution failed: {str(e)}")

    def _execute_grok_task(self, prompt: str) -> AIResponse:
        """Execute task using Grok with retry mechanism"""
        start_time = datetime.now()

        # Grok Pro has better performance - single optimized attempt
        attempts = [
            {'max_tokens': 1500, 'timeout': 12}  # Pro account performance
        ]

        content = None
        tokens_used = 0

        for attempt_num, config in enumerate(attempts, 1):
            try:
                headers = {
                    'Authorization': f'Bearer {self.grok_key}',
                    'Content-Type': 'application/json'
                }

                # Optimize prompt for Grok Pro - keep it focused
                if len(prompt) > 1500:
                    # Extract key task from long prompts
                    lines = prompt.split('\n')
                    task_lines = [line for line in lines if not line.startswith('Context:')]
                    truncated_prompt = '\n'.join(task_lines[:20])  # First 20 lines
                else:
                    truncated_prompt = prompt

                data = {
                    'messages': [{'role': 'user', 'content': truncated_prompt}],
                    'model': 'grok-3',
                    'max_tokens': config['max_tokens']
                }

                response = requests.post(
                    'https://api.x.ai/v1/chat/completions',
                    headers=headers,
                    json=data,
                    timeout=config['timeout']
                )

                if response.status_code == 200:
                    result = response.json()
                    content = result['choices'][0]['message']['content']
                    tokens_used = result.get('usage', {}).get('total_tokens', 0)
                    break  # Success, exit retry loop
                else:
                    content = f"❌ Grok API Error: {response.status_code} - {response.text}"

            except requests.exceptions.Timeout:
                if attempt_num == len(attempts):
                    content = "⏱️ Grok API consistently timing out - service may be slow. Try Claude or Gemini for now."
                continue  # Try next attempt
            except Exception as e:
                content = f"❌ Grok execution failed: {str(e)}"
                break  # Don't retry on other errors

        # If still no content, provide fallback
        if content is None:
            content = "⚠️ Grok unavailable - redirecting to Claude for this task"

        execution_time = (datetime.now() - start_time).total_seconds()

        return AIResponse(
            ai_provider="grok",
            content=content,
            task_type="implementation",
            timestamp=start_time,
            tokens_used=tokens_used,
            execution_time=execution_time
        )

    def _execute_fallback_task(self, prompt: str) -> AIResponse:
        """Fallback execution when preferred AI unavailable"""
        # Try Claude first, then OpenAI
        if self.claude_available:
            return self._execute_claude_task(prompt)
        elif self.openai_available:
            return self._execute_openai_task(prompt)
        else:
            return AIResponse(
                ai_provider="none",
                content="❌ No AI providers available. Please configure API keys.",
                task_type="error",
                timestamp=datetime.now(),
                tokens_used=0,
                execution_time=0.0
            )

    def get_ai_status(self) -> Dict[str, Any]:
        """Get current status of all AI providers"""
        return {
            "claude": {
                "available": self.claude_available,
                "status": "✅ Active" if self.claude_available else "❌ API key needed",
                "capabilities": "System Architecture, Database Design, Complex Logic"
            },
            "openai": {
                "available": self.openai_available,
                "status": "✅ Active" if self.openai_available else "❌ API key needed",
                "capabilities": "API Development, Rapid Prototyping, Integration"
            },
            "gemini": {
                "available": self.gemini_available,
                "status": "✅ Active" if self.gemini_available else "🔧 Coming Soon",
                "capabilities": "UI Design, Data Analysis, Visualization"
            },
            "grok": {
                "available": self.grok_available,
                "status": "✅ Active" if self.grok_available else "🔧 Coming Soon",
                "capabilities": "Creative Innovation, Mobile Development, Voice"
            }
        }

    def get_conversation_history(self) -> List[Dict]:
        """Get recent AI conversation history"""
        return self.conversation_history[-10:]  # Last 10 interactions

    def analyze_task_complexity(self, task: str) -> Dict[str, Any]:
        """Analyze task complexity and estimate resource requirements"""
        task_lower = task.lower()

        complexity_indicators = {
            "simple": ["fix", "update", "change", "add", "remove", "modify"],
            "medium": ["create", "build", "implement", "design", "integrate"],
            "complex": ["architecture", "system", "database", "security", "optimization"],
            "multi_ai": ["coordinate", "collaborate", "integrate", "synchronize"]
        }

        complexity = "simple"
        estimated_time = "15 minutes"
        recommended_ais = 1

        for level, indicators in complexity_indicators.items():
            if any(indicator in task_lower for indicator in indicators):
                complexity = level

        if complexity == "medium":
            estimated_time = "1-2 hours"
        elif complexity == "complex":
            estimated_time = "4-8 hours"
            recommended_ais = 2
        elif complexity == "multi_ai":
            estimated_time = "1-3 days"
            recommended_ais = 3

        return {
            "complexity": complexity,
            "estimated_time": estimated_time,
            "recommended_ais": recommended_ais,
            "optimal_ai": self.determine_optimal_ai(task)
        }