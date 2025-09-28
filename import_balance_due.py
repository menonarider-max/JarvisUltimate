#!/usr/bin/env python3
"""
Balance Due Import Script for JARVIS Ultimate
Import customer balance due information from Contacts (1).csv
"""

import csv
import requests
import uuid
import re
from datetime import datetime

# API endpoint
API_BASE_URL = 'http://localhost:8000/api'

def clean_phone(phone_str):
    """Clean phone number to keep only digits"""
    if not phone_str:
        return None
    # Remove all non-digit characters
    digits = re.sub(r'\D', '', phone_str)
    if len(digits) >= 10:
        return f"({digits[:3]}) {digits[3:6]}-{digits[6:10]}"
    return digits if digits else None

def parse_balance_due(receivables_str):
    """Parse balance due from receivables string"""
    if not receivables_str:
        return 0.0

    # Remove dollar signs, commas, and spaces
    cleaned = re.sub(r'[\$,\s]', '', receivables_str.strip())
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def generate_customer_code(business_name):
    """Generate customer code from business name"""
    if not business_name:
        return f"CUST{str(uuid.uuid4())[:8].upper()}"

    # Remove common words and clean
    common_words = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'up', 'about', 'into', 'over', 'after']
    words = [word for word in business_name.lower().split() if word not in common_words and len(word) > 0]

    if not words:
        words = business_name.split()

    # Take first 2-3 letters of each word
    code = ''
    for i, word in enumerate(words[:3]):  # Max 3 words
        clean_word = re.sub(r'[^A-Za-z]', '', word)
        if clean_word:
            code += clean_word[:3 if i == 0 else 2].upper()

    # Add timestamp for uniqueness instead of random numbers
    import time
    timestamp = str(int(time.time()))[-3:]
    code += timestamp

    return code[:10]  # Max 10 characters

def get_existing_customers():
    """Get all existing customers from the API"""
    try:
        response = requests.get(f"{API_BASE_URL}/customers")
        if response.status_code == 200:
            return response.json()
        else:
            print(f"❌ Error fetching existing customers: {response.status_code}")
            return []
    except Exception as e:
        print(f"❌ Error fetching existing customers: {str(e)}")
        return []

def find_customer_by_name(customers, business_name):
    """Find existing customer by business name"""
    for customer in customers:
        if customer['business_name'].lower().strip() == business_name.lower().strip():
            return customer
    return None

def create_invoice_for_balance(customer_id, balance_due):
    """Create an invoice to represent the balance due"""
    if balance_due <= 0:
        return True

    invoice_data = {
        'customer_id': customer_id,
        'invoice_number': f"BAL-{customer_id[:8]}-{datetime.now().strftime('%Y%m%d')}",
        'invoice_date': datetime.now().isoformat(),
        'due_date': (datetime.now()).isoformat(),
        'subtotal': balance_due,
        'tax_rate': 0.0,
        'tax_amount': 0.0,
        'total_amount': balance_due,
        'balance_due': balance_due,
        'status': 'open',
        'notes': 'Balance due imported from Contacts (1).csv',
        'items': [{
            'product': 'BALANCE-DUE',
            'description': 'Outstanding Balance',
            'quantity': 1,
            'unit_price': balance_due,
            'total': balance_due
        }]
    }

    try:
        response = requests.post(
            f"{API_BASE_URL}/invoices",
            json=invoice_data,
            headers={'Content-Type': 'application/json'}
        )
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error creating balance invoice: {str(e)}")
        return False

def import_balance_due():
    """Import balance due information from CSV file"""
    csv_file = 'moralesproducedata/Contacts (1).csv'
    updated_count = 0
    created_count = 0
    error_count = 0
    skipped_count = 0

    print(f"🔄 Starting balance due import from {csv_file}")
    print(f"📡 API endpoint: {API_BASE_URL}")

    # Get existing customers first
    print("📋 Fetching existing customers...")
    existing_customers = get_existing_customers()
    print(f"📋 Found {len(existing_customers)} existing customers")

    try:
        with open(csv_file, 'r', encoding='utf-8') as file:
            reader = csv.DictReader(file)

            for row_num, row in enumerate(reader, start=2):
                try:
                    # Get business name - try Company Name first, then Name
                    business_name = (row.get('Company Name', '') or row.get('Name', '')).strip()
                    if not business_name:
                        skipped_count += 1
                        continue

                    # Parse balance due
                    balance_due = parse_balance_due(row.get('Receivables', ''))

                    # Check if customer already exists
                    existing_customer = find_customer_by_name(existing_customers, business_name)

                    if existing_customer:
                        print(f"📝 Found existing customer: {business_name}")
                        # Create invoice for balance due if there's a balance
                        if balance_due > 0:
                            if create_invoice_for_balance(existing_customer['customer_id'], balance_due):
                                print(f"💰 Added ${balance_due:.2f} balance for: {business_name}")
                                updated_count += 1
                            else:
                                print(f"❌ Failed to add balance for: {business_name}")
                                error_count += 1
                        else:
                            print(f"ℹ️  No balance due for: {business_name}")
                            skipped_count += 1
                    else:
                        # Create new customer
                        customer_data = {
                            'customer_code': generate_customer_code(business_name),
                            'business_name': business_name,
                            'contact_person': row.get('Name', '').strip() if row.get('Name', '').strip() != business_name else None,
                            'phone': clean_phone(row.get('Phone', '').strip()),
                            'email': row.get('Email', '').strip() or None,
                            'address': None,
                            'city': None,
                            'state': None,
                            'zip_code': None,
                            'credit_limit': 5000.0,  # Default credit limit
                            'payment_terms': 30,
                            'requires_delivery': True,
                            'preferred_delivery_time': None,
                            'notes': 'Imported from Contacts (1).csv with balance due information'
                        }

                        # Create customer
                        response = requests.post(
                            f"{API_BASE_URL}/customers",
                            json=customer_data,
                            headers={'Content-Type': 'application/json'}
                        )

                        if response.status_code == 200:
                            created_customer = response.json()
                            print(f"✅ Created new customer: {business_name} (Code: {customer_data['customer_code']})")

                            # Create invoice for balance due if there's a balance
                            if balance_due > 0:
                                if create_invoice_for_balance(created_customer['customer_id'], balance_due):
                                    print(f"💰 Added ${balance_due:.2f} balance for new customer: {business_name}")
                                else:
                                    print(f"⚠️  Created customer but failed to add balance: {business_name}")

                            created_count += 1
                        else:
                            error_count += 1
                            print(f"❌ Error creating customer {business_name}: {response.status_code} - {response.text}")

                except Exception as e:
                    error_count += 1
                    print(f"❌ Error processing row {row_num}: {str(e)}")
                    continue

    except FileNotFoundError:
        print(f"❌ Error: Could not find file {csv_file}")
        return
    except Exception as e:
        print(f"❌ Error reading CSV file: {str(e)}")
        return

    # Summary
    print(f"\n📊 Balance Due Import Summary:")
    print(f"✅ Updated existing customers: {updated_count}")
    print(f"🆕 Created new customers: {created_count}")
    print(f"⏭️  Skipped (no balance): {skipped_count}")
    print(f"❌ Errors: {error_count}")
    print(f"📋 Total processed: {updated_count + created_count + skipped_count + error_count}")

    if updated_count > 0 or created_count > 0:
        print(f"\n🎉 Balance due import completed! Check your customer directory for updated balances.")

if __name__ == "__main__":
    import_balance_due()