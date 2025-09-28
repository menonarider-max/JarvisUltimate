#!/usr/bin/env python3
"""
Delete all invoices using the API
"""
import requests

API_BASE_URL = 'http://localhost:8000/api'

def delete_all_invoices():
    """Delete all invoices via API"""
    try:
        # Get all invoices
        response = requests.get(f"{API_BASE_URL}/invoices")
        if response.status_code != 200:
            print(f"❌ Error fetching invoices: {response.status_code}")
            return False

        invoices = response.json()
        print(f"📋 Found {len(invoices)} invoices to delete")

        deleted_count = 0
        for invoice in invoices:
            try:
                invoice_id = invoice['invoice_id']
                delete_response = requests.delete(f"{API_BASE_URL}/invoices/{invoice_id}")
                if delete_response.status_code == 200:
                    deleted_count += 1
                    print(f"✅ Deleted: {invoice.get('invoice_number', invoice_id)}")
                else:
                    print(f"❌ Failed to delete: {invoice.get('invoice_number', invoice_id)} - {delete_response.status_code}")
            except Exception as e:
                print(f"❌ Error deleting invoice {invoice.get('invoice_number', 'Unknown')}: {str(e)}")

        print(f"\n🎉 Successfully deleted {deleted_count} out of {len(invoices)} invoices")
        return True

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

if __name__ == "__main__":
    delete_all_invoices()