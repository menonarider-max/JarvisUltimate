#!/usr/bin/env python3
"""
Invoice Import Script from Excel for JARVIS Ultimate
Import invoices from Invoice.xls file
"""

import pandas as pd
import requests
import json
from datetime import datetime
from collections import defaultdict

# API endpoint
API_BASE_URL = 'http://localhost:8000/api'

def parse_date(date_value):
    """Parse date from various formats to ISO format"""
    if pd.isna(date_value) or date_value == '':
        return datetime.now().isoformat()

    try:
        # If it's already a datetime object
        if isinstance(date_value, datetime):
            return date_value.isoformat()

        # If it's a string, try to parse it
        if isinstance(date_value, str):
            # Try common formats
            for fmt in ['%Y-%m-%d', '%m/%d/%Y', '%Y/%m/%d']:
                try:
                    parsed_date = datetime.strptime(date_value, fmt)
                    return parsed_date.isoformat()
                except ValueError:
                    continue

        # If it's a pandas timestamp or other format
        parsed_date = pd.to_datetime(date_value)
        return parsed_date.isoformat()

    except Exception as e:
        print(f"⚠️  Could not parse date '{date_value}': {str(e)}")
        return datetime.now().isoformat()

def parse_amount(amount_value):
    """Parse amount from various formats to float"""
    if pd.isna(amount_value) or amount_value == '':
        return 0.0

    try:
        # If it's already a number
        if isinstance(amount_value, (int, float)):
            return float(amount_value)

        # If it's a string, clean it
        if isinstance(amount_value, str):
            # Remove currency symbols and commas
            cleaned = amount_value.replace('$', '').replace(',', '').strip()
            return float(cleaned)

        return float(amount_value)

    except (ValueError, TypeError):
        print(f"⚠️  Could not parse amount '{amount_value}', using 0.0")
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

def import_invoices_from_excel():
    """Import invoices from Excel file"""
    excel_file = 'moralesproducedata/Invoice.xls'
    imported_count = 0
    error_count = 0
    skipped_count = 0

    print(f"🔄 Starting invoice import from {excel_file}")
    print(f"📡 API endpoint: {API_BASE_URL}/invoices")

    # Get customer mapping
    print("📋 Fetching existing customers...")
    customer_map = get_existing_customers()
    print(f"📋 Found {len(customer_map)} customers for mapping")

    try:
        # Read the Excel file
        df = pd.read_excel(excel_file)
        print(f"📊 Loaded {len(df)} rows from Excel file")

        # Print column names to understand structure
        print(f"📋 Columns found: {list(df.columns)}")

        # Group rows by Invoice ID to combine line items
        invoice_groups = defaultdict(list)

        for _, row in df.iterrows():
            invoice_id = str(row.get('Invoice ID', '')).strip()
            if invoice_id and invoice_id != 'nan':
                invoice_groups[invoice_id].append(row)

        print(f"📊 Found {len(invoice_groups)} unique invoices with line items")

        # Process each invoice group
        for invoice_id, rows in invoice_groups.items():
            try:
                # Use first row for invoice header data
                first_row = rows[0]

                # Get customer info
                customer_name = str(first_row.get('Customer Name', '')).strip()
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
                    item_name = str(row.get('Item Name', '')).strip()
                    item_desc = str(row.get('Item Desc', '')).strip()
                    quantity = parse_amount(row.get('Quantity', 0))
                    item_price = parse_amount(row.get('Item Price', 0))
                    item_total = parse_amount(row.get('Item Total', 0))

                    if item_name and item_name != 'nan' and quantity > 0:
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

                # Get total amount
                total_amount = parse_amount(first_row.get('Total', subtotal))

                # Create invoice data (status handled by API)
                invoice_data = {
                    'customer_id': customer_id,
                    'invoice_number': str(first_row.get('Invoice Number', f'INV-{invoice_id}')).strip(),
                    'invoice_date': invoice_date,
                    'due_date': due_date,
                    'subtotal': subtotal,
                    'tax_rate': 0.0,  # No tax info in the Excel
                    'tax_amount': 0.0,
                    'total_amount': total_amount,
                    'notes': str(first_row.get('Notes', '')).strip() or None,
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
        print(f"❌ Error: Could not find file {excel_file}")
        return
    except Exception as e:
        print(f"❌ Error reading Excel file: {str(e)}")
        return

    # Summary
    print(f"\n📊 Invoice Import Summary:")
    print(f"✅ Successfully imported: {imported_count} invoices")
    print(f"⏭️  Skipped: {skipped_count} invoices")
    print(f"❌ Errors: {error_count} invoices")
    print(f"📋 Total processed: {len(invoice_groups)} unique invoices")

    if imported_count > 0:
        print(f"\n🎉 Invoice import completed! Your real invoice data from Excel is now in JARVIS Ultimate.")

if __name__ == "__main__":
    import_invoices_from_excel()