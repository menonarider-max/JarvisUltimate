-- ============================================
-- JARVIS PROJECT - Database Schema
-- Morales Produce ERP System
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CORE BUSINESS ENTITIES
-- ============================================

-- Companies/Customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_code VARCHAR(20) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),

    -- Address information
    billing_address_line1 VARCHAR(255),
    billing_address_line2 VARCHAR(255),
    billing_city VARCHAR(100),
    billing_state VARCHAR(50),
    billing_zip VARCHAR(20),

    shipping_address_line1 VARCHAR(255),
    shipping_address_line2 VARCHAR(255),
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(50),
    shipping_zip VARCHAR(20),

    -- Business terms
    payment_terms INTEGER DEFAULT 30, -- Net days
    credit_limit DECIMAL(15,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,

    -- Status and metadata
    status VARCHAR(20) DEFAULT 'active',
    customer_since DATE DEFAULT CURRENT_DATE,
    notes TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products/Inventory Items
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),

    -- Pricing
    cost_price DECIMAL(10,2) DEFAULT 0,
    sale_price DECIMAL(10,2) NOT NULL,
    wholesale_price DECIMAL(10,2),

    -- Inventory tracking
    current_stock DECIMAL(10,2) DEFAULT 0,
    minimum_stock DECIMAL(10,2) DEFAULT 0,
    maximum_stock DECIMAL(10,2) DEFAULT 0,
    reorder_point DECIMAL(10,2) DEFAULT 0,

    -- Square integration
    square_variation_id VARCHAR(255),
    square_item_id VARCHAR(255),

    -- Product specifications (for produce)
    unit_of_measure VARCHAR(20) DEFAULT 'case',
    weight_per_unit DECIMAL(10,2),
    case_pack INTEGER,

    -- Status and metadata
    status VARCHAR(20) DEFAULT 'active',
    is_perishable BOOLEAN DEFAULT TRUE,
    shelf_life_days INTEGER,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vendors/Suppliers
CREATE TABLE vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_code VARCHAR(20) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),

    -- Address
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip VARCHAR(20),

    -- Business terms
    payment_terms INTEGER DEFAULT 30,
    discount_terms VARCHAR(100),

    -- Vendor details
    tax_id VARCHAR(50),
    account_number VARCHAR(100),

    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- SALES & INVOICING
-- ============================================

-- Sales Invoices
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id),

    -- Invoice details
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,

    -- Amounts
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0,

    -- Status tracking
    status VARCHAR(20) DEFAULT 'draft', -- draft, sent, paid, overdue, void
    paid_amount DECIMAL(15,2) DEFAULT 0,
    balance_due DECIMAL(15,2) NOT NULL DEFAULT 0,

    -- Additional info
    po_number VARCHAR(100),
    terms TEXT,
    notes TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Invoice Line Items
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),

    -- Item details
    description VARCHAR(500),
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(5,2) DEFAULT 0,
    line_total DECIMAL(15,2) NOT NULL,

    -- Inventory impact
    inventory_reduced BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INVENTORY MANAGEMENT
-- ============================================

-- Inventory Transactions
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),

    -- Transaction details
    transaction_type VARCHAR(20) NOT NULL, -- purchase, sale, adjustment, transfer
    quantity_change DECIMAL(10,2) NOT NULL, -- positive for increase, negative for decrease
    unit_cost DECIMAL(10,2),

    -- Reference to source document
    reference_type VARCHAR(50), -- invoice, purchase_order, adjustment, etc.
    reference_id UUID,

    -- Additional info
    notes TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100)
);

-- Purchase Orders
CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_number VARCHAR(50) UNIQUE NOT NULL,
    vendor_id UUID NOT NULL REFERENCES vendors(id),

    -- PO details
    po_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_delivery_date DATE,

    -- Amounts
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0,

    -- Status
    status VARCHAR(20) DEFAULT 'pending', -- pending, ordered, received, cancelled

    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Purchase Order Items
CREATE TABLE purchase_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),

    -- Item details
    description VARCHAR(500),
    quantity_ordered DECIMAL(10,2) NOT NULL,
    quantity_received DECIMAL(10,2) DEFAULT 0,
    unit_cost DECIMAL(10,2) NOT NULL,
    line_total DECIMAL(15,2) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ACCOUNTING SYSTEM
-- ============================================

-- Chart of Accounts
CREATE TABLE chart_of_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_code VARCHAR(20) UNIQUE NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    account_type VARCHAR(50) NOT NULL, -- asset, liability, equity, income, expense
    account_subtype VARCHAR(50),
    parent_account_id UUID REFERENCES chart_of_accounts(id),

    -- Account properties
    is_active BOOLEAN DEFAULT TRUE,
    normal_balance VARCHAR(10) NOT NULL, -- debit, credit

    -- Current balance
    current_balance DECIMAL(15,2) DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- General Ledger Entries
CREATE TABLE journal_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entry_number VARCHAR(50) UNIQUE NOT NULL,
    entry_date DATE NOT NULL,

    -- Reference to source
    reference_type VARCHAR(50), -- invoice, payment, adjustment, etc.
    reference_id UUID,
    reference_number VARCHAR(100),

    description TEXT,
    total_debits DECIMAL(15,2) NOT NULL DEFAULT 0,
    total_credits DECIMAL(15,2) NOT NULL DEFAULT 0,

    -- Status and metadata
    status VARCHAR(20) DEFAULT 'posted', -- draft, posted, reversed
    created_by VARCHAR(100),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journal Entry Line Items
CREATE TABLE journal_entry_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES chart_of_accounts(id),

    description TEXT,
    debit_amount DECIMAL(15,2) DEFAULT 0,
    credit_amount DECIMAL(15,2) DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- PAYMENTS & BANKING
-- ============================================

-- Customer Payments
CREATE TABLE customer_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id),

    -- Payment details
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_amount DECIMAL(15,2) NOT NULL,
    payment_method VARCHAR(50), -- cash, check, ach, credit_card, etc.

    -- Check/Reference info
    check_number VARCHAR(50),
    reference_number VARCHAR(100),

    -- Bank info
    bank_account VARCHAR(100),

    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payment Applications (which invoices were paid)
CREATE TABLE payment_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES customer_payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id),

    applied_amount DECIMAL(15,2) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- SYSTEM & AI INTEGRATION
-- ============================================

-- AI Command History
CREATE TABLE ai_commands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    command_text TEXT NOT NULL,
    processed_command JSONB,

    -- Results
    action_taken VARCHAR(100),
    result_data JSONB,
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,

    -- Metadata
    user_id VARCHAR(100),
    processing_time_ms INTEGER,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System Settings
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(20) DEFAULT 'string',
    description TEXT,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Sessions (for multi-user support)
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(100) NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,

    -- Session details
    user_role VARCHAR(50) DEFAULT 'employee',
    permissions JSONB,

    -- Session tracking
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,

    -- Device info
    device_info JSONB,
    ip_address INET
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Customer indexes
CREATE INDEX idx_customers_company_name ON customers(company_name);
CREATE INDEX idx_customers_status ON customers(status);

-- Product indexes
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_status ON products(status);

-- Invoice indexes
CREATE INDEX idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX idx_invoices_invoice_date ON invoices(invoice_date);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);

-- Inventory indexes
CREATE INDEX idx_inventory_transactions_product_id ON inventory_transactions(product_id);
CREATE INDEX idx_inventory_transactions_created_at ON inventory_transactions(created_at);

-- Accounting indexes
CREATE INDEX idx_journal_entries_entry_date ON journal_entries(entry_date);
CREATE INDEX idx_journal_entry_lines_account_id ON journal_entry_lines(account_id);

-- ============================================
-- INITIAL DATA SETUP
-- ============================================

-- Default Chart of Accounts (Basic structure)
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance) VALUES
-- ASSETS
('1000', 'Cash', 'asset', 'debit'),
('1100', 'Accounts Receivable', 'asset', 'debit'),
('1200', 'Inventory', 'asset', 'debit'),
('1500', 'Equipment', 'asset', 'debit'),

-- LIABILITIES
('2000', 'Accounts Payable', 'liability', 'credit'),
('2100', 'Accrued Expenses', 'liability', 'credit'),
('2200', 'Sales Tax Payable', 'liability', 'credit'),

-- EQUITY
('3000', 'Owner Equity', 'equity', 'credit'),
('3100', 'Retained Earnings', 'equity', 'credit'),

-- INCOME
('4000', 'Sales Revenue', 'income', 'credit'),
('4100', 'Other Income', 'income', 'credit'),

-- EXPENSES
('5000', 'Cost of Goods Sold', 'expense', 'debit'),
('6000', 'Operating Expenses', 'expense', 'debit'),
('6100', 'Payroll Expenses', 'expense', 'debit'),
('6200', 'Utilities', 'expense', 'debit'),
('6300', 'Fuel & Transportation', 'expense', 'debit');

-- System Settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('company_name', 'Morales Produce Distribution', 'string', 'Company name for invoices and reports'),
('default_payment_terms', '30', 'integer', 'Default payment terms in days'),
('tax_rate', '0.0825', 'decimal', 'Default sales tax rate'),
('invoice_prefix', 'INV-', 'string', 'Prefix for invoice numbers'),
('po_prefix', 'PO-', 'string', 'Prefix for purchase order numbers');