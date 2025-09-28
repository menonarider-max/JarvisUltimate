#!/usr/bin/env python3
"""
Customer Import Script for JARVIS Ultimate
Import customers from Contacts.csv into the JARVIS Ultimate database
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

    # Add random numbers for uniqueness
    import random
    code += f"{random.randint(100, 999)}"

    return code[:10]  # Max 10 characters

def parse_payment_terms(payment_terms_label):
    """Parse payment terms from label"""
    if not payment_terms_label:
        return 30  # Default

    if 'Due on Receipt' in payment_terms_label:
        return 0
    elif 'Net 30' in payment_terms_label:
        return 30
    elif 'Net 45' in payment_terms_label:
        return 45
    elif 'Net 60' in payment_terms_label:
        return 60
    else:
        return 30  # Default

def import_customers():
    """Import customers from CSV file"""
    csv_file = 'moralesproducedata/Contacts.csv'
    imported_count = 0
    skipped_count = 0
    error_count = 0

    print(f"🔄 Starting customer import from {csv_file}")
    print(f"📡 API endpoint: {API_BASE_URL}/customers")

    try:
        with open(csv_file, 'r', encoding='utf-8') as file:
            reader = csv.DictReader(file)

            for row_num, row in enumerate(reader, start=2):
                try:
                    # Skip if no business name
                    business_name = row.get('Company Name', '').strip()
                    if not business_name or business_name == 'Square Customer':
                        skipped_count += 1
                        continue

                    # Skip inactive customers
                    status = row.get('Status', '').strip()
                    if status.lower() == 'inactive':
                        print(f"⏭️  Skipping inactive customer: {business_name}")
                        skipped_count += 1
                        continue

                    # Parse customer data
                    customer_data = {
                        'customer_code': generate_customer_code(business_name),
                        'business_name': business_name,
                        'contact_person': row.get('Display Name', '').strip() or None,
                        'phone': clean_phone(row.get('Phone', '').strip()),
                        'email': row.get('EmailID', '').strip() or None,
                        'address': row.get('Billing Address', '').strip() or None,
                        'city': row.get('Billing City', '').strip() or None,
                        'state': row.get('Billing State', '').strip() or None,
                        'zip_code': row.get('Billing Code', '').strip() or None,
                        'credit_limit': float(row.get('Credit Limit', 0) or 0),
                        'payment_terms': parse_payment_terms(row.get('Payment Terms Label', '')),
                        'requires_delivery': True,  # Default to true for produce business
                        'preferred_delivery_time': None,
                        'notes': row.get('Notes', '').strip() or None
                    }

                    # Make API call to create customer
                    response = requests.post(
                        f"{API_BASE_URL}/customers",
                        json=customer_data,
                        headers={'Content-Type': 'application/json'}
                    )

                    if response.status_code == 200:
                        imported_count += 1
                        print(f"✅ Imported: {business_name} (Code: {customer_data['customer_code']})")
                    else:
                        error_count += 1
                        print(f"❌ Error importing {business_name}: {response.status_code} - {response.text}")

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
    print(f"\n📊 Import Summary:")
    print(f"✅ Successfully imported: {imported_count} customers")
    print(f"⏭️  Skipped: {skipped_count} customers")
    print(f"❌ Errors: {error_count} customers")
    print(f"📋 Total processed: {imported_count + skipped_count + error_count}")

    if imported_count > 0:
        print(f"\n🎉 Customer import completed! You can now view your customers in JARVIS Ultimate.")

if __name__ == "__main__":
    import_customers()