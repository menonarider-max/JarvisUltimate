#!/usr/bin/env python3
"""
Invoice Import Script for JARVIS Ultimate
Replace current invoice system with real data from Invoice.csv
"""

import csv
import requests
import json
from datetime import datetime
from collections import defaultdict

# API endpoint
API_BASE_URL = 'http://localhost:8000/api'

def parse_date(date_str):
    """Parse date from CSV format to ISO format"""
    if not date_str:
        return datetime.now().isoformat()
    try:
        # Expected format: 2025-08-10
        parsed_date = datetime.strptime(date_str, '%Y-%m-%d')
        return parsed_date.isoformat()
    except ValueError:
        return datetime.now().isoformat()

def parse_amount(amount_str):
    """Parse amount from string to float"""
    if not amount_str:
        return 0.0
    try:
        # Remove any currency symbols and convert
        cleaned = amount_str.replace('$', '').replace(',', '').strip()
        return float(cleaned)
    except ValueError:
        return 0.0

def get_existing_customers():
    """Get all existing customers to map customer names to IDs"""
    try:
        response = requests.get(f"{API_BASE_URL}/customers")
        if response.status_code == 200:
            customers = response.json()
            # Create mapping of customer name to customer_id
            customer_map = {}
            for customer in customers:
                customer_map[customer['business_name'].lower().strip()] = customer['customer_id']
            return customer_map
        else:
            print(f"❌ Error fetching customers: {response.status_code}")
            return {}
    except Exception as e:
        print(f"❌ Error fetching customers: {str(e)}")
        return {}

def clear_existing_invoices():
    """Clear existing test invoices to make room for real data"""
    try:
        # Get existing invoices
        response = requests.get(f"{API_BASE_URL}/invoices")
        if response.status_code == 200:
            existing_invoices = response.json()
            deleted_count = 0

            for invoice in existing_invoices:
                try:
                    delete_response = requests.delete(f"{API_BASE_URL}/invoices/{invoice['invoice_id']}")
                    if delete_response.status_code == 200:
                        deleted_count += 1
                    else:
                        print(f"⚠️  Failed to delete invoice {invoice['invoice_number']}")
                except Exception as e:
                    print(f"⚠️  Error deleting invoice {invoice['invoice_number']}: {str(e)}")

            print(f"🗑️  Cleared {deleted_count} existing invoices")
            return True
        else:
            print(f"❌ Error fetching existing invoices: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Error clearing invoices: {str(e)}")
        return False

def create_invoice(invoice_data):
    """Create an invoice via API"""
    try:
        response = requests.post(
            f"{API_BASE_URL}/invoices",
            json=invoice_data,
            headers={'Content-Type': 'application/json'}
        )
        if response.status_code == 200:
            return response.json()
        else:
            print(f"❌ Error creating invoice {invoice_data.get('invoice_number', 'Unknown')}: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ Error creating invoice: {str(e)}")
        return None

def import_invoices():
    """Import invoices from CSV file"""
    csv_file = 'moralesproducedata/Invoice.csv'
    imported_count = 0
    error_count = 0
    skipped_count = 0

    print(f"🔄 Starting invoice import from {csv_file}")
    print(f"📡 API endpoint: {API_BASE_URL}/invoices")

    # Get customer mapping
    print("📋 Fetching existing customers...")
    customer_map = get_existing_customers()
    print(f"📋 Found {len(customer_map)} customers for mapping")

    # Skip clearing existing invoices since deletion fails
    # We'll work with existing balance invoices
    print("ℹ️  Skipping invoice clearing - will import alongside existing invoices")

    # Group CSV rows by Invoice ID to combine line items
    invoice_groups = defaultdict(list)

    try:
        with open(csv_file, 'r', encoding='utf-8') as file:
            reader = csv.DictReader(file)

            for row in reader:
                invoice_id = row.get('Invoice ID', '').strip()
                if invoice_id:
                    invoice_groups[invoice_id].append(row)

        print(f"📊 Found {len(invoice_groups)} unique invoices with line items")

        # Process each invoice group
        for invoice_id, rows in invoice_groups.items():
            try:
                # Use first row for invoice header data
                first_row = rows[0]

                # Get customer info
                customer_name = first_row.get('Customer Name', '').strip()
                customer_id = customer_map.get(customer_name.lower()) if customer_name else None

                if not customer_id:
                    print(f"⏭️  Skipping invoice {first_row.get('Invoice Number', invoice_id)} - customer '{customer_name}' not found")
                    skipped_count += 1
                    continue

                # Parse invoice header information
                invoice_date = parse_date(first_row.get('Invoice Date'))
                due_date = parse_date(first_row.get('Due Date'))

                # Calculate totals from all line items
                subtotal = 0.0
                items = []

                for row in rows:
                    item_name = row.get('Item Name', '').strip()
                    item_desc = row.get('Item Desc', '').strip()
                    quantity = parse_amount(row.get('Quantity', '0'))
                    item_price = parse_amount(row.get('Item Price', '0'))
                    item_total = parse_amount(row.get('Item Total', '0'))

                    if item_name and quantity > 0:
                        items.append({
                            'product': item_name,
                            'description': item_desc or item_name,
                            'quantity': quantity,
                            'unit_price': item_price,
                            'total': item_total
                        })
                        subtotal += item_total

                if not items:
                    print(f"⏭️  Skipping invoice {first_row.get('Invoice Number', invoice_id)} - no valid line items")
                    skipped_count += 1
                    continue

                # Get other invoice details
                total_amount = parse_amount(first_row.get('Total', str(subtotal)))
                balance = parse_amount(first_row.get('Balance', str(total_amount)))

                # Determine status
                status_map = {
                    'Closed': 'paid' if balance == 0 else 'open',
                    'Open': 'open',
                    'Draft': 'draft',
                    'Sent': 'sent'
                }
                invoice_status = first_row.get('Invoice Status', '').strip()
                status = status_map.get(invoice_status, 'open')

                # Create invoice data (status is handled by API)
                invoice_data = {
                    'customer_id': customer_id,
                    'invoice_number': first_row.get('Invoice Number', f'INV-{invoice_id}'),
                    'invoice_date': invoice_date,
                    'due_date': due_date,
                    'subtotal': subtotal,
                    'tax_rate': 0.0,  # No tax info in the CSV
                    'tax_amount': 0.0,
                    'total_amount': total_amount,
                    'notes': first_row.get('Notes', '').strip() or None,
                    'items': items
                }

                # Create the invoice
                created_invoice = create_invoice(invoice_data)
                if created_invoice:
                    imported_count += 1
                    print(f"✅ Imported: {invoice_data['invoice_number']} for {customer_name} (${total_amount:.2f}, {len(items)} items)")
                else:
                    error_count += 1

            except Exception as e:
                error_count += 1
                print(f"❌ Error processing invoice {invoice_id}: {str(e)}")
                continue

    except FileNotFoundError:
        print(f"❌ Error: Could not find file {csv_file}")
        return
    except Exception as e:
        print(f"❌ Error reading CSV file: {str(e)}")
        return

    # Summary
    print(f"\n📊 Invoice Import Summary:")
    print(f"✅ Successfully imported: {imported_count} invoices")
    print(f"⏭️  Skipped: {skipped_count} invoices")
    print(f"❌ Errors: {error_count} invoices")
    print(f"📋 Total processed: {len(invoice_groups)} unique invoices")

    if imported_count > 0:
        print(f"\n🎉 Invoice import completed! Your real invoice data is now in JARVIS Ultimate.")

if __name__ == "__main__":
    import_invoices()