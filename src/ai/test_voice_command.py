#!/usr/bin/env python3
"""
JARVIS Phase 0 - First Voice Command Test
Test basic AI functionality with simple commands
"""

import os
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..'))

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
import anthropic

# Load environment variables
load_dotenv()

class SimpleJarvis:
    """Basic JARVIS implementation for Phase 0"""

    def __init__(self):
        # Initialize Anthropic client
        api_key = os.getenv('ANTHROPIC_API_KEY')
        if not api_key:
            print("❌ ANTHROPIC_API_KEY not found in .env file")
            print("💡 Get your API key from: https://console.anthropic.com/")
            sys.exit(1)

        self.client = anthropic.Anthropic(api_key=api_key)

        # Initialize database connection
        try:
            self.engine = create_engine('postgresql://postgres@localhost/jarvis_dev')
            print("✅ Connected to JARVIS database")
        except Exception as e:
            print(f"❌ Database connection failed: {e}")
            sys.exit(1)

    def process_command(self, user_input: str):
        """Process a voice command and return response"""
        print(f"🎤 Processing: {user_input}")

        # Get business context from database
        context = self.get_business_context()

        # Create prompt for Claude
        prompt = f"""You are JARVIS, an AI assistant for Morales Produce Distribution business.

BUSINESS CONTEXT:
{context}

USER COMMAND: {user_input}

Your job is to:
1. Understand what the user wants to do
2. If it involves data operations (create invoice, lookup customer, etc.), provide the SQL query needed
3. Respond conversationally as JARVIS would

AVAILABLE TABLES:
- customers (id, name, business_name, phone, email)
- products (id, name, sku, unit, price, inventory_quantity)
- invoices (id, customer_id, invoice_number, subtotal, tax_amount, total_amount, status)
- invoice_items (id, invoice_id, product_id, quantity, unit_price, line_total)

EXAMPLE RESPONSES:
User: "Show me customer info for El Patron"
JARVIS: I'll look up El Patron's information for you.
SQL: SELECT * FROM customers WHERE name ILIKE '%El Patron%';

User: "What's my cucumber inventory?"
JARVIS: Let me check your cucumber inventory levels.
SQL: SELECT name, inventory_quantity, unit FROM products WHERE name ILIKE '%cucumber%';

Respond as JARVIS would, then provide the SQL if needed."""

        try:
            # Get response from Claude
            response = self.client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=1000,
                messages=[{"role": "user", "content": prompt}]
            )

            ai_response = response.content[0].text
            print(f"🤖 JARVIS: {ai_response}")

            # Execute SQL if found in response
            if "SQL:" in ai_response:
                sql_query = ai_response.split("SQL:")[-1].strip()
                self.execute_query(sql_query)

            # Log conversation
            self.log_conversation(user_input, ai_response, success=True)

            return ai_response

        except Exception as e:
            error_msg = f"❌ AI processing error: {e}"
            print(error_msg)
            self.log_conversation(user_input, error_msg, success=False)
            return error_msg

    def get_business_context(self):
        """Get current business context from database"""
        try:
            with self.engine.connect() as conn:
                # Get customer count
                result = conn.execute(text("SELECT COUNT(*) FROM customers")).scalar()
                customer_count = result or 0

                # Get product count
                result = conn.execute(text("SELECT COUNT(*) FROM products")).scalar()
                product_count = result or 0

                return f"""
Current business status:
- {customer_count} customers in system
- {product_count} products in inventory
- Database: jarvis_dev (Phase 0 development)
"""
        except Exception as e:
            return f"Database connection issue: {e}"

    def execute_query(self, sql_query: str):
        """Execute SQL query and show results"""
        try:
            print(f"🗃️ Executing: {sql_query[:100]}...")

            with self.engine.connect() as conn:
                result = conn.execute(text(sql_query))

                if result.returns_rows:
                    rows = result.fetchall()
                    if rows:
                        print("📊 Results:")
                        for row in rows:
                            print(f"   {dict(row._mapping)}")
                    else:
                        print("📊 No results found")
                else:
                    print("✅ Query executed successfully")

        except Exception as e:
            print(f"❌ SQL execution error: {e}")

    def log_conversation(self, user_input: str, ai_response: str, success: bool):
        """Log conversation to database"""
        try:
            with self.engine.connect() as conn:
                conn.execute(text("""
                    INSERT INTO ai_conversations (user_input, ai_response, success)
                    VALUES (:user_input, :ai_response, :success)
                """), {
                    'user_input': user_input,
                    'ai_response': ai_response,
                    'success': success
                })
                conn.commit()
        except Exception as e:
            print(f"⚠️ Logging error: {e}")

def main():
    """Test JARVIS with sample commands"""
    print("🚀 JARVIS Phase 0 - Voice Command Test")
    print("=" * 50)

    # Initialize JARVIS
    jarvis = SimpleJarvis()

    # Test commands
    test_commands = [
        "Show me all customers",
        "What's my cucumber inventory?",
        "Show me customer info for El Patron",
        "List all products in inventory",
        "How many customers do I have?"
    ]

    for command in test_commands:
        print(f"\n{'='*50}")
        jarvis.process_command(command)
        input("Press Enter to continue...")

    print("\n🎉 JARVIS Phase 0 test complete!")
    print("💡 Next: Update .env with your API key and run: python src/ai/test_voice_command.py")

if __name__ == "__main__":
    main()