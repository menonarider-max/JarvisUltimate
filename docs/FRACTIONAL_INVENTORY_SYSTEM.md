# 🎯 Fractional Inventory System Design
## Handling Partial Case Sales & Weight-Based Items

### 🔍 **BUSINESS PROBLEM**
- Customers order **fractional quantities**: "1/2 case cucumber", "10 lbs carrots"
- You purchase **full cases** from suppliers
- Need to track **both case and fractional inventory**
- Weight-based items need **precise inventory tracking**

### 💡 **OPTIMAL SOLUTION: DUAL UNIT SYSTEM**

## **Core Concept: Master SKU + Sale Units**

### **Master SKU (Purchasing Unit)**
- `9316398` = "Cucumber Case 55ct/32Lbs" (what you buy from supplier)
- **Always tracked in full cases**
- **Single SKU for purchasing, receiving, main inventory**

### **Sale Units (Selling Configurations)**
- `9316398-CASE` = Full case (55 count)
- `9316398-HALF` = Half case (27-28 count)
- `9316398-EACH` = Individual cucumbers
- `9316398-10LB` = 10 pound bag

### **Weight-Based Items**
- `H994788` = "Carrots 25lbs Case" (master SKU)
- `H994788-CASE` = Full 25lb case
- `H994788-10LB` = 10 pound portion
- `H994788-5LB` = 5 pound portion
- `H994788-LB` = Per pound sales

---

## **📊 INVENTORY TRACKING SYSTEM**

### **Master Inventory (Cases)**
```sql
-- You have 20 full cases of cucumbers
Cucumber Case 55ct: 20.00 cases on hand
```

### **Available Sale Units (Calculated)**
```sql
-- System calculates available fractional units:
Cucumber - Full Case: 20 available
Cucumber - Half Case: 40 available (20 × 2)
Cucumber - Each: 1,100 available (20 × 55)
Cucumber - 10lb Portions: 64 available (20 × 32lbs ÷ 10lbs)
```

### **When Customer Orders "1/2 case cucumber"**
```sql
1. Find master SKU: 9316398 (Cucumber Case)
2. Calculate impact: 0.5 cases
3. Check availability: 20 cases > 0.5 ✅
4. Reserve: 0.5 cases
5. Invoice: "1/2 Case Cucumber (27ct)"
6. Reduce inventory: 19.5 cases remaining
```

---

## **🗃️ DATABASE STRUCTURE**

### **Enhanced Products Table**
```sql
-- Master products (what you purchase)
products:
  - sku: '9316398'
  - name: 'Cucumber Case 55ct/32Lbs'
  - base_unit: 'case'
  - units_per_case: 55
  - weight_per_case: 32.0
  - track_fractional: true

-- Sale configurations
product_sale_units:
  - master_sku: '9316398'
  - sale_unit_code: 'CASE'
  - unit_name: 'Full Case'
  - conversion_factor: 1.0
  - unit_type: 'count' -- count, weight, volume

  - master_sku: '9316398'
  - sale_unit_code: 'HALF'
  - unit_name: 'Half Case'
  - conversion_factor: 0.5
  - unit_type: 'count'

  - master_sku: '9316398'
  - sale_unit_code: '10LB'
  - unit_name: '10 Pound Bag'
  - conversion_factor: 0.3125 -- (10÷32)
  - unit_type: 'weight'
```

### **Inventory Tracking**
```sql
-- Master inventory (always in base units)
inventory_levels:
  - product_sku: '9316398'
  - quantity_on_hand: 20.00 (cases)
  - reserved_quantity: 2.75 (cases)
  - available_quantity: 17.25 (cases)

-- No separate inventory for fractional units!
-- Everything calculated from master inventory
```

### **Invoice Line Items**
```sql
invoice_items:
  - master_sku: '9316398'
  - sale_unit_code: 'HALF'
  - description: 'Cucumber Half Case (27ct)'
  - quantity_ordered: 2.0 (half cases)
  - conversion_factor: 0.5
  - inventory_impact: 1.0 (cases reduced from master)
```

---

## **🔧 SYSTEM OPERATIONS**

### **Customer Orders "3 half-cases of cucumber"**
```python
# 1. AI processes: "3 half cases cucumber for El Patron"
order_item = {
    "master_sku": "9316398",
    "sale_unit": "HALF",
    "quantity": 3.0
}

# 2. Calculate inventory impact
inventory_impact = 3.0 × 0.5 = 1.5 cases

# 3. Check availability
available_cases = 20.0
if available_cases >= inventory_impact: ✅

# 4. Create invoice line
line_item = {
    "description": "Cucumber Half Case (27ct)",
    "quantity": 3.0,
    "unit": "half case",
    "unit_price": 16.00,  # ($32 ÷ 2)
    "line_total": 48.00
}

# 5. Reduce master inventory
new_inventory = 20.0 - 1.5 = 18.5 cases
```

### **Weight-Based Example: "10 lbs carrots"**
```python
# Customer: "10 pounds of carrots for Garcia Market"
order_item = {
    "master_sku": "H994788",  # Carrots 25lbs Case
    "sale_unit": "10LB",
    "quantity": 1.0
}

# Calculate impact: 10 lbs from 25lb case = 0.4 cases
inventory_impact = 1.0 × (10/25) = 0.4 cases

# Pricing: $19 per 25lb case = $0.76/lb
unit_price = 19.00 × (10/25) = $7.60

# Invoice line: "Carrots 10 Lbs" - $7.60
```

---

## **🎤 JARVIS VOICE COMMANDS**

### **Natural Language Processing**
```
"Create invoice for El Patron - 2 half cases cucumber and 10 pounds carrots"

AI Processing:
- Customer: "El Patron Restaurant"
- Items: [
    {"product": "cucumber", "quantity": 2, "unit": "half case"},
    {"product": "carrots", "quantity": 10, "unit": "pounds"}
  ]

System Execution:
- Find master SKUs: 9316398 (cucumber), H994788 (carrots)
- Calculate conversions: 2×0.5=1.0 cases, 10÷25=0.4 cases
- Check inventory: ✅ Available
- Generate invoice with proper descriptions
```

### **Inventory Queries**
```
"How much cucumber inventory do I have?"

Response: "You have 18.5 cases of cucumber, which equals:
- 18 full cases available
- 37 half cases available
- 1,017 individual cucumbers available
- 59 ten-pound portions available"
```

---

## **📈 BUSINESS BENEFITS**

### **Operational Efficiency**
- ✅ **Single SKU management** - only track what you purchase
- ✅ **Flexible selling** - any quantity customers want
- ✅ **Accurate costing** - know exact margins on fractional sales
- ✅ **Simple receiving** - receive full cases, sell any amount

### **Customer Satisfaction**
- ✅ **Exact quantities** - customers get precisely what they need
- ✅ **Competitive advantage** - competitors may only sell full cases
- ✅ **Reduced waste** - customers don't over-buy

### **Financial Control**
- ✅ **Precise margins** - know profitability on every fractional sale
- ✅ **Inventory accuracy** - no ghost inventory from fractional tracking
- ✅ **Cost allocation** - proper COGS allocation by weight/count

---

## **🔄 SQUARE POS INTEGRATION**

### **Square Setup**
```
Square Items:
- "Cucumber Case" (master item) - $32.00
- "Cucumber Half Case" (variation) - $16.00
- "Cucumber 10lb Bag" (variation) - $10.00

JARVIS syncs all variations automatically
Inventory tracked at master level only
```

### **Sales Processing**
```
Square Sale: 1× "Cucumber Half Case" = $16.00

JARVIS Processing:
- Detects Square sale of half case
- Reduces master inventory: 0.5 cases
- Updates availability calculations
- Syncs back to Square instantly
```

---

This system gives you **enterprise-level fractional inventory control** while keeping operations simple and costs accurate!

Want me to implement the database tables and API logic for this system?