#!/usr/bin/env python3
"""
Demo: Set up cucumber product with multiple units
Shows how the multi-unit inventory system works
"""
import requests
import json
import uuid
from datetime import datetime

API_BASE = 'http://localhost:8000/api'

def setup_cucumber_example():
    """Set up cucumber product with multiple unit types"""

    print("🥒 Setting up Cucumber Multi-Unit Example")
    print("=" * 50)

    # 1. First, let's create a cucumber product in the database
    product_id = str(uuid.uuid4())

    # Create product directly in database (since we don't have a product creation API yet)
    import sqlite3
    conn = sqlite3.connect('jarvis_erp.db')
    cursor = conn.cursor()

    # Insert cucumber product
    cursor.execute("""
        INSERT OR REPLACE INTO products (
            product_id, sku, product_name, category, base_unit,
            current_stock, price_per_unit, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        product_id, 'CUC-001', 'Cucumber', 'Produce', 'each',
        1100, 0.25, True  # 1100 individual cucumbers at $0.25 each
    ))

    conn.commit()
    conn.close()

    print(f"✅ Created cucumber product (ID: {product_id})")
    print(f"   - SKU: CUC-001")
    print(f"   - Base Unit: Each (individual)")
    print(f"   - Current Stock: 1100 individual cucumbers")

    # 2. Set up the different units
    units_to_create = [
        {
            "unit_name": "Individual",
            "unit_abbreviation": "ea",
            "conversion_to_base": 1.0,
            "is_base_unit": True,
            "is_purchasable": True,
            "is_sellable": True
        },
        {
            "unit_name": "Case",
            "unit_abbreviation": "case",
            "conversion_to_base": 55.0,  # 1 case = 55 individual cucumbers
            "is_base_unit": False,
            "is_purchasable": True,
            "is_sellable": True
        },
        {
            "unit_name": "Half Case",
            "unit_abbreviation": "1/2 case",
            "conversion_to_base": 27.5,  # 1 half case = 27.5 individual cucumbers
            "is_base_unit": False,
            "is_purchasable": True,
            "is_sellable": True
        }
    ]

    print("\n📦 Setting up units:")
    for unit in units_to_create:
        try:
            # Add product_id to the unit data
            unit_data = {**unit, "product_id": product_id}
            response = requests.post(f"{API_BASE}/products/{product_id}/units", json=unit_data)
            if response.status_code == 200:
                created_unit = response.json()
                print(f"   ✅ {unit['unit_name']} ({unit['unit_abbreviation']}) - converts {unit['conversion_to_base']} to base")
            else:
                print(f"   ❌ Failed to create {unit['unit_name']}: {response.text}")
        except Exception as e:
            print(f"   ❌ Error creating {unit['unit_name']}: {str(e)}")

    # 3. Test unit conversions
    print("\n🔄 Testing Unit Conversions:")
    conversions_to_test = [
        (2, "Case", "Individual"),      # 2 cases to individual
        (5, "Half Case", "Individual"), # 5 half cases to individual
        (110, "Individual", "Case"),    # 110 individual to cases
        (1, "Case", "Half Case"),       # 1 case to half cases
    ]

    for quantity, from_unit, to_unit in conversions_to_test:
        try:
            response = requests.get(f"{API_BASE}/products/{product_id}/convert", params={
                "from_unit": from_unit,
                "to_unit": to_unit,
                "quantity": quantity
            })
            if response.status_code == 200:
                result = response.json()
                print(f"   📊 {quantity} {from_unit} = {result['to_quantity']} {to_unit}")
            else:
                print(f"   ❌ Conversion failed: {response.text}")
        except Exception as e:
            print(f"   ❌ Conversion error: {str(e)}")

    # 4. Show current inventory status
    print(f"\n📋 Current Inventory Status:")
    print(f"   🥒 Total Stock: 1100 individual cucumbers")
    print(f"   📦 Available: {1100 / 55:.1f} full cases")
    print(f"   📦 Available: {1100 / 27.5:.1f} half cases")

    print("\n✨ Cucumber Multi-Unit System Setup Complete!")
    print(f"🔗 Product ID: {product_id}")
    print("\n💡 How it works:")
    print("   • All inventory is tracked in base units (individual count)")
    print("   • Orders can be placed in any unit (case, half-case, individual)")
    print("   • System automatically converts to base units for inventory tracking")
    print("   • Prevents overselling by tracking true available quantities")

    return product_id

def test_invoice_inventory_update(product_id):
    """Test how inventory updates when creating an invoice"""
    print("\n" + "=" * 50)
    print("🧾 Testing Invoice Inventory Update")
    print("=" * 50)

    # This would be integrated with your invoice system
    # For now, just show the concept

    sample_order = [
        {"product": "Cucumber", "quantity": 2, "unit": "Case", "unit_price": 13.75},      # 2 cases = 110 individual
        {"product": "Cucumber", "quantity": 1, "unit": "Half Case", "unit_price": 6.88}, # 1 half case = 27.5 individual
        {"product": "Cucumber", "quantity": 5, "unit": "Individual", "unit_price": 0.25}  # 5 individual = 5 individual
    ]

    total_deduction = 0
    print("📝 Sample Order:")
    for item in sample_order:
        # Calculate base units
        if item["unit"] == "Case":
            base_units = item["quantity"] * 55
        elif item["unit"] == "Half Case":
            base_units = item["quantity"] * 27.5
        else:
            base_units = item["quantity"]

        total_deduction += base_units
        print(f"   • {item['quantity']} {item['unit']} = {base_units} base units")

    print(f"\n📊 Inventory Impact:")
    print(f"   • Total to deduct: {total_deduction} individual cucumbers")
    print(f"   • New stock level: {1100 - total_deduction} individual cucumbers")
    print(f"   • Remaining cases: {(1100 - total_deduction) / 55:.1f}")

if __name__ == "__main__":
    product_id = setup_cucumber_example()
    test_invoice_inventory_update(product_id)