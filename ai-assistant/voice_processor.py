#!/usr/bin/env python3
"""
JARVIS Voice Command Processor
Handles natural language commands and converts them to business actions
"""

import os
import json
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import anthropic
import uuid
import re
from dataclasses import dataclass

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class VoiceCommand:
    """Represents a processed voice command"""
    raw_text: str
    intent: str
    entities: Dict
    confidence: float
    action: str
    parameters: Dict

class JarvisVoiceProcessor:
    """Main voice processing engine for business commands"""

    def __init__(self):
        self.anthropic_client = anthropic.Anthropic(
            api_key=os.getenv("ANTHROPIC_API_KEY")
        )

        # Load business context
        self.customers = {}
        self.products = {}
        self.load_business_context()

    def load_business_context(self):
        """Load customer and product data for AI context"""
        # This would connect to your database
        # For now, using sample data
        self.customers = {
            "el patron restaurant": {"id": "cust_001", "name": "El Patron Restaurant"},
            "garcia market": {"id": "cust_002", "name": "Garcia Market"},
            "rodriguez grocery": {"id": "cust_003", "name": "Rodriguez Grocery"}
        }

        self.products = {
            "cucumber": {"sku": "9316398", "name": "Cucumber Case 55ct", "price": 32.00},
            "lemon": {"sku": "262022A", "name": "Lemons #140 Case", "price": 40.00},
            "avocado": {"sku": "2809459", "name": "Avocado 48ct Case", "price": 40.00},
            "tomato": {"sku": "114351C", "name": "Tomato Roma Case 25Lbs", "price": 28.00}
        }

    async def process_voice_command(self, voice_text: str) -> VoiceCommand:
        """Process a voice command and return structured action"""

        logger.info(f"Processing voice command: {voice_text}")

        # Create prompt for Claude to understand the command
        prompt = self._create_command_prompt(voice_text)

        try:
            # Send to Claude for processing
            message = self.anthropic_client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=1024,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )

            # Parse Claude's response
            response_text = message.content[0].text
            command_data = json.loads(response_text)

            # Create VoiceCommand object
            voice_command = VoiceCommand(
                raw_text=voice_text,
                intent=command_data.get("intent", "unknown"),
                entities=command_data.get("entities", {}),
                confidence=command_data.get("confidence", 0.0),
                action=command_data.get("action", "none"),
                parameters=command_data.get("parameters", {})
            )

            logger.info(f"Processed command: {voice_command.action} with confidence {voice_command.confidence}")
            return voice_command

        except Exception as e:
            logger.error(f"Error processing voice command: {e}")
            return VoiceCommand(
                raw_text=voice_text,
                intent="error",
                entities={},
                confidence=0.0,
                action="error",
                parameters={"error": str(e)}
            )

    def _create_command_prompt(self, voice_text: str) -> str:
        """Create a prompt for Claude to understand business commands"""

        customer_list = ", ".join(self.customers.keys())
        product_list = ", ".join(self.products.keys())

        prompt = f"""
You are JARVIS, an AI assistant for Morales Produce Distribution business. Analyze this voice command and return a JSON response with the business action to take.

VOICE COMMAND: "{voice_text}"

BUSINESS CONTEXT:
- Available customers: {customer_list}
- Available products: {product_list}

POSSIBLE ACTIONS:
- create_invoice: Create an invoice for a customer
- update_inventory: Update product inventory levels
- get_inventory: Check inventory levels
- get_sales_report: Generate sales reports
- get_customer_info: Look up customer information
- pay_bill: Process bill payments
- create_purchase_order: Create purchase orders

RESPONSE FORMAT (JSON only):
{{
    "intent": "invoice_creation|inventory_update|inventory_query|sales_report|customer_query|bill_payment|purchase_order|unknown",
    "action": "create_invoice|update_inventory|get_inventory|get_sales_report|get_customer_info|pay_bill|create_purchase_order|error",
    "confidence": 0.95,
    "entities": {{
        "customer": "customer_name",
        "products": [
            {{"name": "product_name", "quantity": 3}}
        ],
        "date_range": "this_week|today|yesterday|last_month",
        "amount": 150.00
    }},
    "parameters": {{
        "customer_id": "cust_001",
        "items": [
            {{"sku": "product_sku", "quantity": 3, "price": 32.00}}
        ],
        "notes": "additional notes"
    }}
}}

Examples:
- "Create invoice for El Patron Restaurant for 3 cucumber and 2 lemons" → create_invoice action
- "What's my cucumber inventory?" → get_inventory action
- "Update avocado count to 25" → update_inventory action
- "Show me this week's sales" → get_sales_report action

Return only valid JSON, no other text.
"""
        return prompt

    async def execute_command(self, command: VoiceCommand) -> Dict:
        """Execute the business action from the voice command"""

        if command.action == "create_invoice":
            return await self._create_invoice(command)
        elif command.action == "update_inventory":
            return await self._update_inventory(command)
        elif command.action == "get_inventory":
            return await self._get_inventory(command)
        elif command.action == "get_sales_report":
            return await self._get_sales_report(command)
        elif command.action == "get_customer_info":
            return await self._get_customer_info(command)
        else:
            return {"success": False, "error": f"Unknown action: {command.action}"}

    async def _create_invoice(self, command: VoiceCommand) -> Dict:
        """Create an invoice based on voice command"""
        try:
            # Extract customer and items from command
            customer_id = command.parameters.get("customer_id")
            items = command.parameters.get("items", [])

            if not customer_id or not items:
                return {"success": False, "error": "Missing customer or items"}

            # Generate invoice data
            invoice_data = {
                "invoice_id": str(uuid.uuid4()),
                "invoice_number": f"INV-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8]}",
                "customer_id": customer_id,
                "invoice_date": datetime.now().isoformat(),
                "due_date": (datetime.now() + timedelta(days=30)).isoformat(),
                "items": items,
                "subtotal": sum(item["quantity"] * item["price"] for item in items),
                "tax_rate": 0.0825,  # 8.25% sales tax
                "status": "draft"
            }

            invoice_data["tax_amount"] = invoice_data["subtotal"] * invoice_data["tax_rate"]
            invoice_data["total_amount"] = invoice_data["subtotal"] + invoice_data["tax_amount"]

            # Here you would save to database and generate PDF
            logger.info(f"Created invoice {invoice_data['invoice_number']} for ${invoice_data['total_amount']:.2f}")

            return {
                "success": True,
                "action": "invoice_created",
                "data": invoice_data,
                "message": f"Invoice {invoice_data['invoice_number']} created for ${invoice_data['total_amount']:.2f}"
            }

        except Exception as e:
            logger.error(f"Error creating invoice: {e}")
            return {"success": False, "error": str(e)}

    async def _update_inventory(self, command: VoiceCommand) -> Dict:
        """Update inventory levels"""
        try:
            items = command.parameters.get("items", [])
            results = []

            for item in items:
                sku = item.get("sku")
                new_quantity = item.get("quantity")

                if sku and new_quantity is not None:
                    # Here you would update database and Square
                    results.append({
                        "sku": sku,
                        "old_quantity": 0,  # Would get from database
                        "new_quantity": new_quantity,
                        "updated": True
                    })

            return {
                "success": True,
                "action": "inventory_updated",
                "data": results,
                "message": f"Updated inventory for {len(results)} items"
            }

        except Exception as e:
            return {"success": False, "error": str(e)}

    async def _get_inventory(self, command: VoiceCommand) -> Dict:
        """Get inventory information"""
        try:
            product_names = [entity["name"] for entity in command.entities.get("products", [])]

            inventory_data = []
            for product_name in product_names:
                if product_name.lower() in self.products:
                    product = self.products[product_name.lower()]
                    inventory_data.append({
                        "name": product["name"],
                        "sku": product["sku"],
                        "current_stock": 45,  # Would get from database
                        "price": product["price"]
                    })

            return {
                "success": True,
                "action": "inventory_retrieved",
                "data": inventory_data,
                "message": f"Retrieved inventory for {len(inventory_data)} items"
            }

        except Exception as e:
            return {"success": False, "error": str(e)}

    async def _get_sales_report(self, command: VoiceCommand) -> Dict:
        """Generate sales report"""
        try:
            date_range = command.entities.get("date_range", "today")

            # Sample report data - would query database
            report_data = {
                "period": date_range,
                "total_sales": 2847.50,
                "total_invoices": 12,
                "top_customers": [
                    {"name": "El Patron Restaurant", "amount": 1250.00},
                    {"name": "Garcia Market", "amount": 980.00}
                ],
                "top_products": [
                    {"name": "Avocado 48ct Case", "quantity": 15, "revenue": 600.00},
                    {"name": "Tomato Roma Case", "quantity": 12, "revenue": 336.00}
                ]
            }

            return {
                "success": True,
                "action": "sales_report_generated",
                "data": report_data,
                "message": f"Sales report for {date_range}: ${report_data['total_sales']:.2f}"
            }

        except Exception as e:
            return {"success": False, "error": str(e)}

    async def _get_customer_info(self, command: VoiceCommand) -> Dict:
        """Get customer information"""
        try:
            customer_name = command.entities.get("customer", "").lower()

            if customer_name in self.customers:
                customer = self.customers[customer_name]
                # Would get full data from database
                customer_data = {
                    "id": customer["id"],
                    "name": customer["name"],
                    "balance": 1250.00,
                    "last_order": "2024-09-20",
                    "total_orders": 45
                }

                return {
                    "success": True,
                    "action": "customer_info_retrieved",
                    "data": customer_data,
                    "message": f"{customer['name']} - Balance: ${customer_data['balance']:.2f}"
                }
            else:
                return {"success": False, "error": "Customer not found"}

        except Exception as e:
            return {"success": False, "error": str(e)}

# Example usage
async def main():
    """Test the voice processor"""
    jarvis = JarvisVoiceProcessor()

    # Test commands
    test_commands = [
        "Create an invoice for El Patron Restaurant for 3 cucumber and 2 lemons",
        "What's my cucumber inventory?",
        "Update avocado count to 25",
        "Show me this week's sales report",
        "How much does Garcia Market owe me?"
    ]

    for command_text in test_commands:
        print(f"\n🎤 Voice Command: {command_text}")

        # Process the command
        command = await jarvis.process_voice_command(command_text)
        print(f"🧠 Parsed Action: {command.action}")
        print(f"🎯 Confidence: {command.confidence}")

        # Execute the action
        result = await jarvis.execute_command(command)
        print(f"✅ Result: {result.get('message', result)}")

        print("-" * 50)

if __name__ == "__main__":
    asyncio.run(main())