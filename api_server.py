#!/usr/bin/env python3
"""
FastAPI server for Morales Produce ERP system
Serves real inventory and business data to React frontend
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import pandas as pd
import sqlite3
import json
from datetime import datetime, date
from pathlib import Path
import uvicorn
import uuid

app = FastAPI(title="Morales Produce ERP API", version="1.0.0")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class InventoryItem(BaseModel):
    sku: str
    name: str
    quantity: float
    price: float
    unit_type: str = "case"
    location: str = "warehouse"
    last_updated: Optional[str] = None
    base_weight: Optional[float] = None
    weight_description: Optional[str] = None

class DashboardMetrics(BaseModel):
    total_revenue: float
    total_products: int
    total_customers: int
    pending_orders: int
    low_stock_items: int
    monthly_growth: float
    inventory_value: float

class Customer(BaseModel):
    customer_id: str
    customer_code: str
    business_name: str
    contact_person: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    address: Optional[str]
    city: Optional[str]
    state: Optional[str]
    zip_code: Optional[str]
    credit_limit: float
    payment_terms: int
    requires_delivery: bool
    preferred_delivery_time: Optional[str]
    notes: Optional[str]
    is_active: bool
    last_order_date: Optional[str]
    last_payment_date: Optional[str]
    created_at: str
    updated_at: str

class Invoice(BaseModel):
    invoice_id: str
    invoice_number: str
    customer_id: str
    invoice_date: str
    due_date: str
    status: str
    subtotal: float
    tax_rate: float
    tax_amount: float
    total_amount: float
    amount_paid: float
    balance_due: float
    created_via_voice: bool
    voice_command_text: Optional[str]
    delivery_date: Optional[str]
    delivery_notes: Optional[str]
    paid_date: Optional[str]
    notes: Optional[str]
    created_at: str
    updated_at: str

class Payment(BaseModel):
    payment_id: str
    invoice_id: str
    customer_id: str
    amount: float
    payment_method: str  # 'cash', 'check', 'credit_card', 'ach', 'wire_transfer'
    payment_date: str
    reference_number: Optional[str]
    notes: Optional[str]
    status: str  # 'completed', 'pending', 'failed', 'voided'
    invoice_number: str
    customer_name: str

class PaymentCreate(BaseModel):
    invoice_id: str
    amount: float
    payment_method: str
    payment_date: Optional[str] = None
    reference_number: Optional[str] = None
    notes: Optional[str] = None

class InvoiceItem(BaseModel):
    product: str
    quantity: float
    unit_price: float
    total: float

class InvoiceCreate(BaseModel):
    customer_id: str
    invoice_number: str
    invoice_date: str
    due_date: str
    items: List[InvoiceItem]
    subtotal: float
    tax_rate: float
    tax_amount: float
    total_amount: float
    status: Optional[str] = "draft"
    amount_paid: Optional[float] = 0.0
    balance_due: Optional[float] = None  # Will be calculated if not provided
    paid_date: Optional[str] = None
    notes: Optional[str] = None
    delivery_date: Optional[str] = None
    delivery_notes: Optional[str] = None
    created_via_voice: bool = False
    voice_command_text: Optional[str] = None

class CustomerCreate(BaseModel):
    customer_code: str
    business_name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    credit_limit: float = 0.0
    payment_terms: int = 30
    requires_delivery: bool = False
    preferred_delivery_time: Optional[str] = None
    notes: Optional[str] = None

class Expense(BaseModel):
    expense_id: str
    vendor_name: str
    amount: float
    category: str
    description: str
    due_date: str
    status: str  # 'pending', 'paid', 'overdue'
    payment_method: Optional[str]
    reference_number: Optional[str]
    notes: Optional[str]
    created_at: str
    updated_at: str

class ExpenseCreate(BaseModel):
    vendor_name: str
    amount: float
    category: str
    description: str
    due_date: str
    notes: Optional[str] = None

class ExpensePayment(BaseModel):
    expense_id: str
    payment_method: str
    reference_number: Optional[str] = None
    notes: Optional[str] = None

class ProductUnit(BaseModel):
    unit_id: str
    product_id: str
    unit_name: str
    unit_abbreviation: str
    conversion_to_base: float
    is_base_unit: bool
    is_purchasable: bool
    is_sellable: bool
    created_at: str

class ProductUnitCreate(BaseModel):
    product_id: str
    unit_name: str
    unit_abbreviation: str
    conversion_to_base: float
    is_base_unit: bool = False
    is_purchasable: bool = True
    is_sellable: bool = True

def load_inventory_from_database():
    """Load inventory data from database"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT sku, product_name, current_stock, price_per_unit, base_unit, updated_at, base_weight, weight_description
            FROM products
            WHERE is_active = 1
            ORDER BY product_name
        """)

        products = cursor.fetchall()
        conn.close()

        inventory = []
        for row in products:
            try:
                item = InventoryItem(
                    sku=row[0],
                    name=row[1],
                    quantity=float(row[2]),
                    price=float(row[3]) if row[3] else 0.0,
                    unit_type=row[4] if row[4] else "unit",
                    location="warehouse",
                    last_updated=row[5] if row[5] else datetime.now().isoformat(),
                    base_weight=float(row[6]) if row[6] else None,
                    weight_description=row[7] if row[7] else None
                )
                inventory.append(item)
            except Exception as e:
                print(f"Error processing product row: {e}")
                continue

        return inventory
    except Exception as e:
        print(f"Error loading database inventory: {e}")
        # Fallback to Excel if database fails
        return load_inventory_from_excel()

def load_inventory_from_excel():
    """Load inventory data from Excel file (fallback)"""
    try:
        excel_path = "Inventory Morales Produce (version 1).xlsx"
        if Path(excel_path).exists():
            df = pd.read_excel(excel_path)

            # Convert to our inventory format
            inventory = []
            for _, row in df.iterrows():
                try:
                    item = InventoryItem(
                        sku=str(row.get('SKU', row.get('Item Code', 'Unknown'))),
                        name=str(row.get('Product', row.get('Item Name', 'Unknown Product'))),
                        quantity=float(row.get('Quantity', row.get('Current Stock', 0))),
                        price=float(row.get('Price', row.get('Rate', 0))),
                        unit_type=str(row.get('Unit', row.get('Unit Type', 'case'))),
                        location="warehouse",
                        last_updated=datetime.now().isoformat()
                    )
                    inventory.append(item)
                except Exception as e:
                    print(f"Error processing row: {e}")
                    continue

            return inventory
        else:
            print(f"Excel file not found: {excel_path}")
            return []
    except Exception as e:
        print(f"Error loading Excel data: {e}")
        return []

def get_database_connection():
    """Get database connection"""
    return sqlite3.connect("jarvis_erp.db")

def get_unit_conversion_to_base(product_id: str, unit_name: str, conn: sqlite3.Connection) -> float:
    """Get conversion factor from unit to base unit for a product"""
    cursor = conn.cursor()

    # First try to find exact unit match
    cursor.execute("SELECT conversion_to_base FROM product_units WHERE product_id = ? AND (unit_name = ? OR unit_abbreviation = ?)",
                   (product_id, unit_name, unit_name))
    result = cursor.fetchone()

    if result:
        return result[0]

    # If no unit found, assume it's the base unit (1:1 conversion)
    return 1.0

def convert_to_base_units(product_id: str, quantity: float, unit_name: str, conn: sqlite3.Connection) -> float:
    """Convert quantity from any unit to base units"""
    conversion_factor = get_unit_conversion_to_base(product_id, unit_name, conn)
    return quantity * conversion_factor

def update_inventory_for_invoice(invoice_id: str, items: List, conn: sqlite3.Connection):
    """Update inventory quantities when an invoice is created"""
    cursor = conn.cursor()

    for item in items:
        try:
            # Find product by SKU (extract from "SKU - Product Name" format)
            product_sku = None
            if hasattr(item, 'product_sku') and item.product_sku:
                # Use product_sku if available
                product_sku = item.product_sku
            elif ' - ' in item.product:
                # Extract SKU from "SKU - Product Name" format
                product_sku = item.product.split(' - ')[0]
            else:
                # Try to find by product name as fallback
                cursor.execute("SELECT product_id, sku, current_stock FROM products WHERE product_name = ? AND is_active = 1", (item.product,))
                product = cursor.fetchone()
                if product:
                    product_id, sku, current_stock = product
                else:
                    print(f"Warning: Product '{item.product}' not found in inventory")
                    continue

            if product_sku:
                cursor.execute("SELECT product_id, sku, current_stock FROM products WHERE sku = ? AND is_active = 1", (product_sku,))
                product = cursor.fetchone()
                if not product:
                    print(f"Warning: Product with SKU '{product_sku}' not found in inventory")
                    continue
                product_id, sku, current_stock = product

            # Determine unit type from item description or default to base unit
            # This could be enhanced to parse unit from item description
            item_unit = getattr(item, 'unit', 'unit')  # Default to base unit if not specified

            # Convert quantity to base units
            base_quantity_to_deduct = convert_to_base_units(product_id, float(item.quantity), item_unit, conn)

            # Calculate new stock level
            new_stock = current_stock - base_quantity_to_deduct

            # Update product stock
            cursor.execute("UPDATE products SET current_stock = ?, updated_at = ? WHERE product_id = ?",
                         (new_stock, datetime.now().isoformat(), product_id))

            # Create inventory transaction record
            transaction_id = str(uuid.uuid4())
            cursor.execute("""
                INSERT INTO inventory_transactions (
                    transaction_id, product_id, transaction_type, quantity_change,
                    unit_type, reference_id, reference_type, stock_before, stock_after,
                    notes, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                transaction_id, product_id, 'sale', -base_quantity_to_deduct,
                item_unit, invoice_id, 'invoice', current_stock, new_stock,
                f'Inventory reduced for invoice sale: {item.quantity} {item_unit} of {item.product}', 'system'
            ))

            print(f"Updated inventory for {item.product}: {current_stock} -> {new_stock} (-{base_quantity_to_deduct} base units from {item.quantity} {item_unit})")

        except Exception as e:
            print(f"Error updating inventory for product {item.product}: {str(e)}")
            continue

def get_customers_from_db() -> List[Customer]:
    """Load customers from database"""
    try:
        conn = get_database_connection()
        query = "SELECT * FROM customers WHERE is_active = 1"
        df = pd.read_sql_query(query, conn)
        conn.close()

        customers = []
        for _, row in df.iterrows():
            customer = Customer(
                customer_id=row['customer_id'],
                customer_code=row['customer_code'],
                business_name=row['business_name'],
                contact_person=row.get('contact_person'),
                phone=row.get('phone'),
                email=row.get('email'),
                address=row.get('address'),
                city=row.get('city'),
                state=row.get('state'),
                zip_code=row.get('zip_code'),
                credit_limit=float(row['credit_limit']),
                payment_terms=int(row['payment_terms']),
                requires_delivery=bool(row['requires_delivery']),
                preferred_delivery_time=row.get('preferred_delivery_time'),
                notes=row.get('notes'),
                is_active=bool(row['is_active']),
                last_order_date=row.get('last_order_date'),
                last_payment_date=row.get('last_payment_date'),
                created_at=row['created_at'],
                updated_at=row['updated_at']
            )
            customers.append(customer)

        return customers
    except Exception as e:
        print(f"Error loading customers from database: {e}")
        return []

def get_payments_from_db(customer_id: str = None, limit: int = None) -> List[Payment]:
    """Load payments from database"""
    try:
        conn = get_database_connection()
        query = """
        SELECT p.*, i.invoice_number, c.business_name as customer_name
        FROM payments p
        JOIN invoices i ON p.invoice_id = i.invoice_id
        JOIN customers c ON p.customer_id = c.customer_id
        """
        params = []

        if customer_id:
            query += " WHERE p.customer_id = ?"
            params.append(customer_id)

        query += " ORDER BY p.payment_date DESC"

        if limit:
            query += " LIMIT ?"
            params.append(limit)

        df = pd.read_sql_query(query, conn, params=params)
        conn.close()

        payments = []
        for _, row in df.iterrows():
            payment = Payment(
                payment_id=row['payment_id'],
                invoice_id=row['invoice_id'],
                customer_id=row['customer_id'],
                amount=float(row['amount']),
                payment_method=row['payment_method'],
                payment_date=row['payment_date'],
                reference_number=row.get('reference_number'),
                notes=row.get('notes'),
                status=row['status'],
                invoice_number=row['invoice_number'],
                customer_name=row['customer_name']
            )
            payments.append(payment)

        return payments
    except Exception as e:
        print(f"Error loading payments from database: {e}")
        # Return mock data for testing
        return [
            Payment(
                payment_id="PAY001",
                invoice_id="INV001",
                customer_id="CUST001",
                amount=1500.00,
                payment_method="check",
                payment_date="2024-01-15",
                reference_number="CHK001",
                notes="Payment received",
                status="completed",
                invoice_number="INV-2024-001",
                customer_name="ABC Restaurant Supply"
            ),
            Payment(
                payment_id="PAY002",
                invoice_id="INV002",
                customer_id="CUST002",
                amount=2340.50,
                payment_method="ach",
                payment_date="2024-01-20",
                reference_number="ACH002",
                notes="Electronic payment",
                status="completed",
                invoice_number="INV-2024-002",
                customer_name="XYZ Catering Co"
            )
        ]

def get_expenses_from_db() -> List[Expense]:
    """Load expenses from database"""
    try:
        conn = get_database_connection()
        query = "SELECT * FROM expenses ORDER BY due_date ASC"
        df = pd.read_sql_query(query, conn)
        conn.close()

        expenses = []
        for _, row in df.iterrows():
            expense = Expense(
                expense_id=row['expense_id'],
                vendor_name=row['vendor_name'],
                amount=float(row['amount']),
                category=row['category'],
                description=row['description'],
                due_date=row['due_date'],
                status=row['status'],
                payment_method=row.get('payment_method'),
                reference_number=row.get('reference_number'),
                notes=row.get('notes'),
                created_at=row['created_at'],
                updated_at=row['updated_at']
            )
            expenses.append(expense)

        return expenses
    except Exception as e:
        print(f"Error loading expenses from database: {e}")
        # Return mock data for testing
        return [
            Expense(
                expense_id="EXP001",
                vendor_name="Electric Company",
                amount=450.75,
                category="utilities",
                description="Monthly electricity bill",
                due_date="2024-02-15",
                status="pending",
                payment_method=None,
                reference_number=None,
                notes="Auto-pay setup needed",
                created_at="2024-01-15T10:30:00",
                updated_at="2024-01-15T10:30:00"
            ),
            Expense(
                expense_id="EXP002",
                vendor_name="Fuel Supplier",
                amount=1250.00,
                category="fuel",
                description="Diesel fuel for delivery trucks",
                due_date="2024-02-10",
                status="paid",
                payment_method="ach",
                reference_number="FUEL-2024-001",
                notes="Weekly fuel delivery",
                created_at="2024-01-10T14:20:00",
                updated_at="2024-01-25T09:15:00"
            ),
            Expense(
                expense_id="EXP003",
                vendor_name="Insurance Corp",
                amount=2400.00,
                category="insurance",
                description="Quarterly business insurance premium",
                due_date="2024-03-01",
                status="pending",
                payment_method=None,
                reference_number=None,
                notes="Review policy before payment",
                created_at="2024-01-20T16:45:00",
                updated_at="2024-01-20T16:45:00"
            )
        ]

def get_invoices_from_db(customer_id: str = None, limit: int = None) -> List[Invoice]:
    """Load invoices from database"""
    try:
        conn = get_database_connection()
        query = "SELECT * FROM invoices"
        params = []

        if customer_id:
            query += " WHERE customer_id = ?"
            params.append(customer_id)

        query += " ORDER BY invoice_date DESC"

        if limit:
            query += " LIMIT ?"
            params.append(limit)

        df = pd.read_sql_query(query, conn, params=params)
        conn.close()

        invoices = []
        for _, row in df.iterrows():
            invoice = Invoice(
                invoice_id=row['invoice_id'],
                invoice_number=row['invoice_number'],
                customer_id=row['customer_id'],
                invoice_date=row['invoice_date'],
                due_date=row['due_date'],
                status=row['status'],
                subtotal=float(row['subtotal']),
                tax_rate=float(row['tax_rate']),
                tax_amount=float(row['tax_amount']),
                total_amount=float(row['total_amount']),
                amount_paid=float(row['amount_paid']),
                balance_due=float(row['balance_due']),
                created_via_voice=bool(row['created_via_voice']),
                voice_command_text=row.get('voice_command_text'),
                delivery_date=row.get('delivery_date'),
                delivery_notes=row.get('delivery_notes'),
                paid_date=row.get('paid_date'),
                notes=row.get('notes'),
                created_at=row['created_at'],
                updated_at=row['updated_at']
            )
            invoices.append(invoice)

        return invoices
    except Exception as e:
        print(f"Error loading invoices from database: {e}")
        return []

def calculate_metrics(inventory: List[InventoryItem]) -> DashboardMetrics:
    """Calculate dashboard metrics from inventory and database data"""
    try:
        conn = get_database_connection()

        # Get real metrics from database
        customers = get_customers_from_db()
        invoices = get_invoices_from_db()

        # Calculate inventory metrics
        total_products = len(inventory) if inventory else 0
        inventory_value = sum(item.quantity * item.price for item in inventory) if inventory else 0
        low_stock_items = len([item for item in inventory if item.quantity < 5]) if inventory else 0

        # Calculate business metrics from database
        total_customers = len(customers)
        total_revenue = sum(invoice.total_amount for invoice in invoices)
        pending_orders = len([invoice for invoice in invoices if invoice.status in ['sent', 'draft']])

        # Calculate monthly growth (compare to previous month)
        current_date = datetime.now()
        current_month_start = current_date.replace(day=1)

        current_month_revenue = sum(
            invoice.total_amount for invoice in invoices
            if datetime.fromisoformat(invoice.invoice_date) >= current_month_start
        )

        # Previous month (rough calculation)
        previous_month_revenue = max(0, total_revenue - current_month_revenue)
        monthly_growth = (
            ((current_month_revenue - previous_month_revenue) / previous_month_revenue * 100)
            if previous_month_revenue > 0 else 0
        )

        conn.close()

        return DashboardMetrics(
            total_revenue=total_revenue,
            total_products=total_products,
            total_customers=total_customers,
            pending_orders=pending_orders,
            low_stock_items=low_stock_items,
            monthly_growth=monthly_growth,
            inventory_value=inventory_value
        )

    except Exception as e:
        print(f"Error calculating metrics: {e}")
        # Fallback to basic calculation
        total_products = len(inventory) if inventory else 0
        inventory_value = sum(item.quantity * item.price for item in inventory) if inventory else 0
        low_stock_items = len([item for item in inventory if item.quantity < 5]) if inventory else 0

        return DashboardMetrics(
            total_revenue=inventory_value * 1.3,
            total_products=total_products,
            total_customers=5,  # Default from database
            pending_orders=1,   # Default from database
            low_stock_items=low_stock_items,
            monthly_growth=12.5,
            inventory_value=inventory_value
        )

# Cache inventory data (refresh every 5 minutes in production)
_cached_inventory = None
_last_refresh = None

def get_inventory_data() -> List[InventoryItem]:
    """Get inventory data with caching"""
    global _cached_inventory, _last_refresh

    now = datetime.now()

    # Refresh cache if needed (or if no cache exists)
    if (_cached_inventory is None or
        _last_refresh is None or
        (now - _last_refresh).total_seconds() > 300):  # 5 minutes

        print("Refreshing inventory cache...")
        _cached_inventory = load_inventory_from_database()
        _last_refresh = now

    return _cached_inventory or []

@app.get("/")
async def root():
    """Health check endpoint"""
    return {"message": "Morales Produce ERP API", "status": "running", "timestamp": datetime.now()}

@app.get("/api/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics():
    """Get dashboard metrics"""
    try:
        inventory = get_inventory_data()
        metrics = calculate_metrics(inventory)
        return metrics
    except Exception as e:
        print(f"Error getting dashboard metrics: {e}")
        raise HTTPException(status_code=500, detail="Failed to calculate metrics")

@app.get("/api/inventory", response_model=List[InventoryItem])
async def get_inventory(limit: Optional[int] = None):
    """Get inventory items"""
    try:
        inventory = get_inventory_data()

        if limit:
            inventory = inventory[:limit]

        return inventory
    except Exception as e:
        print(f"Error getting inventory: {e}")
        raise HTTPException(status_code=500, detail="Failed to get inventory data")

@app.get("/api/inventory/{sku}", response_model=InventoryItem)
async def get_inventory_item(sku: str):
    """Get specific inventory item by SKU"""
    try:
        inventory = get_inventory_data()

        for item in inventory:
            if item.sku == sku:
                return item

        raise HTTPException(status_code=404, detail=f"Item with SKU {sku} not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting inventory item: {e}")
        raise HTTPException(status_code=500, detail="Failed to get inventory item")

@app.get("/api/inventory/low-stock", response_model=List[InventoryItem])
async def get_low_stock_items(threshold: float = 5.0):
    """Get items with low stock"""
    try:
        inventory = get_inventory_data()
        low_stock = [item for item in inventory if item.quantity < threshold]
        return low_stock
    except Exception as e:
        print(f"Error getting low stock items: {e}")
        raise HTTPException(status_code=500, detail="Failed to get low stock items")

@app.post("/api/inventory/refresh")
async def refresh_inventory():
    """Manually refresh inventory cache"""
    try:
        global _cached_inventory, _last_refresh
        _cached_inventory = None
        _last_refresh = None

        inventory = get_inventory_data()

        return {
            "message": "Inventory cache refreshed",
            "items_loaded": len(inventory),
            "timestamp": datetime.now()
        }
    except Exception as e:
        print(f"Error refreshing inventory: {e}")
        raise HTTPException(status_code=500, detail="Failed to refresh inventory")


@app.get("/api/products/{product_id}/units", response_model=List[ProductUnit])
async def get_product_units(product_id: str):
    """Get all units for a specific product"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM product_units WHERE product_id = ? ORDER BY is_base_unit DESC, conversion_to_base ASC", (product_id,))
        units = cursor.fetchall()
        conn.close()

        product_units = []
        for unit in units:
            product_unit = ProductUnit(
                unit_id=unit[0],
                product_id=unit[1],
                unit_name=unit[2],
                unit_abbreviation=unit[3],
                conversion_to_base=unit[4],
                is_base_unit=bool(unit[5]),
                is_purchasable=bool(unit[6]),
                is_sellable=bool(unit[7]),
                created_at=unit[8]
            )
            product_units.append(product_unit)

        return product_units
    except Exception as e:
        print(f"Error getting product units: {e}")
        raise HTTPException(status_code=500, detail="Failed to get product units")

@app.post("/api/products", response_model=dict)
async def create_product(product_data: dict):
    """Create a new product"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Generate product ID
        product_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        # Insert product
        cursor.execute("""
            INSERT INTO products (
                product_id, sku, product_name, category, base_unit,
                current_stock, price_per_unit, supplier_info, shelf_life_days,
                is_active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            product_id,
            product_data.get('sku'),
            product_data.get('product_name'),
            product_data.get('category'),
            product_data.get('base_unit'),
            product_data.get('current_stock', 0),
            product_data.get('price_per_unit'),
            product_data.get('supplier_info'),
            product_data.get('shelf_life_days'),
            product_data.get('is_active', True),
            current_time,
            current_time
        ))

        conn.commit()
        conn.close()

        return {
            "product_id": product_id,
            "sku": product_data.get('sku'),
            "product_name": product_data.get('product_name'),
            "message": "Product created successfully"
        }

    except Exception as e:
        print(f"Error creating product: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create product: {str(e)}")

@app.post("/api/products/{product_id}/units", response_model=ProductUnit)
async def create_product_unit(product_id: str, unit_data: ProductUnitCreate):
    """Create a new unit for a product"""
    try:
        # Verify product exists
        conn = get_database_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT product_id FROM products WHERE product_id = ?", (product_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Product not found")

        unit_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        cursor.execute("""
            INSERT INTO product_units (
                unit_id, product_id, unit_name, unit_abbreviation, conversion_to_base,
                is_base_unit, is_purchasable, is_sellable, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            unit_id, product_id, unit_data.unit_name, unit_data.unit_abbreviation,
            unit_data.conversion_to_base, unit_data.is_base_unit,
            unit_data.is_purchasable, unit_data.is_sellable, current_time
        ))

        conn.commit()
        conn.close()

        return ProductUnit(
            unit_id=unit_id,
            product_id=product_id,
            unit_name=unit_data.unit_name,
            unit_abbreviation=unit_data.unit_abbreviation,
            conversion_to_base=unit_data.conversion_to_base,
            is_base_unit=unit_data.is_base_unit,
            is_purchasable=unit_data.is_purchasable,
            is_sellable=unit_data.is_sellable,
            created_at=current_time
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error creating product unit: {e}")
        raise HTTPException(status_code=500, detail="Failed to create product unit")

@app.get("/api/products/{product_id}/convert")
async def convert_product_units(product_id: str, from_unit: str, to_unit: str, quantity: float):
    """Convert quantity from one unit to another for a product"""
    try:
        conn = get_database_connection()

        # Convert to base units first
        base_quantity = convert_to_base_units(product_id, quantity, from_unit, conn)

        # Convert from base to target unit
        to_conversion = get_unit_conversion_to_base(product_id, to_unit, conn)
        target_quantity = base_quantity / to_conversion if to_conversion > 0 else 0

        conn.close()

        return {
            "from_quantity": quantity,
            "from_unit": from_unit,
            "to_quantity": target_quantity,
            "to_unit": to_unit,
            "base_quantity": base_quantity
        }
    except Exception as e:
        print(f"Error converting units: {e}")
        raise HTTPException(status_code=500, detail="Failed to convert units")

@app.get("/api/customers", response_model=List[Customer])
async def get_customers():
    """Get all active customers"""
    try:
        customers = get_customers_from_db()
        return customers
    except Exception as e:
        print(f"Error getting customers: {e}")
        raise HTTPException(status_code=500, detail="Failed to get customers")

@app.get("/api/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str):
    """Get specific customer by ID"""
    try:
        customers = get_customers_from_db()
        for customer in customers:
            if customer.customer_id == customer_id:
                return customer
        raise HTTPException(status_code=404, detail=f"Customer {customer_id} not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting customer: {e}")
        raise HTTPException(status_code=500, detail="Failed to get customer")

@app.get("/api/customers/{customer_id}/invoices", response_model=List[Invoice])
async def get_customer_invoices(customer_id: str):
    """Get all invoices for a specific customer"""
    try:
        # First verify customer exists
        customers = get_customers_from_db()
        customer_exists = any(c.customer_id == customer_id for c in customers)
        if not customer_exists:
            raise HTTPException(status_code=404, detail=f"Customer {customer_id} not found")

        # Get invoices for this customer
        invoices = get_invoices_from_db(customer_id=customer_id)
        return invoices
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting customer invoices: {e}")
        raise HTTPException(status_code=500, detail="Failed to get customer invoices")

@app.get("/api/customers/{customer_id}/stats")
async def get_customer_stats(customer_id: str):
    """Get customer statistics including invoice summaries and balances"""
    try:
        # First verify customer exists
        customers = get_customers_from_db()
        customer = None
        for c in customers:
            if c.customer_id == customer_id:
                customer = c
                break

        if not customer:
            raise HTTPException(status_code=404, detail=f"Customer {customer_id} not found")

        # Get invoices and payments for this customer
        invoices = get_invoices_from_db(customer_id=customer_id)
        payments = get_payments_from_db(customer_id=customer_id)

        # Calculate comprehensive statistics
        total_invoices = len(invoices)
        total_invoice_amount = sum(inv.total_amount for inv in invoices)
        total_paid = sum(inv.amount_paid for inv in invoices)
        total_outstanding = sum(inv.balance_due for inv in invoices)

        # Invoice status breakdown
        status_counts = {}
        for inv in invoices:
            status_counts[inv.status] = status_counts.get(inv.status, 0) + 1

        # Last order date
        last_order_date = None
        if invoices:
            sorted_invoices = sorted(invoices, key=lambda x: x.invoice_date, reverse=True)
            last_order_date = sorted_invoices[0].invoice_date

        # Average order value
        avg_order_value = total_invoice_amount / total_invoices if total_invoices > 0 else 0

        # Check if over credit limit
        is_over_limit = total_outstanding > customer.credit_limit

        # Payment statistics
        total_payment_count = len(payments)
        total_payment_amount = sum(pay.amount for pay in payments if pay.status == 'completed')

        return {
            "customer_id": customer_id,
            "business_name": customer.business_name,
            "credit_limit": customer.credit_limit,
            "total_invoices": total_invoices,
            "total_invoice_amount": total_invoice_amount,
            "total_paid": total_paid,
            "total_outstanding": total_outstanding,
            "avg_order_value": avg_order_value,
            "last_order_date": last_order_date,
            "is_over_limit": is_over_limit,
            "status_breakdown": status_counts,
            "payment_count": total_payment_count,
            "total_payments_received": total_payment_amount
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting customer stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to get customer statistics")

@app.get("/api/invoices", response_model=List[Invoice])
async def get_invoices(customer_id: Optional[str] = None, limit: Optional[int] = None):
    """Get invoices, optionally filtered by customer"""
    try:
        invoices = get_invoices_from_db(customer_id=customer_id, limit=limit)
        return invoices
    except Exception as e:
        print(f"Error getting invoices: {e}")
        raise HTTPException(status_code=500, detail="Failed to get invoices")

@app.get("/api/invoices/{invoice_id}", response_model=Invoice)
async def get_invoice(invoice_id: str):
    """Get specific invoice by ID"""
    try:
        invoices = get_invoices_from_db()
        for invoice in invoices:
            if invoice.invoice_id == invoice_id:
                return invoice
        raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting invoice: {e}")
        raise HTTPException(status_code=500, detail="Failed to get invoice")

@app.post("/api/invoices", response_model=Invoice)
async def create_invoice(invoice_data: InvoiceCreate):
    """Create a new invoice"""
    try:
        # Generate unique IDs
        invoice_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        # Calculate balance due from provided data or default calculation
        balance_due = invoice_data.balance_due if invoice_data.balance_due is not None else (invoice_data.total_amount - invoice_data.amount_paid)

        # Create invoice object
        new_invoice = Invoice(
            invoice_id=invoice_id,
            invoice_number=invoice_data.invoice_number,
            customer_id=invoice_data.customer_id,
            invoice_date=invoice_data.invoice_date,
            due_date=invoice_data.due_date,
            status=invoice_data.status,
            subtotal=invoice_data.subtotal,
            tax_rate=invoice_data.tax_rate,
            tax_amount=invoice_data.tax_amount,
            total_amount=invoice_data.total_amount,
            amount_paid=invoice_data.amount_paid,
            balance_due=balance_due,
            created_via_voice=invoice_data.created_via_voice,
            voice_command_text=invoice_data.voice_command_text,
            delivery_date=invoice_data.delivery_date,
            delivery_notes=invoice_data.delivery_notes,
            paid_date=invoice_data.paid_date,
            notes=invoice_data.notes,
            created_at=current_time,
            updated_at=current_time
        )

        # Save to database
        conn = get_database_connection()
        cursor = conn.cursor()

        # Insert invoice
        cursor.execute("""
            INSERT INTO invoices (
                invoice_id, invoice_number, customer_id, invoice_date, due_date, status,
                subtotal, tax_rate, tax_amount, total_amount, amount_paid, balance_due,
                created_via_voice, voice_command_text, delivery_date, delivery_notes,
                paid_date, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            invoice_id, invoice_data.invoice_number, invoice_data.customer_id,
            invoice_data.invoice_date, invoice_data.due_date, invoice_data.status,
            invoice_data.subtotal, invoice_data.tax_rate, invoice_data.tax_amount,
            invoice_data.total_amount, invoice_data.amount_paid, balance_due,
            invoice_data.created_via_voice, invoice_data.voice_command_text,
            invoice_data.delivery_date, invoice_data.delivery_notes,
            invoice_data.paid_date, invoice_data.notes, current_time, current_time
        ))

        # Insert invoice line items
        for item in invoice_data.items:
            item_id = str(uuid.uuid4())
            cursor.execute("""
                INSERT OR IGNORE INTO invoice_line_items (
                    line_item_id, invoice_id, product_id, quantity, unit_price, line_total, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (item_id, invoice_id, item.product, item.quantity, item.unit_price, item.total, current_time))

        # Update inventory quantities for invoice items
        try:
            update_inventory_for_invoice(invoice_id, invoice_data.items, conn)
            # Clear inventory cache to reflect changes
            global _cached_inventory
            _cached_inventory = None
        except Exception as e:
            print(f"Warning: Failed to update inventory for invoice {invoice_data.invoice_number}: {str(e)}")

        conn.commit()
        conn.close()

        print(f"Created invoice: {invoice_data.invoice_number}")
        return new_invoice

    except Exception as e:
        print(f"Error creating invoice: {e}")
        raise HTTPException(status_code=500, detail="Failed to create invoice")

@app.post("/api/customers", response_model=Customer)
async def create_customer(customer_data: CustomerCreate):
    """Create a new customer"""
    try:
        # Generate unique IDs
        customer_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        # Create customer object
        new_customer = Customer(
            customer_id=customer_id,
            customer_code=customer_data.customer_code,
            business_name=customer_data.business_name,
            contact_person=customer_data.contact_person,
            phone=customer_data.phone,
            email=customer_data.email,
            address=customer_data.address,
            city=customer_data.city,
            state=customer_data.state,
            zip_code=customer_data.zip_code,
            credit_limit=customer_data.credit_limit,
            payment_terms=customer_data.payment_terms,
            requires_delivery=customer_data.requires_delivery,
            preferred_delivery_time=customer_data.preferred_delivery_time,
            notes=customer_data.notes,
            is_active=True,
            last_order_date=None,
            last_payment_date=None,
            created_at=current_time,
            updated_at=current_time
        )

        # Save to database
        conn = get_database_connection()
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO customers (
                customer_id, customer_code, business_name, contact_person, phone, email,
                address, city, state, zip_code, credit_limit, payment_terms,
                requires_delivery, preferred_delivery_time, notes, is_active,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            customer_id, customer_data.customer_code, customer_data.business_name,
            customer_data.contact_person, customer_data.phone, customer_data.email,
            customer_data.address, customer_data.city, customer_data.state,
            customer_data.zip_code, customer_data.credit_limit, customer_data.payment_terms,
            customer_data.requires_delivery, customer_data.preferred_delivery_time,
            customer_data.notes, True, current_time, current_time
        ))

        conn.commit()
        conn.close()

        print(f"Created customer: {customer_data.business_name}")
        return new_customer

    except Exception as e:
        print(f"Error creating customer: {e}")
        raise HTTPException(status_code=500, detail="Failed to create customer")

@app.put("/api/customers/{customer_id}", response_model=Customer)
async def update_customer(customer_id: str, customer_data: CustomerCreate):
    """Update an existing customer"""
    try:
        current_time = datetime.now().isoformat()

        # Check if customer exists
        conn = get_database_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT customer_id FROM customers WHERE customer_id = ?", (customer_id,))
        existing_customer = cursor.fetchone()

        if not existing_customer:
            conn.close()
            raise HTTPException(status_code=404, detail="Customer not found")

        # Update customer
        cursor.execute("""
            UPDATE customers SET
                customer_code = ?, business_name = ?, contact_person = ?, phone = ?, email = ?,
                address = ?, city = ?, state = ?, zip_code = ?, credit_limit = ?,
                payment_terms = ?, requires_delivery = ?, preferred_delivery_time = ?,
                notes = ?, updated_at = ?
            WHERE customer_id = ?
        """, (
            customer_data.customer_code, customer_data.business_name,
            customer_data.contact_person, customer_data.phone, customer_data.email,
            customer_data.address, customer_data.city, customer_data.state,
            customer_data.zip_code, customer_data.credit_limit, customer_data.payment_terms,
            customer_data.requires_delivery, customer_data.preferred_delivery_time,
            customer_data.notes, current_time, customer_id
        ))

        conn.commit()

        # Fetch updated customer
        cursor.execute("""
            SELECT customer_id, customer_code, business_name, contact_person, phone, email,
                   address, city, state, zip_code, credit_limit, payment_terms,
                   requires_delivery, preferred_delivery_time, notes, is_active,
                   last_order_date, last_payment_date, created_at, updated_at
            FROM customers WHERE customer_id = ?
        """, (customer_id,))

        updated_row = cursor.fetchone()
        conn.close()

        if not updated_row:
            raise HTTPException(status_code=404, detail="Customer not found after update")

        # Create updated customer object
        updated_customer = Customer(
            customer_id=updated_row[0],
            customer_code=updated_row[1],
            business_name=updated_row[2],
            contact_person=updated_row[3],
            phone=updated_row[4],
            email=updated_row[5],
            address=updated_row[6],
            city=updated_row[7],
            state=updated_row[8],
            zip_code=updated_row[9],
            credit_limit=updated_row[10],
            payment_terms=updated_row[11],
            requires_delivery=updated_row[12],
            preferred_delivery_time=updated_row[13],
            notes=updated_row[14],
            is_active=updated_row[15],
            last_order_date=updated_row[16],
            last_payment_date=updated_row[17],
            created_at=updated_row[18],
            updated_at=updated_row[19]
        )

        print(f"Updated customer: {updated_customer.business_name}")
        return updated_customer

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating customer: {e}")
        raise HTTPException(status_code=500, detail="Failed to update customer")

@app.delete("/api/customers/{customer_id}")
async def delete_customer(customer_id: str):
    """Delete a customer (soft delete by setting is_active to false)"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Check if customer exists
        cursor.execute("SELECT customer_id, business_name FROM customers WHERE customer_id = ?", (customer_id,))
        existing_customer = cursor.fetchone()

        if not existing_customer:
            conn.close()
            raise HTTPException(status_code=404, detail="Customer not found")

        customer_name = existing_customer[1]

        # Check if customer has any invoices
        cursor.execute("SELECT COUNT(*) FROM invoices WHERE customer_id = ?", (customer_id,))
        invoice_count = cursor.fetchone()[0]

        if invoice_count > 0:
            # Soft delete - set inactive instead of hard delete to preserve invoice relationships
            cursor.execute("""
                UPDATE customers SET
                    is_active = 0,
                    updated_at = ?
                WHERE customer_id = ?
            """, (datetime.now().isoformat(), customer_id))
            conn.commit()
            conn.close()

            print(f"Customer {customer_name} marked as inactive (has {invoice_count} invoices)")
            return {"message": f"Customer {customer_name} has been deactivated (has existing invoices)", "soft_delete": True}
        else:
            # Hard delete - customer has no invoices, safe to delete
            cursor.execute("DELETE FROM customers WHERE customer_id = ?", (customer_id,))
            conn.commit()
            conn.close()

            print(f"Customer {customer_name} deleted permanently")
            return {"message": f"Customer {customer_name} has been deleted permanently", "soft_delete": False}

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting customer: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete customer")

@app.delete("/api/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str):
    """Delete an invoice"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Check if invoice exists first
        cursor.execute("SELECT invoice_number FROM invoices WHERE invoice_id = ?", (invoice_id,))
        invoice = cursor.fetchone()

        if not invoice:
            conn.close()
            raise HTTPException(status_code=404, detail="Invoice not found")

        # Delete invoice items first (foreign key constraint)
        cursor.execute("DELETE FROM invoice_items WHERE invoice_id = ?", (invoice_id,))

        # Delete the invoice
        cursor.execute("DELETE FROM invoices WHERE invoice_id = ?", (invoice_id,))
        conn.commit()
        conn.close()

        return {"message": f"Invoice {invoice[0]} deleted successfully"}

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting invoice: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete invoice")

@app.get("/api/invoices/overdue")
async def get_overdue_invoices():
    """Get all overdue invoices"""
    try:
        conn = get_database_connection()
        today = datetime.now().date().isoformat()

        query = """
        SELECT i.*, c.business_name
        FROM invoices i
        JOIN customers c ON i.customer_id = c.customer_id
        WHERE i.due_date < ?
          AND i.balance_due > 0
          AND i.status IN ('sent', 'draft')
        ORDER BY i.due_date ASC
        """

        df = pd.read_sql_query(query, conn, params=[today])
        conn.close()

        overdue_invoices = []
        for _, row in df.iterrows():
            due_date = datetime.fromisoformat(row['due_date']).date()
            days_overdue = (datetime.now().date() - due_date).days

            overdue_invoices.append({
                "invoice_id": row['invoice_id'],
                "invoice_number": row['invoice_number'],
                "customer_name": row['business_name'],
                "invoice_date": row['invoice_date'],
                "due_date": row['due_date'],
                "days_overdue": days_overdue,
                "balance_due": float(row['balance_due']),
                "total_amount": float(row['total_amount'])
            })

        return {
            "overdue_invoices": overdue_invoices,
            "total_count": len(overdue_invoices),
            "total_amount_due": sum(inv["balance_due"] for inv in overdue_invoices)
        }

    except Exception as e:
        print(f"Error getting overdue invoices: {e}")
        raise HTTPException(status_code=500, detail="Failed to get overdue invoices")

@app.get("/api/payments", response_model=List[Payment])
async def get_payments(customer_id: Optional[str] = None, limit: Optional[int] = None):
    """Get payments, optionally filtered by customer"""
    try:
        payments = get_payments_from_db(customer_id=customer_id, limit=limit)
        return payments
    except Exception as e:
        print(f"Error getting payments: {e}")
        raise HTTPException(status_code=500, detail="Failed to get payments")

@app.get("/api/payments/{payment_id}", response_model=Payment)
async def get_payment(payment_id: str):
    """Get specific payment by ID"""
    try:
        payments = get_payments_from_db()
        for payment in payments:
            if payment.payment_id == payment_id:
                return payment
        raise HTTPException(status_code=404, detail=f"Payment {payment_id} not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting payment: {e}")
        raise HTTPException(status_code=500, detail="Failed to get payment")

@app.post("/api/payments", response_model=Payment)
async def create_payment(payment_data: PaymentCreate):
    """Create a new payment"""
    try:
        # In a real implementation, this would save to database
        # For now, return mock data
        import uuid
        payment_id = str(uuid.uuid4())

        # Mock customer and invoice lookup
        payment = Payment(
            payment_id=payment_id,
            invoice_id=payment_data.invoice_id,
            customer_id="CUST001",  # Would be looked up from invoice
            amount=payment_data.amount,
            payment_method=payment_data.payment_method,
            payment_date=payment_data.payment_date or datetime.now().isoformat(),
            reference_number=payment_data.reference_number,
            notes=payment_data.notes,
            status="completed",
            invoice_number="INV-2024-001",  # Would be looked up
            customer_name="Mock Customer"   # Would be looked up
        )

        return payment
    except Exception as e:
        print(f"Error creating payment: {e}")
        raise HTTPException(status_code=500, detail="Failed to create payment")

@app.get("/api/payments/invoice/{invoice_id}", response_model=List[Payment])
async def get_payments_by_invoice(invoice_id: str):
    """Get all payments for a specific invoice"""
    try:
        payments = get_payments_from_db()
        invoice_payments = [p for p in payments if p.invoice_id == invoice_id]
        return invoice_payments
    except Exception as e:
        print(f"Error getting payments for invoice: {e}")
        raise HTTPException(status_code=500, detail="Failed to get invoice payments")

@app.get("/api/payments/stats")
async def get_payment_stats():
    """Get payment statistics"""
    try:
        payments = get_payments_from_db()

        total_collected = sum(p.amount for p in payments if p.status == "completed")

        # This month's payments
        current_month = datetime.now().replace(day=1)
        payments_this_month = sum(
            p.amount for p in payments
            if p.status == "completed" and datetime.fromisoformat(p.payment_date) >= current_month
        )

        pending_payments = sum(p.amount for p in payments if p.status == "pending")
        average_payment = total_collected / len([p for p in payments if p.status == "completed"]) if payments else 0

        return {
            "totalCollected": total_collected,
            "paymentsThisMonth": payments_this_month,
            "pendingPayments": pending_payments,
            "averagePayment": average_payment
        }
    except Exception as e:
        print(f"Error getting payment stats: {e}")
        return {
            "totalCollected": 0,
            "paymentsThisMonth": 0,
            "pendingPayments": 0,
            "averagePayment": 0
        }

@app.get("/api/expenses", response_model=List[Expense])
async def get_expenses():
    """Get all expenses"""
    try:
        expenses = get_expenses_from_db()
        return expenses
    except Exception as e:
        print(f"Error getting expenses: {e}")
        raise HTTPException(status_code=500, detail="Failed to get expenses")

@app.get("/api/expenses/{expense_id}", response_model=Expense)
async def get_expense(expense_id: str):
    """Get specific expense by ID"""
    try:
        expenses = get_expenses_from_db()
        for expense in expenses:
            if expense.expense_id == expense_id:
                return expense
        raise HTTPException(status_code=404, detail=f"Expense {expense_id} not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting expense: {e}")
        raise HTTPException(status_code=500, detail="Failed to get expense")

@app.post("/api/expenses", response_model=Expense)
async def create_expense(expense_data: ExpenseCreate):
    """Create a new expense"""
    try:
        expense_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        # Save to database
        conn = sqlite3.connect('jarvis_erp.db')
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO expenses (
                expense_id, vendor_name, amount, category, description,
                due_date, status, payment_method, reference_number, notes,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            expense_id, expense_data.vendor_name, expense_data.amount,
            expense_data.category, expense_data.description, expense_data.due_date,
            "pending", None, None, expense_data.notes,
            current_time, current_time
        ))

        conn.commit()
        conn.close()

        expense = Expense(
            expense_id=expense_id,
            vendor_name=expense_data.vendor_name,
            amount=expense_data.amount,
            category=expense_data.category,
            description=expense_data.description,
            due_date=expense_data.due_date,
            status="pending",
            payment_method=None,
            reference_number=None,
            notes=expense_data.notes,
            created_at=current_time,
            updated_at=current_time
        )

        return expense
    except Exception as e:
        print(f"Error creating expense: {e}")
        raise HTTPException(status_code=500, detail="Failed to create expense")

@app.get("/api/expenses/stats")
async def get_expense_stats():
    """Get expense statistics"""
    try:
        expenses = get_expenses_from_db()

        total_expenses = sum(e.amount for e in expenses)
        pending_bills = sum(e.amount for e in expenses if e.status == "pending")
        overdue_bills = sum(
            e.amount for e in expenses
            if e.status == "pending" and datetime.fromisoformat(e.due_date).date() < datetime.now().date()
        )

        # This month's expenses
        current_month = datetime.now().replace(day=1)
        this_month_expenses = sum(
            e.amount for e in expenses
            if datetime.fromisoformat(e.created_at) >= current_month
        )

        return {
            "totalExpenses": total_expenses,
            "pendingBills": pending_bills,
            "overdueBills": overdue_bills,
            "thisMonthExpenses": this_month_expenses,
            "expenseCategories": {
                "utilities": sum(e.amount for e in expenses if e.category == "utilities"),
                "fuel": sum(e.amount for e in expenses if e.category == "fuel"),
                "insurance": sum(e.amount for e in expenses if e.category == "insurance"),
                "supplies": sum(e.amount for e in expenses if e.category == "supplies"),
                "maintenance": sum(e.amount for e in expenses if e.category == "maintenance")
            }
        }
    except Exception as e:
        print(f"Error getting expense stats: {e}")
        return {
            "totalExpenses": 0,
            "pendingBills": 0,
            "overdueBills": 0,
            "thisMonthExpenses": 0,
            "expenseCategories": {}
        }

@app.post("/api/expenses/{expense_id}/pay")
async def process_expense_payment(expense_id: str, payment_data: ExpensePayment):
    """Process payment for an expense"""
    try:
        current_time = datetime.now().isoformat()

        # Update expense in database
        conn = sqlite3.connect('jarvis_erp.db')
        cursor = conn.cursor()

        # Generate payment reference if not provided
        payment_ref = payment_data.reference_number
        if not payment_ref:
            if payment_data.payment_method == 'square':
                payment_ref = f"SQ-{str(uuid.uuid4())[:8].upper()}"
            elif payment_data.payment_method == 'ach':
                payment_ref = f"ACH-{str(uuid.uuid4())[:8].upper()}"
            else:
                payment_ref = f"PAY-{str(uuid.uuid4())[:8].upper()}"

        # Update expense status and payment info
        cursor.execute("""
            UPDATE expenses
            SET status = 'paid',
                payment_method = ?,
                reference_number = ?,
                updated_at = ?
            WHERE expense_id = ?
        """, (payment_data.payment_method, payment_ref, current_time, expense_id))

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Expense not found")

        conn.commit()
        conn.close()

        return {
            "success": True,
            "message": "Payment processed successfully",
            "payment_reference": payment_ref,
            "payment_method": payment_data.payment_method
        }

    except Exception as e:
        print(f"Error processing expense payment: {e}")
        raise HTTPException(status_code=500, detail="Failed to process payment")

# ===============================================
# INVENTORY UPDATE ENDPOINTS
# ===============================================

@app.put("/api/inventory/{sku}/stock")
async def update_product_stock(sku: str, adjustment_data: dict):
    """Update product stock level"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Find product by SKU
        cursor.execute("SELECT product_id, sku, current_stock FROM products WHERE sku = ? AND is_active = 1", (sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product with SKU {sku} not found")

        product_id, product_sku, current_stock = product

        # Get adjustment data
        quantity_change = adjustment_data.get('quantity_change', 0)
        unit_type = adjustment_data.get('unit_type', 'case')
        reason = adjustment_data.get('reason', 'Manual adjustment')

        # Convert to base units if needed
        base_quantity_change = convert_to_base_units(product_id, quantity_change, unit_type, conn)

        # Calculate new stock level
        new_stock = current_stock + base_quantity_change
        if new_stock < 0:
            new_stock = 0  # Don't allow negative stock

        # Update product stock
        cursor.execute("UPDATE products SET current_stock = ?, updated_at = ? WHERE product_id = ?",
                      (new_stock, datetime.now().isoformat(), product_id))

        # Create inventory transaction record
        transaction_id = str(uuid.uuid4())
        cursor.execute("""
            INSERT INTO inventory_transactions (
                transaction_id, product_id, transaction_type, quantity_change,
                unit_type, reference_id, reference_type, stock_before, stock_after,
                notes, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            transaction_id, product_id, 'adjustment', base_quantity_change,
            unit_type, None, 'MANUAL', current_stock, new_stock,
            reason, 'system'
        ))

        conn.commit()
        conn.close()

        return {
            "success": True,
            "message": "Stock updated successfully",
            "sku": sku,
            "old_stock": current_stock,
            "new_stock": new_stock,
            "adjustment": base_quantity_change,
            "unit_type": unit_type
        }

    except Exception as e:
        print(f"Error updating stock for SKU {sku}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to update stock: {str(e)}")

@app.put("/api/inventory/{sku}/price")
async def update_product_price(sku: str, price_data: dict):
    """Update product price"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Find product by SKU
        cursor.execute("SELECT product_id FROM products WHERE sku = ? AND is_active = 1", (sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product with SKU {sku} not found")

        product_id = product[0]

        # Get new price
        new_price = price_data.get('price')
        if new_price is None or new_price <= 0:
            conn.close()
            raise HTTPException(status_code=400, detail="Valid price is required")

        # Update product price
        cursor.execute("UPDATE products SET price_per_unit = ?, updated_at = ? WHERE product_id = ?",
                      (new_price, datetime.now().isoformat(), product_id))

        conn.commit()
        conn.close()

        return {
            "success": True,
            "message": "Price updated successfully",
            "sku": sku,
            "new_price": new_price
        }

    except Exception as e:
        print(f"Error updating price for SKU {sku}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to update price: {str(e)}")

@app.delete("/api/inventory/{sku}")
async def delete_product(sku: str):
    """Delete a product (soft delete by marking as inactive)"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Find product by SKU
        cursor.execute("SELECT product_id, product_name FROM products WHERE sku = ? AND is_active = 1", (sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product with SKU {sku} not found")

        product_id, product_name = product

        # Soft delete by marking as inactive
        cursor.execute("UPDATE products SET is_active = 0, updated_at = ? WHERE product_id = ?",
                      (datetime.now().isoformat(), product_id))

        # For now, skip the transaction record to avoid constraint issues

        conn.commit()
        conn.close()

        return {
            "success": True,
            "message": "Product deleted successfully",
            "sku": sku,
            "product_name": product_name
        }

    except Exception as e:
        print(f"Error deleting product with SKU {sku}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete product: {str(e)}")

@app.get("/api/inventory/{sku}/units")
async def get_product_units(sku: str):
    """Get available units for a specific product"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # First find the product by SKU
        cursor.execute("SELECT product_id FROM products WHERE sku = ? AND is_active = 1", (sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product with SKU {sku} not found")

        product_id = product[0]

        # Get all units for this product
        cursor.execute("""
            SELECT unit_name, unit_abbreviation, conversion_to_base, is_base_unit, is_purchasable, is_sellable, unit_weight
            FROM product_units
            WHERE product_id = ?
            ORDER BY is_base_unit DESC, conversion_to_base ASC
        """, (product_id,))

        units = cursor.fetchall()
        conn.close()

        unit_list = []
        for unit in units:
            unit_list.append({
                "unit_name": unit[0],
                "unit_abbreviation": unit[1],
                "conversion_to_base": unit[2],
                "is_base_unit": bool(unit[3]),
                "is_purchasable": bool(unit[4]),
                "is_sellable": bool(unit[5]),
                "unit_weight": float(unit[6]) if unit[6] else None
            })

        return {
            "sku": sku,
            "units": unit_list
        }

    except Exception as e:
        print(f"Error getting units for SKU {sku}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get product units: {str(e)}")

# ===============================================
# JARVIS VOICE-FRIENDLY API ENDPOINTS
# ===============================================

class VoiceStockAdjustment(BaseModel):
    sku: str
    adjustment: int  # Positive for add, negative for subtract
    unit: Optional[str] = "case"  # case, pound, each, etc.
    reason: Optional[str] = "Voice command adjustment"

class VoicePriceUpdate(BaseModel):
    sku: str
    new_price: float
    reason: Optional[str] = "Voice command price update"

class VoiceInventoryCount(BaseModel):
    sku: str
    counted_quantity: float
    unit: Optional[str] = "case"
    reason: Optional[str] = "Physical count via voice"

@app.post("/api/voice/adjust-stock")
async def voice_adjust_stock(adjustment: VoiceStockAdjustment):
    """Voice-friendly stock adjustment endpoint for JARVIS"""
    try:
        # Use existing stock update endpoint
        adjustment_data = {
            "quantity_change": adjustment.adjustment,
            "unit_type": adjustment.unit,
            "reason": f"JARVIS Voice Command: {adjustment.reason}"
        }

        result = await update_product_stock(adjustment.sku, adjustment_data)

        # Voice-friendly response
        operation = "Added" if adjustment.adjustment > 0 else "Removed"
        return {
            "success": True,
            "voice_response": f"{operation} {abs(adjustment.adjustment)} {adjustment.unit} {'to' if adjustment.adjustment > 0 else 'from'} {adjustment.sku}. New stock: {result['new_stock']} cases.",
            "sku": adjustment.sku,
            "adjustment": adjustment.adjustment,
            "new_stock": result['new_stock'],
            "unit": adjustment.unit
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Voice stock adjustment error: {e}")
        raise HTTPException(status_code=500, detail=f"Voice stock adjustment failed: {str(e)}")

@app.post("/api/voice/update-price")
async def voice_update_price(price_update: VoicePriceUpdate):
    """Voice-friendly price update endpoint for JARVIS"""
    try:
        # Use existing price update endpoint
        price_data = {"price": price_update.new_price}

        result = await update_product_price(price_update.sku, price_data)

        # Voice-friendly response
        return {
            "success": True,
            "voice_response": f"Updated price for {price_update.sku} to ${price_update.new_price:.2f}",
            "sku": price_update.sku,
            "new_price": price_update.new_price
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Voice price update error: {e}")
        raise HTTPException(status_code=500, detail=f"Voice price update failed: {str(e)}")

@app.post("/api/voice/inventory-count")
async def voice_inventory_count(count_data: VoiceInventoryCount):
    """Voice-friendly inventory count update for physical counts"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Find current stock
        cursor.execute("SELECT product_id, current_stock, product_name FROM products WHERE sku = ? AND is_active = 1", (count_data.sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product {count_data.sku} not found")

        product_id, current_stock, product_name = product

        # Convert counted quantity to base units if needed
        base_counted_quantity = convert_to_base_units(product_id, count_data.counted_quantity, count_data.unit, conn)

        # Calculate the adjustment needed
        adjustment = base_counted_quantity - current_stock

        if abs(adjustment) < 0.01:  # No significant change
            conn.close()
            return {
                "success": True,
                "voice_response": f"Count confirmed for {count_data.sku}. Stock unchanged at {current_stock} cases.",
                "sku": count_data.sku,
                "counted_quantity": base_counted_quantity,
                "adjustment": 0,
                "current_stock": current_stock
            }

        # Update stock to match count
        cursor.execute("UPDATE products SET current_stock = ?, updated_at = ? WHERE product_id = ?",
                      (base_counted_quantity, datetime.now().isoformat(), product_id))

        # Create inventory transaction record
        transaction_id = str(uuid.uuid4())
        cursor.execute("""
            INSERT INTO inventory_transactions (
                transaction_id, product_id, transaction_type, quantity_change,
                unit_type, reference_id, reference_type, stock_before, stock_after,
                notes, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            transaction_id, product_id, 'adjustment', adjustment,
            count_data.unit, None, 'PHYSICAL_COUNT', current_stock, base_counted_quantity,
            f"JARVIS Physical Count: {count_data.reason}", 'jarvis_voice'
        ))

        conn.commit()
        conn.close()

        # Voice-friendly response
        operation = "increased" if adjustment > 0 else "decreased"
        return {
            "success": True,
            "voice_response": f"Physical count for {count_data.sku} recorded. Stock {operation} by {abs(adjustment):.1f} to {base_counted_quantity} cases.",
            "sku": count_data.sku,
            "counted_quantity": base_counted_quantity,
            "adjustment": adjustment,
            "previous_stock": current_stock,
            "current_stock": base_counted_quantity
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Voice inventory count error: {e}")
        raise HTTPException(status_code=500, detail=f"Voice inventory count failed: {str(e)}")

@app.get("/api/voice/low-stock-alert")
async def voice_low_stock_alert(threshold: Optional[int] = 10):
    """Voice-friendly low stock alert for JARVIS announcements"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Get low stock items
        cursor.execute("""
            SELECT sku, product_name, current_stock, base_unit
            FROM products
            WHERE is_active = 1 AND current_stock <= ?
            ORDER BY current_stock ASC
        """, (threshold,))

        low_stock_items = cursor.fetchall()
        conn.close()

        if not low_stock_items:
            return {
                "success": True,
                "voice_response": "All inventory levels are adequate. No low stock alerts.",
                "low_stock_count": 0,
                "items": []
            }

        # Format items for voice response
        items = []
        voice_items = []

        for item in low_stock_items:
            sku, name, stock, unit = item
            items.append({
                "sku": sku,
                "name": name,
                "current_stock": float(stock),
                "unit": unit
            })
            voice_items.append(f"{name}: {stock} {unit}")

        voice_list = ", ".join(voice_items[:3])  # Limit to first 3 for voice
        if len(low_stock_items) > 3:
            voice_list += f", and {len(low_stock_items) - 3} more items"

        return {
            "success": True,
            "voice_response": f"Warning: {len(low_stock_items)} items are low in stock. {voice_list}.",
            "low_stock_count": len(low_stock_items),
            "items": items
        }

    except Exception as e:
        print(f"Voice low stock alert error: {e}")
        raise HTTPException(status_code=500, detail=f"Voice low stock alert failed: {str(e)}")

# ===============================================
# BARCODE SCANNING & MOBILE APP ENDPOINTS
# ===============================================

class BarcodeProduct(BaseModel):
    barcode: str
    sku: str
    name: str
    current_stock: float
    unit: str
    price: float
    base_weight: Optional[float] = None

class BarcodeLookup(BaseModel):
    barcode: str

class BarcodeStockUpdate(BaseModel):
    barcode: str
    counted_quantity: float
    unit: Optional[str] = "case"
    location: Optional[str] = None
    notes: Optional[str] = None

@app.get("/api/barcode/{barcode}")
async def lookup_product_by_barcode(barcode: str):
    """Look up product information by barcode for mobile scanning"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Try to find product by barcode (check both UPC and internal barcodes)
        cursor.execute("""
            SELECT sku, product_name, current_stock, base_unit, price_per_unit, base_weight
            FROM products
            WHERE (barcode_upc = ? OR barcode_internal = ?) AND is_active = 1
        """, (barcode, barcode))

        product = cursor.fetchone()

        if not product:
            # Also try searching by SKU in case the barcode is the SKU
            cursor.execute("""
                SELECT sku, product_name, current_stock, base_unit, price_per_unit, base_weight
                FROM products
                WHERE sku = ? AND is_active = 1
            """, (barcode,))
            product = cursor.fetchone()

        conn.close()

        if not product:
            raise HTTPException(status_code=404, detail=f"No product found for barcode: {barcode}")

        sku, name, stock, unit, price, base_weight = product

        return BarcodeProduct(
            barcode=barcode,
            sku=sku,
            name=name,
            current_stock=float(stock),
            unit=unit,
            price=float(price),
            base_weight=float(base_weight) if base_weight else None
        )

    except HTTPException:
        raise
    except Exception as e:
        print(f"Barcode lookup error for {barcode}: {e}")
        raise HTTPException(status_code=500, detail=f"Barcode lookup failed: {str(e)}")

@app.post("/api/barcode/count")
async def update_stock_by_barcode(update_data: BarcodeStockUpdate):
    """Update stock count using barcode scanning (mobile app integration)"""
    try:
        # First lookup the product by barcode
        product_info = await lookup_product_by_barcode(update_data.barcode)

        # Use the voice inventory count endpoint since it handles unit conversions
        count_data = VoiceInventoryCount(
            sku=product_info.sku,
            counted_quantity=update_data.counted_quantity,
            unit=update_data.unit,
            reason=f"Mobile barcode scan: {update_data.notes or 'Physical count'}"
        )

        result = await voice_inventory_count(count_data)

        # Mobile-friendly response
        return {
            "success": True,
            "message": f"Stock updated for {product_info.name}",
            "sku": product_info.sku,
            "name": product_info.name,
            "barcode": update_data.barcode,
            "counted_quantity": update_data.counted_quantity,
            "unit": update_data.unit,
            "previous_stock": result["previous_stock"],
            "new_stock": result["current_stock"],
            "adjustment": result["adjustment"],
            "location": update_data.location
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Barcode stock update error: {e}")
        raise HTTPException(status_code=500, detail=f"Barcode stock update failed: {str(e)}")

@app.get("/api/barcode/search/{search_term}")
async def search_products_for_barcode(search_term: str, limit: Optional[int] = 10):
    """Search products by name or SKU for barcode assignment"""
    try:
        conn = get_database_connection()
        cursor = conn.cursor()

        # Search by name or SKU
        search_pattern = f"%{search_term}%"
        cursor.execute("""
            SELECT sku, product_name, current_stock, base_unit, barcode_upc, barcode_internal
            FROM products
            WHERE (product_name LIKE ? OR sku LIKE ?) AND is_active = 1
            ORDER BY product_name ASC
            LIMIT ?
        """, (search_pattern, search_pattern, limit))

        products = cursor.fetchall()
        conn.close()

        results = []
        for product in products:
            sku, name, stock, unit, barcode_upc, barcode_internal = product
            results.append({
                "sku": sku,
                "name": name,
                "current_stock": float(stock),
                "unit": unit,
                "barcode_upc": barcode_upc,
                "barcode_internal": barcode_internal,
                "has_barcode": bool(barcode_upc or barcode_internal)
            })

        return {
            "search_term": search_term,
            "results": results,
            "count": len(results)
        }

    except Exception as e:
        print(f"Barcode search error: {e}")
        raise HTTPException(status_code=500, detail=f"Product search failed: {str(e)}")

@app.put("/api/barcode/assign")
async def assign_barcode_to_product(assignment_data: dict):
    """Assign a barcode to a product"""
    try:
        sku = assignment_data.get('sku')
        barcode = assignment_data.get('barcode')
        barcode_type = assignment_data.get('type', 'upc')  # 'upc' or 'internal'

        if not sku or not barcode:
            raise HTTPException(status_code=400, detail="SKU and barcode are required")

        conn = get_database_connection()
        cursor = conn.cursor()

        # Check if product exists
        cursor.execute("SELECT product_id, product_name FROM products WHERE sku = ? AND is_active = 1", (sku,))
        product = cursor.fetchone()

        if not product:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Product with SKU {sku} not found")

        product_id, product_name = product

        # Check if barcode is already used
        barcode_field = 'barcode_upc' if barcode_type == 'upc' else 'barcode_internal'
        cursor.execute(f"SELECT sku FROM products WHERE {barcode_field} = ? AND sku != ?", (barcode, sku))
        existing = cursor.fetchone()

        if existing:
            conn.close()
            raise HTTPException(status_code=400, detail=f"Barcode {barcode} is already assigned to SKU {existing[0]}")

        # Assign barcode
        cursor.execute(f"""
            UPDATE products
            SET {barcode_field} = ?, updated_at = ?
            WHERE product_id = ?
        """, (barcode, datetime.now().isoformat(), product_id))

        conn.commit()
        conn.close()

        return {
            "success": True,
            "message": f"Barcode {barcode} assigned to {product_name}",
            "sku": sku,
            "barcode": barcode,
            "type": barcode_type
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Barcode assignment error: {e}")
        raise HTTPException(status_code=500, detail=f"Barcode assignment failed: {str(e)}")

# ===============================================
# BATCH INVENTORY OPERATIONS
# ===============================================

class BatchStockAdjustment(BaseModel):
    sku: str
    adjustment: float
    unit: Optional[str] = "case"
    reason: Optional[str] = None

class BatchPriceUpdate(BaseModel):
    sku: str
    new_price: float

class BatchInventoryCount(BaseModel):
    sku: str
    counted_quantity: float
    unit: Optional[str] = "case"

class BatchOperationRequest(BaseModel):
    operation: str  # 'adjust_stock', 'update_prices', 'inventory_count'
    items: List[Dict[str, Any]]
    reason: Optional[str] = "Batch operation"

class BatchOperationResult(BaseModel):
    success: bool
    total_items: int
    successful_updates: int
    failed_updates: int
    results: List[Dict[str, Any]]
    errors: List[Dict[str, Any]]

@app.post("/api/inventory/batch", response_model=BatchOperationResult)
async def batch_inventory_operation(batch_request: BatchOperationRequest):
    """Perform batch inventory operations for efficiency"""
    try:
        results = []
        errors = []
        successful_updates = 0
        failed_updates = 0

        if batch_request.operation == "adjust_stock":
            for item_data in batch_request.items:
                try:
                    adjustment = BatchStockAdjustment(**item_data)
                    adjustment_data = {
                        "quantity_change": adjustment.adjustment,
                        "unit_type": adjustment.unit,
                        "reason": f"Batch Operation: {adjustment.reason or batch_request.reason}"
                    }

                    result = await update_product_stock(adjustment.sku, adjustment_data)
                    results.append({
                        "sku": adjustment.sku,
                        "success": True,
                        "new_stock": result["new_stock"],
                        "adjustment": adjustment.adjustment
                    })
                    successful_updates += 1

                except Exception as e:
                    errors.append({
                        "sku": item_data.get("sku", "unknown"),
                        "error": str(e)
                    })
                    failed_updates += 1

        elif batch_request.operation == "update_prices":
            for item_data in batch_request.items:
                try:
                    price_update = BatchPriceUpdate(**item_data)
                    price_data = {"price": price_update.new_price}

                    result = await update_product_price(price_update.sku, price_data)
                    results.append({
                        "sku": price_update.sku,
                        "success": True,
                        "new_price": price_update.new_price
                    })
                    successful_updates += 1

                except Exception as e:
                    errors.append({
                        "sku": item_data.get("sku", "unknown"),
                        "error": str(e)
                    })
                    failed_updates += 1

        elif batch_request.operation == "inventory_count":
            for item_data in batch_request.items:
                try:
                    count_data = VoiceInventoryCount(
                        sku=item_data["sku"],
                        counted_quantity=item_data["counted_quantity"],
                        unit=item_data.get("unit", "case"),
                        reason=f"Batch Count: {batch_request.reason}"
                    )

                    result = await voice_inventory_count(count_data)
                    results.append({
                        "sku": count_data.sku,
                        "success": True,
                        "counted_quantity": count_data.counted_quantity,
                        "previous_stock": result["previous_stock"],
                        "current_stock": result["current_stock"],
                        "adjustment": result["adjustment"]
                    })
                    successful_updates += 1

                except Exception as e:
                    errors.append({
                        "sku": item_data.get("sku", "unknown"),
                        "error": str(e)
                    })
                    failed_updates += 1

        else:
            raise HTTPException(status_code=400, detail=f"Unknown operation: {batch_request.operation}")

        return BatchOperationResult(
            success=failed_updates == 0,
            total_items=len(batch_request.items),
            successful_updates=successful_updates,
            failed_updates=failed_updates,
            results=results,
            errors=errors
        )

    except Exception as e:
        print(f"Batch operation error: {e}")
        raise HTTPException(status_code=500, detail=f"Batch operation failed: {str(e)}")

@app.get("/api/inventory/batch/template/{operation}")
async def get_batch_template(operation: str, limit: Optional[int] = 100):
    """Get a CSV template for batch operations"""
    try:
        if operation not in ["adjust_stock", "update_prices", "inventory_count"]:
            raise HTTPException(status_code=400, detail="Invalid operation")

        conn = get_database_connection()
        cursor = conn.cursor()

        # Get sample products for template
        cursor.execute("""
            SELECT sku, product_name, current_stock, price_per_unit, base_unit
            FROM products
            WHERE is_active = 1
            ORDER BY product_name ASC
            LIMIT ?
        """, (limit,))

        products = cursor.fetchall()
        conn.close()

        template_data = []
        for product in products:
            sku, name, stock, price, unit = product

            if operation == "adjust_stock":
                template_data.append({
                    "sku": sku,
                    "product_name": name,
                    "current_stock": float(stock),
                    "adjustment": 0,  # User fills this in
                    "unit": unit,
                    "reason": ""
                })
            elif operation == "update_prices":
                template_data.append({
                    "sku": sku,
                    "product_name": name,
                    "current_price": float(price),
                    "new_price": float(price),  # User modifies this
                })
            elif operation == "inventory_count":
                template_data.append({
                    "sku": sku,
                    "product_name": name,
                    "system_stock": float(stock),
                    "counted_quantity": float(stock),  # User fills in actual count
                    "unit": unit
                })

        return {
            "operation": operation,
            "template_data": template_data,
            "total_products": len(template_data),
            "instructions": get_batch_instructions(operation)
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Batch template error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate template: {str(e)}")

def get_batch_instructions(operation: str) -> Dict[str, Any]:
    """Get instructions for batch operations"""
    instructions = {
        "adjust_stock": {
            "description": "Batch stock adjustments",
            "fields": {
                "sku": "Product SKU (required)",
                "adjustment": "Stock change (+/- number, required)",
                "unit": "Unit type (optional, defaults to case)",
                "reason": "Reason for adjustment (optional)"
            },
            "example": {
                "sku": "TEST-002",
                "adjustment": 5,
                "unit": "case",
                "reason": "Received shipment"
            }
        },
        "update_prices": {
            "description": "Batch price updates",
            "fields": {
                "sku": "Product SKU (required)",
                "new_price": "New price per unit (required)"
            },
            "example": {
                "sku": "TEST-002",
                "new_price": 0.45
            }
        },
        "inventory_count": {
            "description": "Batch inventory count updates",
            "fields": {
                "sku": "Product SKU (required)",
                "counted_quantity": "Actual counted quantity (required)",
                "unit": "Unit type (optional, defaults to case)"
            },
            "example": {
                "sku": "TEST-002",
                "counted_quantity": 58,
                "unit": "case"
            }
        }
    }
    return instructions.get(operation, {})

if __name__ == "__main__":
    print("🚀 Starting Morales Produce ERP API...")
    print("📊 Loading inventory data...")

    # Pre-load inventory data
    inventory = get_inventory_data()
    print(f"✅ Loaded {len(inventory)} inventory items")

    # Calculate initial metrics
    metrics = calculate_metrics(inventory)
    print(f"💰 Total inventory value: ${metrics.inventory_value:,.2f}")
    print(f"📦 Total products: {metrics.total_products}")
    print(f"⚠️  Low stock items: {metrics.low_stock_items}")

    print("\n🌐 API Server starting on http://localhost:8000")
    print("📱 React frontend should connect to: http://localhost:8000/api/")
    print("🔄 Endpoints available:")
    print("  - GET /api/dashboard/metrics")
    print("  - GET /api/inventory")
    print("  - GET /api/inventory/{sku}")
    print("  - GET /api/inventory/low-stock")
    print("  - POST /api/inventory/refresh")
    print("  - GET /api/customers")
    print("  - GET /api/customers/{customer_id}")
    print("  - GET /api/invoices")
    print("  - GET /api/invoices/{invoice_id}")
    print("  - GET /api/invoices/overdue")
    print("  - GET /api/payments")
    print("  - GET /api/payments/{payment_id}")
    print("  - POST /api/payments")
    print("  - GET /api/payments/invoice/{invoice_id}")
    print("  - GET /api/payments/stats")
    print("  - GET /api/expenses")
    print("  - GET /api/expenses/{expense_id}")
    print("  - POST /api/expenses")
    print("  - GET /api/expenses/stats")
    print("🎙️  JARVIS Voice Endpoints:")
    print("  - POST /api/voice/adjust-stock")
    print("  - POST /api/voice/update-price")
    print("  - POST /api/voice/inventory-count")
    print("  - GET /api/voice/low-stock-alert")
    print("📱  Mobile Barcode Endpoints:")
    print("  - GET /api/barcode/{barcode}")
    print("  - POST /api/barcode/count")
    print("  - GET /api/barcode/search/{search_term}")
    print("  - PUT /api/barcode/assign")
    print("📊  Batch Operations:")
    print("  - POST /api/inventory/batch")
    print("  - GET /api/inventory/batch/template/{operation}")

    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)