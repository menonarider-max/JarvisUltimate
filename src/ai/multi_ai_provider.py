#!/usr/bin/env python3
"""
JARVIS Multi-AI Provider System
Integrates Claude, GPT-4, and prepares for local AI transition
"""

import os
from enum import Enum
from typing import Dict, Any, Optional
from dataclasses import dataclass
import anthropic
import openai
from dotenv import load_dotenv

load_dotenv()

class AIProvider(Enum):
    CLAUDE = "claude"
    GPT4 = "gpt4"
    LOCAL_LLAMA = "local_llama"  # For future local implementation

@dataclass
class AIResponse:
    content: str
    provider: AIProvider
    model: str
    cost_estimate: float
    response_time: float
    success: bool

class MultiAIManager:
    """
    Manages multiple AI providers with intelligent routing
    Prepares for seamless transition to local AI models
    """

    def __init__(self):
        self.providers = {}
        self.setup_providers()
        self.usage_stats = {
            AIProvider.CLAUDE: {"requests": 0, "cost": 0.0},
            AIProvider.GPT4: {"requests": 0, "cost": 0.0},
            AIProvider.LOCAL_LLAMA: {"requests": 0, "cost": 0.0}
        }

    def setup_providers(self):
        """Initialize all available AI providers"""

        # Claude (Anthropic)
        claude_key = os.getenv('ANTHROPIC_API_KEY')
        if claude_key:
            self.providers[AIProvider.CLAUDE] = {
                'client': anthropic.Anthropic(api_key=claude_key),
                'models': {
                    'fast': 'claude-3-haiku-20240307',      # Cheap, fast responses
                    'smart': 'claude-3-sonnet-20240229',    # Balanced performance
                    'genius': 'claude-3-opus-20240229'      # Best reasoning, expensive
                },
                'cost_per_1k': {'input': 0.003, 'output': 0.015}  # Sonnet pricing
            }
            print("✅ Claude provider initialized")

        # OpenAI GPT-4
        openai_key = os.getenv('OPENAI_API_KEY')
        if openai_key:
            self.providers[AIProvider.GPT4] = {
                'client': openai.OpenAI(api_key=openai_key),
                'models': {
                    'fast': 'gpt-3.5-turbo',     # Fast, cheap
                    'smart': 'gpt-4-turbo',      # GPT-4 Turbo (best value)
                    'genius': 'gpt-4'            # Original GPT-4
                },
                'cost_per_1k': {'input': 0.01, 'output': 0.03}  # GPT-4 Turbo pricing
            }
            print("✅ OpenAI GPT-4 provider initialized")

        # Local AI (Future implementation)
        self.providers[AIProvider.LOCAL_LLAMA] = {
            'client': None,  # Will be initialized when local models are ready
            'models': {
                'fast': 'mixtral-8x7b',      # Fast local model
                'smart': 'llama-70b',        # Main business model
                'genius': 'llama-70b-instruct'  # Best local reasoning
            },
            'cost_per_1k': {'input': 0.0, 'output': 0.0}  # Free when local!
        }
        print("🔄 Local AI provider prepared (not yet active)")

    def choose_provider(self, task_type: str, priority: str = "balanced") -> AIProvider:
        """
        Intelligent provider selection based on task and cost optimization

        PHASE 0: Use cloud providers (Claude/GPT-4)
        PHASE 1+: Gradually transition to local models
        """

        # LOCAL-FIRST STRATEGY (when local models are available)
        if self.is_local_available() and priority in ["cost", "privacy"]:
            return AIProvider.LOCAL_LLAMA

        # CLOUD PROVIDER SELECTION
        task_routing = {
            # Claude is better for business reasoning and complex analysis
            "business_analysis": AIProvider.CLAUDE,
            "customer_relationship": AIProvider.CLAUDE,
            "invoice_creation": AIProvider.CLAUDE,
            "data_analysis": AIProvider.CLAUDE,

            # GPT-4 is better for code generation and technical tasks
            "code_generation": AIProvider.GPT4,
            "sql_generation": AIProvider.GPT4,
            "system_integration": AIProvider.GPT4,
            "api_calls": AIProvider.GPT4,

            # Default routing based on availability and cost
            "general": AIProvider.CLAUDE if AIProvider.CLAUDE in self.providers else AIProvider.GPT4
        }

        preferred = task_routing.get(task_type, AIProvider.CLAUDE)

        # Fallback if preferred provider not available
        if preferred not in self.providers or not self.providers[preferred]['client']:
            available_providers = [p for p in self.providers if self.providers[p]['client']]
            return available_providers[0] if available_providers else AIProvider.CLAUDE

        return preferred

    def process_command(self, prompt: str, task_type: str = "general",
                       complexity: str = "smart") -> AIResponse:
        """
        Process AI command with automatic provider selection
        """
        import time
        start_time = time.time()

        # Choose optimal provider
        provider = self.choose_provider(task_type)

        try:
            if provider == AIProvider.CLAUDE:
                response = self._query_claude(prompt, complexity)
            elif provider == AIProvider.GPT4:
                response = self._query_gpt4(prompt, complexity)
            elif provider == AIProvider.LOCAL_LLAMA:
                response = self._query_local_llama(prompt, complexity)
            else:
                raise Exception(f"Provider {provider} not available")

            response_time = time.time() - start_time
            self._update_usage_stats(provider, response.cost_estimate)

            return AIResponse(
                content=response.content,
                provider=provider,
                model=response.model,
                cost_estimate=response.cost_estimate,
                response_time=response_time,
                success=True
            )

        except Exception as e:
            # Fallback to alternative provider
            print(f"⚠️ {provider} failed, trying fallback...")
            return self._try_fallback_provider(prompt, task_type, complexity, exclude=provider)

    def _query_claude(self, prompt: str, complexity: str) -> AIResponse:
        """Query Anthropic Claude"""
        client = self.providers[AIProvider.CLAUDE]['client']
        model = self.providers[AIProvider.CLAUDE]['models'][complexity]

        response = client.messages.create(
            model=model,
            max_tokens=1500,
            messages=[{"role": "user", "content": prompt}]
        )

        return AIResponse(
            content=response.content[0].text,
            provider=AIProvider.CLAUDE,
            model=model,
            cost_estimate=self._estimate_cost(prompt, response.content[0].text, AIProvider.CLAUDE),
            response_time=0,
            success=True
        )

    def _query_gpt4(self, prompt: str, complexity: str) -> AIResponse:
        """Query OpenAI GPT-4"""
        client = self.providers[AIProvider.GPT4]['client']
        model = self.providers[AIProvider.GPT4]['models'][complexity]

        response = client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1500
        )

        return AIResponse(
            content=response.choices[0].message.content,
            provider=AIProvider.GPT4,
            model=model,
            cost_estimate=self._estimate_cost(prompt, response.choices[0].message.content, AIProvider.GPT4),
            response_time=0,
            success=True
        )

    def _query_local_llama(self, prompt: str, complexity: str) -> AIResponse:
        """Query local Llama models (Future implementation)"""

        # PLACEHOLDER for local implementation
        # This will be implemented when we transition to local models

        if not self.is_local_available():
            raise Exception("Local AI models not yet available")

        # Future local AI implementation:
        """
        from transformers import pipeline

        model_name = self.providers[AIProvider.LOCAL_LLAMA]['models'][complexity]
        generator = pipeline('text-generation', model=model_name, device=0)

        response = generator(
            prompt,
            max_new_tokens=1500,
            temperature=0.7,
            do_sample=True
        )

        return AIResponse(
            content=response[0]['generated_text'][len(prompt):],
            provider=AIProvider.LOCAL_LLAMA,
            model=model_name,
            cost_estimate=0.0,  # Local is free!
            response_time=0,
            success=True
        )
        """

        raise Exception("Local AI implementation pending")

    def _try_fallback_provider(self, prompt: str, task_type: str,
                              complexity: str, exclude: AIProvider) -> AIResponse:
        """Try alternative provider if primary fails"""

        available = [p for p in self.providers if p != exclude and self.providers[p]['client']]

        if not available:
            return AIResponse("", AIProvider.CLAUDE, "", 0.0, 0.0, False)

        fallback_provider = available[0]

        try:
            if fallback_provider == AIProvider.CLAUDE:
                response = self._query_claude(prompt, complexity)
            elif fallback_provider == AIProvider.GPT4:
                response = self._query_gpt4(prompt, complexity)
            else:
                response = self._query_local_llama(prompt, complexity)

            return response

        except Exception as e:
            print(f"❌ All providers failed: {e}")
            return AIResponse(
                content=f"AI providers unavailable: {e}",
                provider=fallback_provider,
                model="error",
                cost_estimate=0.0,
                response_time=0.0,
                success=False
            )

    def _estimate_cost(self, prompt: str, response: str, provider: AIProvider) -> float:
        """Estimate API cost for tracking"""
        if provider not in self.providers:
            return 0.0

        pricing = self.providers[provider]['cost_per_1k']

        # Rough token estimation (4 chars = 1 token)
        input_tokens = len(prompt) / 4
        output_tokens = len(response) / 4

        cost = (input_tokens / 1000 * pricing['input'] +
                output_tokens / 1000 * pricing['output'])

        return cost

    def _update_usage_stats(self, provider: AIProvider, cost: float):
        """Track usage for cost monitoring"""
        self.usage_stats[provider]["requests"] += 1
        self.usage_stats[provider]["cost"] += cost

    def is_local_available(self) -> bool:
        """Check if local AI models are ready"""
        # Will return True when local models are installed and configured
        return False

    def get_usage_report(self) -> Dict[str, Any]:
        """Get usage and cost report"""
        return {
            "total_requests": sum(stats["requests"] for stats in self.usage_stats.values()),
            "total_cost": sum(stats["cost"] for stats in self.usage_stats.values()),
            "by_provider": self.usage_stats,
            "local_savings": self.usage_stats[AIProvider.LOCAL_LLAMA]["requests"] * 0.02,  # Avg cost per request
            "recommendations": self._get_optimization_recommendations()
        }

    def _get_optimization_recommendations(self) -> list:
        """Provide cost optimization recommendations"""
        recommendations = []

        total_cost = sum(stats["cost"] for stats in self.usage_stats.values())
        total_requests = sum(stats["requests"] for stats in self.usage_stats.values())

        if total_cost > 50:  # $50+ monthly usage
            recommendations.append("💰 Consider upgrading to local AI models - potential $50+/month savings")

        if total_requests > 1000:
            recommendations.append("🚀 High usage detected - local AI would provide 10x cost savings")

        if not self.is_local_available():
            recommendations.append("🎯 Plan local AI transition for complete cost elimination and privacy")

        return recommendations

# Factory function for easy usage
def create_ai_manager() -> MultiAIManager:
    """Create and initialize the multi-AI manager"""
    return MultiAIManager()

if __name__ == "__main__":
    # Test the multi-AI system
    ai = create_ai_manager()

    test_prompt = """You are JARVIS for Morales Produce Distribution.
    The user says: 'Show me customer info for El Patron'
    Respond as JARVIS would and provide the SQL query needed."""

    response = ai.process_command(test_prompt, task_type="business_analysis")

    print(f"🤖 {response.provider.value}: {response.content}")
    print(f"💰 Cost: ${response.cost_estimate:.4f}")
    print(f"⏱️ Time: {response.response_time:.2f}s")

    print("\n📊 Usage Report:")
    print(ai.get_usage_report())