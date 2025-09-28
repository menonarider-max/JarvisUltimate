#!/usr/bin/env python3
"""
Test invoice creation to debug API issues
"""

import requests
import json

API_BASE_URL = 'http://localhost:8000/api'

def test_invoice_creation():
    """Test creating a simple invoice"""

    # Get first customer
    customers_response = requests.get(f"{API_BASE_URL}/customers")
    if customers_response.status_code != 200:
        print(f"❌ Failed to get customers: {customers_response.status_code}")
        return

    customers = customers_response.json()
    if not customers:
        print("❌ No customers found")
        return

    customer_id = customers[0]['customer_id']
    customer_name = customers[0]['business_name']
    print(f"📋 Using customer: {customer_name} (ID: {customer_id})")

    # Create a simple test invoice
    test_invoice = {
        'customer_id': customer_id,
        'invoice_number': 'TEST-001',
        'invoice_date': '2025-09-26T00:00:00',
        'due_date': '2025-10-26T00:00:00',
        'subtotal': 100.0,
        'tax_rate': 0.0,
        'tax_amount': 0.0,
        'total_amount': 100.0,
        'notes': 'Test invoice',
        'items': [
            {
                'product': 'Test Product',
                'description': 'Test product description',
                'quantity': 1.0,
                'unit_price': 100.0,
                'total': 100.0
            }
        ]
    }

    print(f"📤 Sending invoice data:")
    print(json.dumps(test_invoice, indent=2))

    response = requests.post(
        f"{API_BASE_URL}/invoices",
        json=test_invoice,
        headers={'Content-Type': 'application/json'}
    )

    print(f"📥 Response status: {response.status_code}")
    print(f"📥 Response body: {response.text}")

    if response.status_code == 200:
        print("✅ Invoice created successfully!")
        return response.json()
    else:
        print("❌ Invoice creation failed")
        return None

if __name__ == "__main__":
    test_invoice_creation()