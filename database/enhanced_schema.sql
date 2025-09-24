-- ============================================
-- JARVIS PROJECT - Enhanced Enterprise Database Schema
-- Morales Produce ERP System - Enterprise Growth Ready
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";      -- For location/mapping features
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS "btree_gin";    -- For faster JSON queries

-- ============================================
-- MULTI-LOCATION & ORGANIZATIONAL STRUCTURE
-- ============================================

-- Business Entities (for multi-company support)
CREATE TABLE business_entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_code VARCHAR(10) UNIQUE NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    dba_name VARCHAR(255),
    entity_type VARCHAR(50) DEFAULT 'corporation', -- corporation, llc, partnership

    -- Legal information
    tax_id_number VARCHAR(50),
    registration_state VARCHAR(10),
    registration_number VARCHAR(100),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Locations (warehouses, stores, offices)
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES business_entities(id),
    location_code VARCHAR(20) UNIQUE NOT NULL,
    location_name VARCHAR(255) NOT NULL,
    location_type VARCHAR(50) NOT NULL, -- warehouse, store, office, processing

    -- Address with geolocation
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip VARCHAR(20),
    country VARCHAR(50) DEFAULT 'USA',
    coordinates POINT, -- PostGIS for mapping
    timezone VARCHAR(50) DEFAULT 'America/Denver',

    -- Operational details
    is_warehouse BOOLEAN DEFAULT FALSE,
    is_retail_location BOOLEAN DEFAULT FALSE,
    is_processing_facility BOOLEAN DEFAULT FALSE,
    square_location_id VARCHAR(255), -- For Square integration

    -- Contact information
    manager_name VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),

    -- Status and metadata
    is_active BOOLEAN DEFAULT TRUE,
    opened_date DATE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ENHANCED CUSTOMER MANAGEMENT
-- ============================================

-- Customer Categories/Classifications
CREATE TABLE customer_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_code VARCHAR(20) UNIQUE NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    description TEXT,

    -- Pricing and terms
    default_discount_percent DECIMAL(5,2) DEFAULT 0,
    default_payment_terms INTEGER DEFAULT 30,
    credit_limit_default DECIMAL(15,2) DEFAULT 0,

    -- Customer service
    priority_level INTEGER DEFAULT 1, -- 1=highest, 5=lowest

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Customers table
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES business_entities(id),
    customer_code VARCHAR(20) UNIQUE NOT NULL,
    customer_category_id UUID REFERENCES customer_categories(id),

    -- Basic information
    company_name VARCHAR(255) NOT NULL,
    dba_name VARCHAR(255),
    customer_type VARCHAR(50) DEFAULT 'business', -- business, individual

    -- Primary contact
    contact_person VARCHAR(255),
    contact_title VARCHAR(100),
    phone_primary VARCHAR(50),
    phone_secondary VARCHAR(50),
    email_primary VARCHAR(255),
    email_secondary VARCHAR(255),
    website VARCHAR(255),

    -- Business details
    business_type VARCHAR(100), -- restaurant, grocery, etc.
    cuisine_type VARCHAR(100),  -- for restaurants
    seating_capacity INTEGER,   -- for restaurants
    years_in_business INTEGER,

    -- Billing address
    billing_address_line1 VARCHAR(255),
    billing_address_line2 VARCHAR(255),
    billing_city VARCHAR(100),
    billing_state VARCHAR(50),
    billing_zip VARCHAR(20),
    billing_country VARCHAR(50) DEFAULT 'USA',

    -- Shipping address
    shipping_address_line1 VARCHAR(255),
    shipping_address_line2 VARCHAR(255),
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(50),
    shipping_zip VARCHAR(20),
    shipping_country VARCHAR(50) DEFAULT 'USA',
    shipping_coordinates POINT,

    -- Business terms
    payment_terms INTEGER DEFAULT 30,
    credit_limit DECIMAL(15,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    delivery_days VARCHAR(20), -- 'Mon,Wed,Fri'
    preferred_delivery_time TIME,
    delivery_instructions TEXT,

    -- Tax information
    tax_exempt BOOLEAN DEFAULT FALSE,
    tax_exempt_number VARCHAR(100),

    -- Relationship information
    customer_since DATE DEFAULT CURRENT_DATE,
    last_order_date DATE,
    total_lifetime_value DECIMAL(15,2) DEFAULT 0,
    average_order_value DECIMAL(15,2) DEFAULT 0,

    -- Status and flags
    status VARCHAR(20) DEFAULT 'active', -- active, inactive, suspended, prospect
    is_cash_only BOOLEAN DEFAULT FALSE,
    requires_po BOOLEAN DEFAULT FALSE,

    -- Internal notes
    credit_notes TEXT,
    sales_notes TEXT,
    delivery_notes TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customer Contacts (multiple contacts per customer)
CREATE TABLE customer_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

    contact_type VARCHAR(50) NOT NULL, -- primary, billing, delivery, ordering
    name VARCHAR(255) NOT NULL,
    title VARCHAR(100),
    phone VARCHAR(50),
    email VARCHAR(255),

    -- Preferences
    receive_invoices BOOLEAN DEFAULT TRUE,
    receive_statements BOOLEAN DEFAULT FALSE,
    receive_promotions BOOLEAN DEFAULT FALSE,
    preferred_contact_method VARCHAR(20) DEFAULT 'email', -- email, phone, text

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ADVANCED PRODUCT & INVENTORY MANAGEMENT
-- ============================================

-- Product Categories with hierarchy
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_code VARCHAR(20) UNIQUE NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    parent_category_id UUID REFERENCES product_categories(id),

    -- Category properties
    description TEXT,
    is_produce BOOLEAN DEFAULT TRUE,
    requires_temperature_control BOOLEAN DEFAULT TRUE,
    default_shelf_life_days INTEGER,

    -- Accounting defaults
    revenue_account_id UUID, -- References chart_of_accounts
    cogs_account_id UUID,    -- References chart_of_accounts
    inventory_account_id UUID, -- References chart_of_accounts

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Suppliers/Vendors (enhanced)
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_code VARCHAR(20) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,

    -- Contact information
    contact_person VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    website VARCHAR(255),

    -- Address
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip VARCHAR(20),
    country VARCHAR(50) DEFAULT 'USA',

    -- Business details
    supplier_type VARCHAR(50), -- grower, distributor, processor
    certifications TEXT[], -- organic, fair-trade, etc.

    -- Terms
    payment_terms INTEGER DEFAULT 30,
    discount_terms VARCHAR(100),
    minimum_order DECIMAL(15,2),

    -- Tax info
    tax_id VARCHAR(50),
    w9_on_file BOOLEAN DEFAULT FALSE,

    -- Quality tracking
    quality_rating DECIMAL(3,2) DEFAULT 5.00, -- 1-5 scale
    on_time_delivery_percent DECIMAL(5,2) DEFAULT 100,

    -- Status
    status VARCHAR(20) DEFAULT 'active',
    preferred_supplier BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Products table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    upc_code VARCHAR(20),
    category_id UUID REFERENCES product_categories(id),
    primary_supplier_id UUID REFERENCES suppliers(id),

    -- Basic information
    name VARCHAR(255) NOT NULL,
    description TEXT,
    search_keywords TEXT,

    -- Product specifications
    unit_of_measure VARCHAR(20) DEFAULT 'case',
    units_per_case INTEGER,
    weight_per_unit DECIMAL(10,3),
    volume_per_unit DECIMAL(10,3),
    dimensions_length DECIMAL(8,2),
    dimensions_width DECIMAL(8,2),
    dimensions_height DECIMAL(8,2),

    -- Produce-specific attributes
    country_of_origin VARCHAR(100),
    growing_method VARCHAR(50), -- organic, conventional, hydroponic
    grade_quality VARCHAR(20),  -- fancy, extra fancy, US #1
    size_specification VARCHAR(50),

    -- Storage requirements
    storage_temperature_min INTEGER, -- Fahrenheit
    storage_temperature_max INTEGER,
    storage_humidity_min INTEGER,    -- Percentage
    storage_humidity_max INTEGER,
    shelf_life_days INTEGER,
    requires_ethylene_control BOOLEAN DEFAULT FALSE,

    -- Pricing (multi-tier)
    cost_price DECIMAL(10,4) DEFAULT 0,
    retail_price DECIMAL(10,4) NOT NULL,
    wholesale_price DECIMAL(10,4),
    restaurant_price DECIMAL(10,4),

    -- Inventory control
    track_lot_numbers BOOLEAN DEFAULT TRUE,
    track_expiration BOOLEAN DEFAULT TRUE,
    allow_negative_inventory BOOLEAN DEFAULT FALSE,

    -- Reorder management
    reorder_point DECIMAL(10,2) DEFAULT 0,
    reorder_quantity DECIMAL(10,2) DEFAULT 0,
    maximum_stock_level DECIMAL(10,2) DEFAULT 0,
    lead_time_days INTEGER DEFAULT 1,

    -- Square integration
    square_item_id VARCHAR(255),
    square_variation_id VARCHAR(255),
    sync_to_square BOOLEAN DEFAULT TRUE,

    -- Status and flags
    status VARCHAR(20) DEFAULT 'active',
    is_serialized BOOLEAN DEFAULT FALSE,
    is_taxable BOOLEAN DEFAULT TRUE,
    is_food_item BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product pricing by customer tier
CREATE TABLE product_customer_pricing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_category_id UUID REFERENCES customer_categories(id),
    customer_id UUID REFERENCES customers(id),

    -- Pricing
    unit_price DECIMAL(10,4) NOT NULL,
    minimum_quantity DECIMAL(10,2) DEFAULT 1,
    maximum_quantity DECIMAL(10,2),

    -- Validity
    effective_date DATE DEFAULT CURRENT_DATE,
    expiration_date DATE,

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Ensure either customer_category_id OR customer_id is set, not both
    CHECK ((customer_category_id IS NOT NULL AND customer_id IS NULL) OR
           (customer_category_id IS NULL AND customer_id IS NOT NULL))
);

-- ============================================
-- ADVANCED INVENTORY TRACKING
-- ============================================

-- Inventory by location
CREATE TABLE inventory_levels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),

    -- Current levels
    quantity_on_hand DECIMAL(10,3) DEFAULT 0,
    quantity_reserved DECIMAL(10,3) DEFAULT 0, -- For pending orders
    quantity_available DECIMAL(10,3) GENERATED ALWAYS AS (quantity_on_hand - quantity_reserved) STORED,

    -- Costs
    average_cost DECIMAL(10,4) DEFAULT 0,
    last_cost DECIMAL(10,4) DEFAULT 0,

    -- Reorder levels (can override product defaults)
    reorder_point DECIMAL(10,2),
    reorder_quantity DECIMAL(10,2),
    maximum_stock_level DECIMAL(10,2),

    last_counted_date DATE,
    last_counted_quantity DECIMAL(10,3),

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(product_id, location_id)
);

-- Lot/Batch tracking
CREATE TABLE inventory_lots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_number VARCHAR(100) NOT NULL,
    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),
    supplier_id UUID REFERENCES suppliers(id),

    -- Lot details
    received_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiration_date DATE,
    production_date DATE,

    -- Quantities
    original_quantity DECIMAL(10,3) NOT NULL,
    current_quantity DECIMAL(10,3) NOT NULL,
    reserved_quantity DECIMAL(10,3) DEFAULT 0,

    -- Cost tracking
    unit_cost DECIMAL(10,4) NOT NULL,

    -- Quality and compliance
    quality_grade VARCHAR(20),
    temperature_at_receipt DECIMAL(5,2),
    quality_notes TEXT,
    certificates TEXT[], -- organic, fair-trade, etc.

    -- FIFO/FEFO management
    is_expired BOOLEAN DEFAULT FALSE,
    is_quarantined BOOLEAN DEFAULT FALSE,
    quarantine_reason TEXT,

    -- Status
    status VARCHAR(20) DEFAULT 'available', -- available, reserved, expired, sold, damaged

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(lot_number, product_id, location_id)
);

-- Enhanced inventory transactions
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_number VARCHAR(50) UNIQUE NOT NULL,

    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),
    lot_id UUID REFERENCES inventory_lots(id),

    -- Transaction details
    transaction_type VARCHAR(30) NOT NULL, -- purchase, sale, adjustment, transfer, waste, return
    transaction_subtype VARCHAR(30), -- receiving, shipping, cycle_count, physical_count

    quantity_change DECIMAL(10,3) NOT NULL, -- positive = increase, negative = decrease
    unit_cost DECIMAL(10,4),
    total_value DECIMAL(15,2) GENERATED ALWAYS AS (quantity_change * unit_cost) STORED,

    -- Reference documents
    reference_type VARCHAR(50), -- invoice, purchase_order, adjustment, transfer_order
    reference_id UUID,
    reference_number VARCHAR(100),

    -- User and approval
    created_by_user_id UUID,
    approved_by_user_id UUID,
    requires_approval BOOLEAN DEFAULT FALSE,
    approval_status VARCHAR(20) DEFAULT 'approved', -- pending, approved, rejected

    -- Additional information
    reason_code VARCHAR(50),
    notes TEXT,

    -- System fields
    transaction_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ENHANCED SALES & INVOICING
-- ============================================

-- Sales Orders (before invoice)
CREATE TABLE sales_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id),
    location_id UUID NOT NULL REFERENCES locations(id),

    -- Order details
    order_date DATE NOT NULL DEFAULT CURRENT_DATE,
    requested_delivery_date DATE,
    promised_delivery_date DATE,

    -- Pricing
    subtotal DECIMAL(15,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    freight_amount DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) DEFAULT 0,

    -- Status tracking
    status VARCHAR(30) DEFAULT 'pending', -- pending, confirmed, picking, shipped, delivered, invoiced, cancelled
    priority VARCHAR(20) DEFAULT 'normal', -- rush, normal, low

    -- Delivery information
    delivery_method VARCHAR(30) DEFAULT 'delivery', -- delivery, pickup, ship
    delivery_address TEXT,
    delivery_instructions TEXT,

    -- Customer information
    customer_po_number VARCHAR(100),
    terms TEXT,
    notes TEXT,

    -- Sales person
    salesperson_id UUID,
    commission_rate DECIMAL(5,2),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Invoices
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id),
    location_id UUID NOT NULL REFERENCES locations(id),
    sales_order_id UUID REFERENCES sales_orders(id),

    -- Invoice details
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,

    -- Amounts
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    freight_amount DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0,

    -- Payment tracking
    paid_amount DECIMAL(15,2) DEFAULT 0,
    balance_due DECIMAL(15,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,

    -- Status tracking
    status VARCHAR(30) DEFAULT 'draft', -- draft, sent, viewed, paid, overdue, voided, cancelled
    sent_date DATE,
    first_viewed_date DATE,

    -- Customer information
    customer_po_number VARCHAR(100),
    billing_address TEXT,
    shipping_address TEXT,

    -- Terms and notes
    payment_terms_text VARCHAR(255),
    terms TEXT,
    notes TEXT,
    footer_text TEXT,

    -- Currency (for future multi-currency support)
    currency_code VARCHAR(3) DEFAULT 'USD',
    exchange_rate DECIMAL(10,6) DEFAULT 1,

    -- AI generation tracking
    generated_by_ai BOOLEAN DEFAULT FALSE,
    ai_command_text TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced invoice line items
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    lot_id UUID REFERENCES inventory_lots(id),

    -- Item details
    line_number INTEGER NOT NULL DEFAULT 1,
    description TEXT,

    -- Quantities
    quantity_ordered DECIMAL(10,3) NOT NULL,
    quantity_delivered DECIMAL(10,3) NOT NULL DEFAULT 0,
    quantity_invoiced DECIMAL(10,3) NOT NULL,

    -- Pricing
    unit_price DECIMAL(10,4) NOT NULL,
    discount_percent DECIMAL(5,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    line_total DECIMAL(15,2) NOT NULL,

    -- Cost tracking (for margin analysis)
    unit_cost DECIMAL(10,4) DEFAULT 0,
    total_cost DECIMAL(15,2) GENERATED ALWAYS AS (quantity_invoiced * unit_cost) STORED,
    gross_margin DECIMAL(15,2) GENERATED ALWAYS AS (line_total - total_cost) STORED,
    margin_percent DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE WHEN line_total > 0 THEN ((line_total - total_cost) / line_total * 100) ELSE 0 END
    ) STORED,

    -- Inventory impact
    inventory_reduced BOOLEAN DEFAULT FALSE,
    inventory_reduction_date TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ADVANCED FINANCIAL MANAGEMENT
-- ============================================

-- Enhanced Chart of Accounts
CREATE TABLE chart_of_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES business_entities(id),

    account_code VARCHAR(20) NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    account_type VARCHAR(50) NOT NULL, -- asset, liability, equity, income, expense
    account_subtype VARCHAR(50),

    parent_account_id UUID REFERENCES chart_of_accounts(id),
    level INTEGER DEFAULT 1,
    full_account_path TEXT,

    -- Account properties
    is_active BOOLEAN DEFAULT TRUE,
    is_system_account BOOLEAN DEFAULT FALSE,
    normal_balance VARCHAR(10) NOT NULL, -- debit, credit

    -- Multi-currency support
    currency_code VARCHAR(3) DEFAULT 'USD',

    -- Current balances (in base currency)
    current_balance DECIMAL(15,4) DEFAULT 0,
    ytd_balance DECIMAL(15,4) DEFAULT 0,

    -- Restrictions
    allow_manual_journal_entries BOOLEAN DEFAULT TRUE,
    require_cost_center BOOLEAN DEFAULT FALSE,

    -- Tax reporting
    tax_line_mapping VARCHAR(100), -- For tax form mapping

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(entity_id, account_code)
);

-- Cost Centers/Departments
CREATE TABLE cost_centers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES business_entities(id),

    cost_center_code VARCHAR(20) NOT NULL,
    cost_center_name VARCHAR(255) NOT NULL,
    parent_cost_center_id UUID REFERENCES cost_centers(id),

    -- Details
    description TEXT,
    manager_name VARCHAR(255),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(entity_id, cost_center_code)
);

-- Enhanced Journal Entries
CREATE TABLE journal_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES business_entities(id),

    entry_number VARCHAR(50) NOT NULL,
    entry_date DATE NOT NULL,
    period_year INTEGER NOT NULL,
    period_month INTEGER NOT NULL,

    -- Reference information
    reference_type VARCHAR(50), -- invoice, payment, adjustment, accrual, etc.
    reference_id UUID,
    reference_number VARCHAR(100),

    description TEXT NOT NULL,

    -- Totals (must balance)
    total_debits DECIMAL(15,4) NOT NULL DEFAULT 0,
    total_credits DECIMAL(15,4) NOT NULL DEFAULT 0,

    -- Currency
    currency_code VARCHAR(3) DEFAULT 'USD',
    exchange_rate DECIMAL(10,6) DEFAULT 1,

    -- Status and approval
    status VARCHAR(20) DEFAULT 'posted', -- draft, posted, reversed
    posted_date DATE,
    reversed_date DATE,
    reversing_entry_id UUID REFERENCES journal_entries(id),

    -- User tracking
    created_by_user_id UUID,
    posted_by_user_id UUID,
    approved_by_user_id UUID,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(entity_id, entry_number)
);

-- Enhanced Journal Entry Lines
CREATE TABLE journal_entry_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,

    line_number INTEGER NOT NULL DEFAULT 1,

    account_id UUID NOT NULL REFERENCES chart_of_accounts(id),
    cost_center_id UUID REFERENCES cost_centers(id),

    description TEXT,

    debit_amount DECIMAL(15,4) DEFAULT 0,
    credit_amount DECIMAL(15,4) DEFAULT 0,

    -- Reference tracking
    reference_type VARCHAR(50),
    reference_id UUID,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- AI INTEGRATION & SYSTEM FEATURES
-- ============================================

-- Enhanced AI Commands with learning
CREATE TABLE ai_commands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID,

    -- Command details
    command_text TEXT NOT NULL,
    processed_command JSONB,
    confidence_score DECIMAL(5,4),

    -- Processing results
    intent VARCHAR(100),
    action_taken VARCHAR(100),
    result_data JSONB,
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    processing_time_ms INTEGER,

    -- Context
    user_id VARCHAR(100),
    location_id UUID REFERENCES locations(id),
    customer_context JSONB, -- Recent customer interactions
    product_context JSONB,  -- Recent product queries

    -- Learning and improvement
    user_feedback_rating INTEGER, -- 1-5 scale
    user_feedback_text TEXT,
    was_corrected BOOLEAN DEFAULT FALSE,
    correction_data JSONB,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System Configuration
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID REFERENCES business_entities(id),

    setting_category VARCHAR(50) NOT NULL, -- general, ai, accounting, inventory
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(20) DEFAULT 'string', -- string, integer, decimal, boolean, json

    -- Validation
    allowed_values TEXT[], -- For enum-type settings
    min_value DECIMAL(15,4),
    max_value DECIMAL(15,4),

    description TEXT,
    is_system_setting BOOLEAN DEFAULT FALSE,
    requires_restart BOOLEAN DEFAULT FALSE,

    updated_by_user_id UUID,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(entity_id, setting_category, setting_key)
);

-- ============================================
-- PERFORMANCE OPTIMIZATION INDEXES
-- ============================================

-- Customer indexes
CREATE INDEX idx_customers_entity_status ON customers(entity_id, status);
CREATE INDEX idx_customers_name_search ON customers USING gin(company_name gin_trgm_ops);
CREATE INDEX idx_customers_location ON customers USING gist(shipping_coordinates);

-- Product indexes
CREATE INDEX idx_products_sku_search ON products USING gin(sku gin_trgm_ops);
CREATE INDEX idx_products_name_search ON products USING gin(name gin_trgm_ops);
CREATE INDEX idx_products_category_status ON products(category_id, status);
CREATE INDEX idx_products_supplier ON products(primary_supplier_id);

-- Inventory indexes
CREATE INDEX idx_inventory_levels_location_product ON inventory_levels(location_id, product_id);
CREATE INDEX idx_inventory_lots_location_product ON inventory_lots(location_id, product_id);
CREATE INDEX idx_inventory_lots_expiration ON inventory_lots(expiration_date) WHERE status = 'available';
CREATE INDEX idx_inventory_transactions_date ON inventory_transactions(transaction_date DESC);
CREATE INDEX idx_inventory_transactions_product_location ON inventory_transactions(product_id, location_id);

-- Sales indexes
CREATE INDEX idx_invoices_customer_date ON invoices(customer_id, invoice_date DESC);
CREATE INDEX idx_invoices_status_due ON invoices(status, due_date) WHERE status IN ('sent', 'viewed', 'overdue');
CREATE INDEX idx_invoice_items_product ON invoice_items(product_id);

-- Financial indexes
CREATE INDEX idx_journal_entries_date ON journal_entries(entry_date DESC);
CREATE INDEX idx_journal_entry_lines_account ON journal_entry_lines(account_id);

-- AI command indexes
CREATE INDEX idx_ai_commands_user_time ON ai_commands(user_id, created_at DESC);
CREATE INDEX idx_ai_commands_intent ON ai_commands(intent) WHERE success = TRUE;

-- ============================================
-- INITIAL ENTERPRISE DATA
-- ============================================

-- Create main business entity
INSERT INTO business_entities (entity_code, legal_name, dba_name, entity_type, tax_id_number) VALUES
('MORP', 'Morales Produce Distribution LLC', 'Morales Produce', 'llc', '12-3456789');

-- Create main location
WITH main_entity AS (SELECT id FROM business_entities WHERE entity_code = 'MORP' LIMIT 1)
INSERT INTO locations (entity_id, location_code, location_name, location_type, is_warehouse, is_retail_location)
SELECT id, 'MAIN', 'Main Warehouse & Distribution Center', 'warehouse', TRUE, TRUE
FROM main_entity;

-- Default customer categories
INSERT INTO customer_categories (category_code, category_name, description, default_discount_percent, priority_level) VALUES
('RESTAURANT', 'Restaurants', 'Full-service and quick-service restaurants', 0, 1),
('GROCERY', 'Grocery Stores', 'Supermarkets and specialty food stores', 5, 2),
('WHOLESALE', 'Wholesale Buyers', 'Large volume wholesale customers', 10, 1),
('RETAIL', 'Retail Walk-in', 'Individual retail customers', 0, 3);

-- Enhanced Chart of Accounts with cost centers
WITH main_entity AS (SELECT id FROM business_entities WHERE entity_code = 'MORP' LIMIT 1)
INSERT INTO chart_of_accounts (entity_id, account_code, account_name, account_type, normal_balance, account_subtype)
SELECT id, account_code, account_name, account_type, normal_balance, account_subtype FROM main_entity,
(VALUES
-- ASSETS
('1000', 'Cash - Operating', 'asset', 'debit', 'current_asset'),
('1010', 'Cash - Payroll', 'asset', 'debit', 'current_asset'),
('1100', 'Accounts Receivable', 'asset', 'debit', 'current_asset'),
('1110', 'Allowance for Doubtful Accounts', 'asset', 'credit', 'current_asset'),
('1200', 'Inventory - Produce', 'asset', 'debit', 'current_asset'),
('1210', 'Inventory - Supplies', 'asset', 'debit', 'current_asset'),
('1300', 'Prepaid Expenses', 'asset', 'debit', 'current_asset'),
('1500', 'Vehicles', 'asset', 'debit', 'fixed_asset'),
('1510', 'Equipment', 'asset', 'debit', 'fixed_asset'),
('1520', 'Buildings', 'asset', 'debit', 'fixed_asset'),
('1600', 'Accumulated Depreciation', 'asset', 'credit', 'fixed_asset'),

-- LIABILITIES
('2000', 'Accounts Payable', 'liability', 'credit', 'current_liability'),
('2100', 'Accrued Payroll', 'liability', 'credit', 'current_liability'),
('2110', 'Payroll Tax Payable', 'liability', 'credit', 'current_liability'),
('2200', 'Sales Tax Payable', 'liability', 'credit', 'current_liability'),
('2300', 'Notes Payable - Short Term', 'liability', 'credit', 'current_liability'),
('2500', 'Notes Payable - Long Term', 'liability', 'credit', 'long_term_liability'),

-- EQUITY
('3000', 'Owner Equity', 'equity', 'credit', 'equity'),
('3100', 'Retained Earnings', 'equity', 'credit', 'equity'),
('3200', 'Current Year Earnings', 'equity', 'credit', 'equity'),

-- REVENUE
('4000', 'Sales - Restaurant', 'income', 'credit', 'revenue'),
('4100', 'Sales - Grocery', 'income', 'credit', 'revenue'),
('4200', 'Sales - Wholesale', 'income', 'credit', 'revenue'),
('4300', 'Sales - Retail', 'income', 'credit', 'revenue'),
('4900', 'Other Income', 'income', 'credit', 'other_income'),

-- COST OF GOODS SOLD
('5000', 'Cost of Goods Sold - Produce', 'expense', 'debit', 'cogs'),
('5100', 'Freight In', 'expense', 'debit', 'cogs'),
('5200', 'Shrinkage & Waste', 'expense', 'debit', 'cogs'),

-- OPERATING EXPENSES
('6000', 'Payroll Expense', 'expense', 'debit', 'operating_expense'),
('6100', 'Payroll Tax Expense', 'expense', 'debit', 'operating_expense'),
('6200', 'Fuel & Transportation', 'expense', 'debit', 'operating_expense'),
('6300', 'Vehicle Maintenance', 'expense', 'debit', 'operating_expense'),
('6400', 'Utilities', 'expense', 'debit', 'operating_expense'),
('6500', 'Rent', 'expense', 'debit', 'operating_expense'),
('6600', 'Insurance', 'expense', 'debit', 'operating_expense'),
('6700', 'Office Supplies', 'expense', 'debit', 'operating_expense'),
('6800', 'Professional Services', 'expense', 'debit', 'operating_expense'),
('6900', 'Marketing & Advertising', 'expense', 'debit', 'operating_expense'),
('7000', 'Interest Expense', 'expense', 'debit', 'other_expense'),
('7100', 'Depreciation Expense', 'expense', 'debit', 'other_expense')
) AS accounts(account_code, account_name, account_type, normal_balance, account_subtype);

-- Default system settings for enterprise operation
WITH main_entity AS (SELECT id FROM business_entities WHERE entity_code = 'MORP' LIMIT 1)
INSERT INTO system_settings (entity_id, setting_category, setting_key, setting_value, setting_type, description)
SELECT id, category, key, value, type, description FROM main_entity,
(VALUES
-- General business settings
('general', 'company_name', 'Morales Produce Distribution', 'string', 'Company name for documents'),
('general', 'default_currency', 'USD', 'string', 'Default currency code'),
('general', 'default_payment_terms', '30', 'integer', 'Default payment terms in days'),
('general', 'fiscal_year_start', '01-01', 'string', 'Fiscal year start (MM-DD)'),

-- Invoicing settings
('invoicing', 'invoice_prefix', 'INV-', 'string', 'Invoice number prefix'),
('invoicing', 'next_invoice_number', '100001', 'integer', 'Next invoice number'),
('invoicing', 'default_tax_rate', '0.0825', 'decimal', 'Default sales tax rate'),
('invoicing', 'auto_generate_pdf', 'true', 'boolean', 'Auto-generate PDF invoices'),

-- Inventory settings
('inventory', 'default_reorder_days', '3', 'integer', 'Default days for reorder calculation'),
('inventory', 'enable_lot_tracking', 'true', 'boolean', 'Enable lot/batch tracking'),
('inventory', 'enable_expiration_tracking', 'true', 'boolean', 'Track expiration dates'),
('inventory', 'auto_reduce_inventory', 'true', 'boolean', 'Auto-reduce inventory on invoice'),

-- AI Assistant settings
('ai', 'enable_voice_commands', 'true', 'boolean', 'Enable voice command processing'),
('ai', 'confidence_threshold', '0.85', 'decimal', 'Minimum confidence for auto-execution'),
('ai', 'learning_mode', 'true', 'boolean', 'Enable AI learning from feedback'),

-- Square integration
('square', 'auto_sync_inventory', 'true', 'boolean', 'Automatically sync inventory to Square'),
('square', 'sync_prices', 'true', 'boolean', 'Sync prices to Square POS'),
('square', 'import_square_sales', 'true', 'boolean', 'Import Square sales automatically')
) AS settings(category, key, value, type, description);

-- Create constraints and triggers for data integrity
-- (Additional triggers and constraints would be added here)

COMMENT ON SCHEMA public IS 'JARVIS Project - Enterprise ERP Database for Morales Produce Distribution';