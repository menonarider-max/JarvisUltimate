#!/usr/bin/env python3
"""
Test customer invoices endpoint
"""
import requests

API_BASE_URL = 'http://localhost:8000/api'

def test_customer_invoices():
    """Test the customer invoices endpoint"""
    try:
        # Get customer that has invoices (El Kochiloko #3 - Menaul)
        customer_id = "014cf289-79d9-41d9-a565-58b33ea15b57"
        customer_name = "El Kochiloko #3 - Menaul"

        print(f"📋 Testing customer: {customer_name} (ID: {customer_id})")

        # Test dedicated customer invoices endpoint
        invoices_response = requests.get(f"{API_BASE_URL}/customers/{customer_id}/invoices")
        if invoices_response.status_code != 200:
            print(f"❌ Failed to get customer invoices: {invoices_response.status_code}")
            print(f"Response: {invoices_response.text}")
            return

        invoices = invoices_response.json()
        print(f"✅ Found {len(invoices)} invoices for {customer_name}")

        if invoices:
            print("📄 Sample invoices:")
            for i, invoice in enumerate(invoices[:3]):
                print(f"  {i+1}. {invoice['invoice_number']}: {invoice['status']} - ${invoice['total_amount']} (Balance: ${invoice['balance_due']})")

        # Test regular endpoint with customer filter for comparison
        regular_response = requests.get(f"{API_BASE_URL}/invoices?customer_id={customer_id}")
        if regular_response.status_code == 200:
            regular_invoices = regular_response.json()
            print(f"✅ Regular endpoint also found {len(regular_invoices)} invoices")

            if len(invoices) == len(regular_invoices):
                print("✅ Both endpoints return the same number of invoices")
            else:
                print("❌ Mismatch between endpoints")

        return True

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

if __name__ == "__main__":
    test_customer_invoices()