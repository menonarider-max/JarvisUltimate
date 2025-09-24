-- ============================================
-- FRACTIONAL INVENTORY SYSTEM - Database Tables
-- Handles partial case sales and weight-based items
-- ============================================

-- Enhanced products table for fractional support
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    upc_code VARCHAR(20),
    category_id UUID REFERENCES product_categories(id),
    primary_supplier_id UUID REFERENCES suppliers(id),

    -- Basic information
    name VARCHAR(255) NOT NULL,
    description TEXT,

    -- Base unit information (what you purchase)
    base_unit VARCHAR(20) NOT NULL DEFAULT 'case', -- case, bag, box, each
    base_unit_name VARCHAR(50) DEFAULT 'Case',

    -- Case specifications
    units_per_case INTEGER, -- 55 cucumbers per case
    weight_per_case DECIMAL(10,3), -- 32.0 lbs per case
    volume_per_case DECIMAL(10,3), -- cubic feet

    -- Fractional sales support
    supports_fractional_sales BOOLEAN DEFAULT TRUE,
    minimum_sale_unit DECIMAL(10,3) DEFAULT 0.25, -- can't sell less than 1/4 case

    -- Pricing (base unit pricing)
    cost_price DECIMAL(10,4) DEFAULT 0,
    base_sale_price DECIMAL(10,4) NOT NULL, -- price for full case

    -- Inventory tracking
    track_by_weight BOOLEAN DEFAULT FALSE,
    track_by_count BOOLEAN DEFAULT TRUE,
    allow_partial_cases BOOLEAN DEFAULT TRUE,

    -- Square integration
    square_item_id VARCHAR(255),
    sync_to_square BOOLEAN DEFAULT TRUE,

    -- Status and metadata
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product sale units (different ways to sell the same product)
CREATE TABLE product_sale_units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

    -- Unit identification
    unit_code VARCHAR(20) NOT NULL, -- CASE, HALF, 10LB, EACH
    unit_name VARCHAR(100) NOT NULL, -- "Full Case", "Half Case", "10 Pound Bag"
    unit_display_name VARCHAR(100), -- "Case (55ct)", "Half Case (27ct)"

    -- Conversion from base unit
    conversion_factor DECIMAL(10,6) NOT NULL, -- 1.0 for full case, 0.5 for half case
    conversion_type VARCHAR(20) NOT NULL DEFAULT 'multiply', -- multiply, divide

    -- Unit specifications
    unit_count INTEGER, -- how many pieces in this unit
    unit_weight DECIMAL(10,3), -- weight of this unit
    unit_volume DECIMAL(10,3), -- volume of this unit

    -- Pricing
    price_multiplier DECIMAL(6,4) DEFAULT 1.0000, -- usually same as conversion_factor
    fixed_price DECIMAL(10,4), -- override calculated price

    -- Display and ordering
    sort_order INTEGER DEFAULT 1,
    is_default_unit BOOLEAN DEFAULT FALSE,
    show_on_invoice BOOLEAN DEFAULT TRUE,

    -- Square integration
    square_variation_id VARCHAR(255),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(product_id, unit_code)
);

-- Enhanced inventory levels (always in base units)
CREATE TABLE inventory_levels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),

    -- Base unit quantities (cases, bags, etc.)
    quantity_on_hand DECIMAL(10,6) DEFAULT 0, -- can be fractional: 18.5 cases
    quantity_reserved DECIMAL(10,6) DEFAULT 0, -- reserved for pending orders
    quantity_allocated DECIMAL(10,6) DEFAULT 0, -- allocated for confirmed orders

    -- Calculated available (for quick queries)
    quantity_available DECIMAL(10,6) GENERATED ALWAYS AS (
        quantity_on_hand - quantity_reserved - quantity_allocated
    ) STORED,

    -- Cost tracking
    average_cost DECIMAL(10,4) DEFAULT 0,
    last_cost DECIMAL(10,4) DEFAULT 0,

    -- Case tracking for partial case management
    full_cases INTEGER GENERATED ALWAYS AS (FLOOR(quantity_on_hand)) STORED,
    partial_case_fraction DECIMAL(8,6) GENERATED ALWAYS AS (
        quantity_on_hand - FLOOR(quantity_on_hand)
    ) STORED,

    -- Reorder management
    reorder_point DECIMAL(10,3),
    reorder_quantity DECIMAL(10,3),

    -- Timestamps
    last_counted_date DATE,
    last_movement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(product_id, location_id)
);

-- Product availability calculator (view for easy queries)
CREATE VIEW product_availability AS
SELECT
    p.id as product_id,
    p.sku,
    p.name as product_name,
    il.location_id,

    -- Base inventory
    il.quantity_on_hand as cases_on_hand,
    il.quantity_available as cases_available,

    -- Calculate sale unit availability
    psu.unit_code,
    psu.unit_name,
    psu.conversion_factor,

    -- Available units for each sale configuration
    FLOOR(il.quantity_available / psu.conversion_factor) as units_available,

    -- Pricing calculations
    ROUND(p.base_sale_price * psu.price_multiplier, 4) as unit_price,

    -- Product specifications for this unit
    CASE
        WHEN psu.unit_count IS NOT NULL THEN psu.unit_count
        WHEN psu.conversion_factor = 1.0 THEN p.units_per_case
        ELSE ROUND(p.units_per_case * psu.conversion_factor)
    END as pieces_per_unit,

    CASE
        WHEN psu.unit_weight IS NOT NULL THEN psu.unit_weight
        WHEN p.weight_per_case IS NOT NULL THEN ROUND(p.weight_per_case * psu.conversion_factor, 2)
    END as weight_per_unit

FROM products p
JOIN inventory_levels il ON p.id = il.product_id
JOIN product_sale_units psu ON p.id = psu.product_id
WHERE p.status = 'active'
  AND psu.is_active = TRUE
  AND il.quantity_available > 0;

-- Enhanced invoice items for fractional sales
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),

    -- Sale unit information
    sale_unit_code VARCHAR(20) NOT NULL, -- CASE, HALF, 10LB, etc.
    unit_display_name VARCHAR(100), -- "Half Case (27ct)"

    -- Quantities (in sale units)
    quantity_ordered DECIMAL(10,3) NOT NULL, -- 2.0 half-cases
    quantity_delivered DECIMAL(10,3) DEFAULT 0,

    -- Conversion information
    conversion_factor DECIMAL(10,6) NOT NULL, -- 0.5 for half case
    base_unit_impact DECIMAL(10,6) NOT NULL, -- 1.0 cases impacted

    -- Line details
    line_number INTEGER NOT NULL DEFAULT 1,
    description TEXT, -- "Cucumber Half Case (27ct) x 2"

    -- Pricing (in sale units)
    unit_price DECIMAL(10,4) NOT NULL, -- $16.00 per half case
    discount_percent DECIMAL(5,2) DEFAULT 0,
    line_total DECIMAL(15,2) NOT NULL, -- $32.00 for 2 half cases

    -- Cost tracking (in base units for accuracy)
    base_unit_cost DECIMAL(10,4) DEFAULT 0, -- cost per full case
    total_cost DECIMAL(15,4) GENERATED ALWAYS AS (
        base_unit_impact * base_unit_cost
    ) STORED, -- actual cost for fractional quantity

    gross_margin DECIMAL(15,4) GENERATED ALWAYS AS (
        line_total - total_cost
    ) STORED,

    margin_percent DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE WHEN line_total > 0
        THEN ROUND(((line_total - total_cost) / line_total * 100), 2)
        ELSE 0 END
    ) STORED,

    -- Inventory tracking
    inventory_reduced BOOLEAN DEFAULT FALSE,
    inventory_reduction_date TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inventory reservations for fractional quantities
CREATE TABLE inventory_reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),

    -- Reference to source document
    reference_type VARCHAR(50) NOT NULL, -- sales_order, invoice, quote
    reference_id UUID NOT NULL,
    reference_number VARCHAR(100),

    -- Reservation details (in base units)
    reserved_quantity DECIMAL(10,6) NOT NULL,
    original_quantity DECIMAL(10,6) NOT NULL,

    -- Sale unit context (for display)
    sale_unit_code VARCHAR(20),
    sale_unit_quantity DECIMAL(10,3),

    -- Status and timing
    status VARCHAR(20) DEFAULT 'active', -- active, fulfilled, cancelled, expired
    reservation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expiry_date TIMESTAMP,
    fulfilled_date TIMESTAMP,

    -- User tracking
    created_by_user_id UUID,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced inventory transactions for fractional tracking
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_number VARCHAR(50) UNIQUE NOT NULL,

    product_id UUID NOT NULL REFERENCES products(id),
    location_id UUID NOT NULL REFERENCES locations(id),
    lot_id UUID REFERENCES inventory_lots(id),

    -- Transaction details (always in base units)
    transaction_type VARCHAR(30) NOT NULL,
    transaction_subtype VARCHAR(30),

    quantity_change DECIMAL(10,6) NOT NULL, -- fractional cases: +5.5, -1.25
    unit_cost DECIMAL(10,4),

    -- Sale unit context (for reporting and display)
    sale_unit_code VARCHAR(20), -- what unit was actually sold
    sale_unit_quantity DECIMAL(10,3), -- quantity in sale units
    sale_unit_price DECIMAL(10,4), -- price per sale unit

    -- Reference information
    reference_type VARCHAR(50),
    reference_id UUID,
    reference_number VARCHAR(100),

    -- Approval and user tracking
    created_by_user_id UUID,
    approved_by_user_id UUID,
    approval_status VARCHAR(20) DEFAULT 'approved',

    -- Additional context
    reason_code VARCHAR(50),
    notes TEXT,

    transaction_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- FRACTIONAL INVENTORY FUNCTIONS
-- ============================================

-- Function to calculate available sale units
CREATE OR REPLACE FUNCTION get_product_sale_units_availability(
    p_product_id UUID,
    p_location_id UUID DEFAULT NULL
)
RETURNS TABLE (
    unit_code VARCHAR(20),
    unit_name VARCHAR(100),
    units_available INTEGER,
    unit_price DECIMAL(10,4),
    pieces_per_unit INTEGER,
    weight_per_unit DECIMAL(10,3)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        pa.unit_code,
        pa.unit_name,
        pa.units_available::INTEGER,
        pa.unit_price,
        pa.pieces_per_unit::INTEGER,
        pa.weight_per_unit
    FROM product_availability pa
    WHERE pa.product_id = p_product_id
      AND (p_location_id IS NULL OR pa.location_id = p_location_id)
      AND pa.units_available > 0
    ORDER BY pa.unit_code;
END;
$$ LANGUAGE plpgsql;

-- Function to reserve inventory for fractional sales
CREATE OR REPLACE FUNCTION reserve_inventory_fractional(
    p_product_id UUID,
    p_location_id UUID,
    p_sale_unit_code VARCHAR(20),
    p_sale_quantity DECIMAL(10,3),
    p_reference_type VARCHAR(50),
    p_reference_id UUID,
    p_reference_number VARCHAR(100) DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    v_conversion_factor DECIMAL(10,6);
    v_base_quantity DECIMAL(10,6);
    v_available DECIMAL(10,6);
BEGIN
    -- Get conversion factor
    SELECT conversion_factor INTO v_conversion_factor
    FROM product_sale_units
    WHERE product_id = p_product_id
      AND unit_code = p_sale_unit_code
      AND is_active = TRUE;

    IF v_conversion_factor IS NULL THEN
        RAISE EXCEPTION 'Invalid sale unit code: %', p_sale_unit_code;
    END IF;

    -- Calculate base unit requirement
    v_base_quantity := p_sale_quantity * v_conversion_factor;

    -- Check availability
    SELECT quantity_available INTO v_available
    FROM inventory_levels
    WHERE product_id = p_product_id AND location_id = p_location_id;

    IF v_available < v_base_quantity THEN
        RETURN FALSE; -- Insufficient inventory
    END IF;

    -- Create reservation
    INSERT INTO inventory_reservations (
        product_id, location_id, reference_type, reference_id, reference_number,
        reserved_quantity, original_quantity, sale_unit_code, sale_unit_quantity
    ) VALUES (
        p_product_id, p_location_id, p_reference_type, p_reference_id, p_reference_number,
        v_base_quantity, v_base_quantity, p_sale_unit_code, p_sale_quantity
    );

    -- Update inventory reservation
    UPDATE inventory_levels
    SET quantity_reserved = quantity_reserved + v_base_quantity,
        updated_at = CURRENT_TIMESTAMP
    WHERE product_id = p_product_id AND location_id = p_location_id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Sale units indexes
CREATE INDEX idx_product_sale_units_product ON product_sale_units(product_id);
CREATE INDEX idx_product_sale_units_active ON product_sale_units(product_id, is_active);

-- Inventory reservations
CREATE INDEX idx_inventory_reservations_product_location ON inventory_reservations(product_id, location_id);
CREATE INDEX idx_inventory_reservations_reference ON inventory_reservations(reference_type, reference_id);
CREATE INDEX idx_inventory_reservations_status ON inventory_reservations(status) WHERE status = 'active';

-- Enhanced transaction indexes
CREATE INDEX idx_inventory_transactions_fractional ON inventory_transactions(product_id, sale_unit_code);
CREATE INDEX idx_inventory_transactions_sale_units ON inventory_transactions(sale_unit_code) WHERE sale_unit_code IS NOT NULL;

-- ============================================
-- SAMPLE DATA FOR FRACTIONAL SYSTEM
-- ============================================

-- Sample product with fractional sales
INSERT INTO products (sku, name, base_unit, base_unit_name, units_per_case, weight_per_case, base_sale_price, supports_fractional_sales)
VALUES ('9316398', 'Cucumber Case 55ct/32Lbs', 'case', 'Case', 55, 32.0, 32.00, TRUE);

-- Get the product ID for sample data
WITH product_cucumber AS (
    SELECT id FROM products WHERE sku = '9316398' LIMIT 1
)
-- Sample sale units for cucumber
INSERT INTO product_sale_units (product_id, unit_code, unit_name, unit_display_name, conversion_factor, price_multiplier, sort_order, is_default_unit)
SELECT id, unit_code, unit_name, unit_display_name, conversion_factor, price_multiplier, sort_order, is_default_unit
FROM product_cucumber,
(VALUES
    ('CASE', 'Full Case', 'Case (55ct/32lbs)', 1.0000, 1.0000, 1, TRUE),
    ('HALF', 'Half Case', 'Half Case (27ct/16lbs)', 0.5000, 0.5000, 2, FALSE),
    ('QUARTER', 'Quarter Case', 'Quarter Case (14ct/8lbs)', 0.2500, 0.2500, 3, FALSE),
    ('10LB', '10 Pound Bag', '10 Pound Bag', 0.3125, 0.3125, 4, FALSE),
    ('5LB', '5 Pound Bag', '5 Pound Bag', 0.1563, 0.1563, 5, FALSE),
    ('EACH', 'Individual', 'Each', 0.0182, 0.0182, 6, FALSE)
) AS units(unit_code, unit_name, unit_display_name, conversion_factor, price_multiplier, sort_order, is_default_unit);

-- Sample inventory levels (fractional cases allowed)
WITH product_cucumber AS (SELECT id FROM products WHERE sku = '9316398' LIMIT 1),
     main_location AS (SELECT id FROM locations WHERE location_code = 'MAIN' LIMIT 1)
INSERT INTO inventory_levels (product_id, location_id, quantity_on_hand, average_cost, last_cost)
SELECT p.id, l.id, 18.75, 28.50, 30.00 -- 18.75 cases = 18 full + 3/4 case
FROM product_cucumber p, main_location l;

COMMENT ON TABLE product_sale_units IS 'Defines different ways to sell the same product (full case, half case, by weight, etc.)';
COMMENT ON TABLE inventory_reservations IS 'Tracks reserved inventory for pending orders, preventing overselling';
COMMENT ON VIEW product_availability IS 'Real-time view of available quantities in all sale unit configurations';