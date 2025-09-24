#!/usr/bin/env python3
"""
JARVIS Enhanced - Multi-AI Provider with Local Transition Strategy
Uses both Claude and GPT-4 optimally, prepares for local AI
"""

import os
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..'))

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from src.ai.multi_ai_provider import create_ai_manager, AIProvider

load_dotenv()

class EnhancedJarvis:
    """
    Enhanced JARVIS with multi-AI providers and local transition planning

    PHASE 0: Cloud AI (Claude + GPT-4)
    PHASE 1+: Gradual transition to local models
    """

    def __init__(self):
        print("🚀 Initializing Enhanced JARVIS...")

        # Initialize multi-AI manager
        self.ai_manager = create_ai_manager()

        # Initialize database connection
        try:
            self.engine = create_engine('postgresql://postgres@localhost/jarvis_dev')
            print("✅ Connected to JARVIS database")
        except Exception as e:
            print(f"❌ Database connection failed: {e}")
            sys.exit(1)

        # Task routing for optimal AI provider selection
        self.task_routing = {
            "customer_lookup": {"provider": "claude", "complexity": "fast"},
            "inventory_check": {"provider": "claude", "complexity": "fast"},
            "invoice_creation": {"provider": "claude", "complexity": "smart"},
            "business_analysis": {"provider": "claude", "complexity": "smart"},
            "financial_analysis": {"provider": "claude", "complexity": "genius"},

            "sql_generation": {"provider": "gpt4", "complexity": "smart"},
            "code_tasks": {"provider": "gpt4", "complexity": "smart"},
            "api_integration": {"provider": "gpt4", "complexity": "smart"},
            "data_processing": {"provider": "gpt4", "complexity": "fast"},

            "general": {"provider": "auto", "complexity": "smart"}
        }

    def process_command(self, user_input: str, task_type: str = "general"):
        """Process voice command with intelligent AI routing"""

        print(f"🎤 Processing: {user_input}")
        print(f"📋 Task Type: {task_type}")

        # Get business context
        context = self.get_business_context()

        # Determine task type automatically if not specified
        if task_type == "general":
            task_type = self.classify_task(user_input)

        # Create enhanced prompt with business context
        prompt = self.create_business_prompt(user_input, context, task_type)

        # Route to appropriate AI provider
        routing = self.task_routing.get(task_type, self.task_routing["general"])

        try:
            # Process with multi-AI system
            response = self.ai_manager.process_command(
                prompt,
                task_type=task_type,
                complexity=routing["complexity"]
            )

            print(f"🤖 JARVIS ({response.provider.value}): {response.content}")
            print(f"💰 Cost: ${response.cost_estimate:.4f} | ⏱️ Time: {response.response_time:.2f}s")

            # Execute any SQL found in response
            if "SQL:" in response.content:
                sql_query = response.content.split("SQL:")[-1].strip().split('\n')[0]
                self.execute_query(sql_query)

            # Log conversation with provider info
            self.log_conversation(user_input, response, task_type, success=True)

            # Show optimization suggestions
            self.show_optimization_suggestions()

            return response

        except Exception as e:
            error_msg = f"❌ AI processing error: {e}"
            print(error_msg)
            self.log_conversation(user_input, None, task_type, success=False)
            return None

    def classify_task(self, user_input: str) -> str:
        """Automatically classify the task type from user input"""

        # Simple keyword-based classification (can be enhanced with AI)
        user_lower = user_input.lower()

        if any(word in user_lower for word in ['customer', 'client', 'patron', 'garcia', 'rodriguez']):
            return "customer_lookup"
        elif any(word in user_lower for word in ['inventory', 'stock', 'cucumber', 'avocado', 'carrot']):
            return "inventory_check"
        elif any(word in user_lower for word in ['invoice', 'bill', 'charge', 'payment']):
            return "invoice_creation"
        elif any(word in user_lower for word in ['analysis', 'report', 'trend', 'profit']):
            return "business_analysis"
        elif any(word in user_lower for word in ['sql', 'query', 'database', 'select']):
            return "sql_generation"
        else:
            return "general"

    def create_business_prompt(self, user_input: str, context: str, task_type: str) -> str:
        """Create optimized prompts for different AI providers"""

        base_prompt = f"""You are JARVIS, the AI assistant for Morales Produce Distribution business.

BUSINESS CONTEXT:
{context}

USER COMMAND: {user_input}
TASK TYPE: {task_type}

AVAILABLE TABLES:
- customers (id, name, business_name, phone, email, address)
- products (id, name, sku, unit, price, inventory_quantity)
- invoices (id, customer_id, invoice_number, subtotal, tax_amount, total_amount, status)
- invoice_items (id, invoice_id, product_id, quantity, unit_price, line_total)
- ai_conversations (conversation history)

RESPONSE REQUIREMENTS:
1. Respond conversationally as JARVIS
2. If database operation needed, provide SQL query on new line starting with "SQL:"
3. Be specific and actionable
4. Consider business context and relationships

EXAMPLES:
User: "Show me El Patron's info"
JARVIS: I'll look up El Patron Restaurant's information for you.
SQL: SELECT * FROM customers WHERE name ILIKE '%El Patron%';

User: "What's my cucumber inventory?"
JARVIS: Let me check your current cucumber inventory levels.
SQL: SELECT name, inventory_quantity, unit, price FROM products WHERE name ILIKE '%cucumber%';"""

        # Add task-specific optimizations
        if task_type == "invoice_creation":
            base_prompt += """

INVOICE CREATION NOTES:
- Calculate totals automatically
- Apply appropriate tax rates
- Generate unique invoice numbers
- Consider customer payment terms"""

        elif task_type == "business_analysis":
            base_prompt += """

BUSINESS ANALYSIS FOCUS:
- Provide actionable insights
- Consider seasonal trends
- Compare performance metrics
- Suggest optimizations"""

        return base_prompt

    def get_business_context(self):
        """Get enhanced business context"""
        try:
            with self.engine.connect() as conn:
                # Get comprehensive business metrics
                stats = {}

                # Customer metrics
                result = conn.execute(text("SELECT COUNT(*) FROM customers")).scalar()
                stats['customers'] = result or 0

                # Product metrics
                result = conn.execute(text("SELECT COUNT(*) FROM products")).scalar()
                stats['products'] = result or 0

                # Recent activity
                result = conn.execute(text("SELECT COUNT(*) FROM ai_conversations WHERE created_at > NOW() - INTERVAL '1 day'")).scalar()
                stats['daily_interactions'] = result or 0

                # AI usage stats
                usage_report = self.ai_manager.get_usage_report()

                return f"""
MORALES PRODUCE DISTRIBUTION - BUSINESS STATUS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 CURRENT DATA:
   • {stats['customers']} customers in system
   • {stats['products']} products in inventory
   • {stats['daily_interactions']} AI interactions today

🤖 AI SYSTEM STATUS:
   • Total AI requests: {usage_report['total_requests']}
   • Total cost: ${usage_report['total_cost']:.2f}
   • Providers: {"Claude ✅" if AIProvider.CLAUDE in self.ai_manager.providers else ""} {"GPT-4 ✅" if AIProvider.GPT4 in self.ai_manager.providers else ""} {"Local AI 🔄" if self.ai_manager.is_local_available() else "Local AI (planned)"}

🎯 OPTIMIZATION STATUS:
   • Phase 0: Cloud AI (current)
   • Transition to local AI: {"Ready" if self.ai_manager.is_local_available() else "Planned"}
   • Estimated monthly savings with local AI: ${usage_report.get('total_cost', 0) * 30:.2f}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""

        except Exception as e:
            return f"Database context unavailable: {e}"

    def execute_query(self, sql_query: str):
        """Execute SQL with enhanced error handling"""
        try:
            # Clean up the SQL query
            sql_query = sql_query.strip().rstrip(';') + ';'

            print(f"🗃️ Executing: {sql_query[:100]}...")

            with self.engine.connect() as conn:
                result = conn.execute(text(sql_query))

                if result.returns_rows:
                    rows = result.fetchall()
                    if rows:
                        print("📊 Results:")
                        for i, row in enumerate(rows):
                            if i < 10:  # Limit display
                                print(f"   {dict(row._mapping)}")
                            elif i == 10:
                                print(f"   ... and {len(rows) - 10} more rows")
                                break
                    else:
                        print("📊 No results found")
                else:
                    print("✅ Query executed successfully")

        except Exception as e:
            print(f"❌ SQL execution error: {e}")

    def log_conversation(self, user_input: str, ai_response, task_type: str, success: bool):
        """Enhanced conversation logging with AI provider info"""
        try:
            with self.engine.connect() as conn:
                conn.execute(text("""
                    INSERT INTO ai_conversations (user_input, ai_response, action_taken, success)
                    VALUES (:user_input, :ai_response, :action_taken, :success)
                """), {
                    'user_input': user_input,
                    'ai_response': ai_response.content if ai_response else "AI Error",
                    'action_taken': f"{task_type}:{ai_response.provider.value if ai_response else 'error'}",
                    'success': success
                })
                conn.commit()
        except Exception as e:
            print(f"⚠️ Logging error: {e}")

    def show_optimization_suggestions(self):
        """Show cost and performance optimization suggestions"""
        usage_report = self.ai_manager.get_usage_report()

        if usage_report.get('recommendations'):
            print("\n💡 OPTIMIZATION SUGGESTIONS:")
            for rec in usage_report['recommendations']:
                print(f"   {rec}")

    def get_local_transition_status(self):
        """Check status of local AI transition"""
        return {
            "local_available": self.ai_manager.is_local_available(),
            "hardware_ready": False,  # Will check when hardware specs are met
            "models_downloaded": False,  # Will check when models are installed
            "estimated_monthly_savings": self.ai_manager.get_usage_report().get('total_cost', 0) * 30,
            "privacy_level": "Cloud" if not self.ai_manager.is_local_available() else "Complete Local",
            "next_steps": [
                "Order local AI hardware ($8,000-15,000)",
                "Download and configure local models",
                "Test local AI performance",
                "Migrate gradually from cloud to local"
            ]
        }

def main():
    """Enhanced JARVIS test with multiple AI providers"""
    print("🚀 Enhanced JARVIS - Multi-AI Provider Test")
    print("=" * 60)

    jarvis = EnhancedJarvis()

    # Test different task types with appropriate AI routing
    test_scenarios = [
        ("Show me all customers", "customer_lookup"),
        ("What's my cucumber inventory?", "inventory_check"),
        ("Create invoice for El Patron for 3 cucumbers", "invoice_creation"),
        ("Generate SQL to find customers with overdue payments", "sql_generation"),
        ("Analyze my top 3 customers by revenue", "business_analysis"),
        ("How much money have I spent on AI this month?", "general")
    ]

    for command, task_type in test_scenarios:
        print(f"\n{'='*60}")
        print(f"🎯 SCENARIO: {task_type}")
        jarvis.process_command(command, task_type)
        input("Press Enter to continue...")

    # Show transition status
    print(f"\n{'='*60}")
    print("🔄 LOCAL AI TRANSITION STATUS:")
    status = jarvis.get_local_transition_status()
    for key, value in status.items():
        print(f"   {key}: {value}")

    print("\n🎉 Enhanced JARVIS test complete!")
    print("💰 Check your usage and costs with both Claude and GPT-4")
    print("🎯 Plan your local AI transition when ready")

if __name__ == "__main__":
    main()