import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Package, DollarSign, Hash, Ruler, MapPin, AlertTriangle, Plus, Trash2, Calculator } from 'lucide-react';
import { productApi } from '../../services/api';

interface ProductUnit {
  id: string;
  unit_name: string;
  unit_abbreviation: string;
  conversion_to_base: number;
  is_base_unit: boolean;
  is_purchasable: boolean;
  is_sellable: boolean;
}

interface CreateProductProps {
  onBack: () => void;
}

export const CreateProduct: React.FC<CreateProductProps> = ({ onBack }) => {
  const [productData, setProductData] = useState({
    sku: '',
    product_name: '',
    base_unit: 'each',
    base_price: '',
    quantity: '',
    location: 'warehouse',
    category: '',
    description: '',
    supplier: '',
    minimum_stock: '',
    maximum_stock: '',
    reorder_point: '',
    storage_requirements: '',
    shelf_life_days: '',
    notes: ''
  });

  const [productUnits, setProductUnits] = useState<ProductUnit[]>([
    {
      id: 'base',
      unit_name: 'Individual',
      unit_abbreviation: 'ea',
      conversion_to_base: 1.0,
      is_base_unit: true,
      is_purchasable: true,
      is_sellable: true,
    }
  ]);

  const [loading, setLoading] = useState(false);

  const baseUnitTypes = [
    'case', 'pound', 'each', 'box', 'bag'
  ];

  const categories = [
    'Fruits', 'Vegetables', 'Herbs', 'Dairy', 'Meat', 'Seafood', 'Grains', 'Beverages',
    'Condiments', 'Frozen', 'Canned', 'Other'
  ];

  const locations = [
    'warehouse', 'cooler', 'freezer', 'dry_storage', 'loading_dock', 'office'
  ];

  const handleSave = async () => {
    setLoading(true);
    try {
      // Create the product first
      const productPayload = {
        sku: productData.sku,
        product_name: productData.product_name,
        category: productData.category,
        base_unit: productData.base_unit,
        current_stock: parseFloat(productData.quantity) || 0,
        price_per_unit: parseFloat(productData.base_price),
        supplier_info: productData.supplier,
        shelf_life_days: productData.shelf_life_days ? parseInt(productData.shelf_life_days) : undefined,
        is_active: true,
        notes: productData.notes
      };

      console.log('Creating product...', productPayload);
      const createdProduct = await productApi.createProduct(productPayload);

      if (!createdProduct || !createdProduct.product_id) {
        throw new Error('Failed to create product - no product ID returned');
      }

      console.log('Product created:', createdProduct);

      // Create all product units
      const unitCreationPromises = productUnits.map(unit => {
        if (unit.unit_name && unit.unit_abbreviation) {
          return productApi.createProductUnit(createdProduct.product_id, {
            unit_name: unit.unit_name,
            unit_abbreviation: unit.unit_abbreviation,
            conversion_to_base: unit.conversion_to_base,
            is_base_unit: unit.is_base_unit,
            is_purchasable: unit.is_purchasable,
            is_sellable: unit.is_sellable,
          });
        }
        return Promise.resolve();
      });

      console.log('Creating product units...');
      await Promise.all(unitCreationPromises);
      console.log('All units created successfully');

      // Force refresh inventory cache to show the new product
      await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });

      // Navigate back after successful save
      onBack();
    } catch (error) {
      console.error('Error creating product:', error);
      alert('Failed to create product. Please check the console for details.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setProductData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addUnit = () => {
    const newUnit: ProductUnit = {
      id: `unit_${Date.now()}`,
      unit_name: '',
      unit_abbreviation: '',
      conversion_to_base: 1,
      is_base_unit: false,
      is_purchasable: true,
      is_sellable: true,
    };
    setProductUnits(prev => [...prev, newUnit]);
  };

  const updateUnit = (unitId: string, field: keyof ProductUnit, value: string | number | boolean) => {
    setProductUnits(prev => prev.map(unit =>
      unit.id === unitId
        ? { ...unit, [field]: value }
        : unit
    ));
  };

  const removeUnit = (unitId: string) => {
    setProductUnits(prev => prev.filter(unit => unit.id !== unitId));
  };

  const handleBaseUnitChange = (newBaseUnit: string) => {
    setProductData(prev => ({ ...prev, base_unit: newBaseUnit }));
    // Update the base unit in the units list
    setProductUnits(prev => prev.map(unit =>
      unit.is_base_unit
        ? { ...unit, unit_name: newBaseUnit === 'each' ? 'Individual' : newBaseUnit.charAt(0).toUpperCase() + newBaseUnit.slice(1) }
        : unit
    ));
  };

  const isFormValid = productData.sku && productData.product_name && productData.base_price;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="text-artdeco-accent hover:text-artdeco-primary transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="section-title">Add New Product</h1>
          </div>

          <button
            onClick={handleSave}
            disabled={loading || !isFormValid}
            className="art-deco-button flex items-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Saving...' : 'Save Product'}
          </button>
        </div>

        <div className="space-y-6">
          {/* Basic Product Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Package size={20} />
              Product Information
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  SKU *
                </label>
                <div className="relative">
                  <Hash size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="text"
                    value={productData.sku}
                    onChange={(e) => handleInputChange('sku', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Enter SKU (e.g., PROD001)"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={productData.product_name}
                  onChange={(e) => handleInputChange('product_name', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Category
                </label>
                <select
                  value={productData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Supplier
                </label>
                <input
                  type="text"
                  value={productData.supplier}
                  onChange={(e) => handleInputChange('supplier', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Supplier name"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={productData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Brief description of the product"
                />
              </div>
            </div>
          </div>

          {/* Base Unit & Pricing Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <DollarSign size={20} />
              Base Unit & Pricing
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Base Unit Type *
                </label>
                <div className="relative">
                  <Ruler size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <select
                    value={productData.base_unit}
                    onChange={(e) => handleBaseUnitChange(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    {baseUnitTypes.map(type => (
                      <option key={type} value={type}>{type === 'each' ? 'Individual (Each)' : type}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-artdeco-secondary opacity-70 mt-1">
                  All inventory will be tracked in this base unit
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Base Unit Price * ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={productData.base_price}
                  onChange={(e) => handleInputChange('base_price', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="0.00"
                />
                <p className="text-xs text-artdeco-secondary opacity-70 mt-1">
                  Price per {productData.base_unit === 'each' ? 'individual unit' : productData.base_unit}
                </p>
              </div>
            </div>
          </div>

          {/* Product Units Management */}
          <div className="art-deco-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary flex items-center gap-2">
                <Calculator size={20} />
                Product Units & Conversions
              </h2>
              <button
                type="button"
                onClick={addUnit}
                className="art-deco-button-secondary flex items-center gap-2 text-sm"
              >
                <Plus size={16} />
                Add Unit
              </button>
            </div>

            <div className="mb-4 p-4 bg-artdeco-accent bg-opacity-5 rounded-lg border border-artdeco-accent border-opacity-20">
              <p className="text-sm text-artdeco-secondary">
                <strong>Example for Avocados (48ct case):</strong><br/>
                • Base Unit: Individual (Each) - 1.0 conversion<br/>
                • Case: 48 individual avocados - 48.0 conversion<br/>
                • Half Case: 24 individual avocados - 24.0 conversion<br/>
                • 10-Count: 10 individual avocados - 10.0 conversion
              </p>
            </div>

            <div className="space-y-4">
              {productUnits.map((unit, index) => (
                <div key={unit.id} className="grid md:grid-cols-6 gap-4 p-4 border border-artdeco-accent border-opacity-20 rounded-lg bg-artdeco-surface">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-artdeco-secondary mb-1">
                      Unit Name {unit.is_base_unit ? '(Base Unit)' : ''}
                    </label>
                    <input
                      type="text"
                      value={unit.unit_name}
                      onChange={(e) => updateUnit(unit.id, 'unit_name', e.target.value)}
                      disabled={unit.is_base_unit}
                      className="w-full border border-artdeco-accent rounded px-2 py-1 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-1 focus:ring-artdeco-accent disabled:opacity-50"
                      placeholder="e.g., Case, Half Case"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-artdeco-secondary mb-1">
                      Abbreviation
                    </label>
                    <input
                      type="text"
                      value={unit.unit_abbreviation}
                      onChange={(e) => updateUnit(unit.id, 'unit_abbreviation', e.target.value)}
                      disabled={unit.is_base_unit}
                      className="w-full border border-artdeco-accent rounded px-2 py-1 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-1 focus:ring-artdeco-accent disabled:opacity-50"
                      placeholder="e.g., cs, 1/2cs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-artdeco-secondary mb-1">
                      = Base Units
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={unit.conversion_to_base}
                      onChange={(e) => updateUnit(unit.id, 'conversion_to_base', parseFloat(e.target.value) || 1)}
                      disabled={unit.is_base_unit}
                      className="w-full border border-artdeco-accent rounded px-2 py-1 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-1 focus:ring-artdeco-accent disabled:opacity-50"
                      placeholder="48"
                    />
                  </div>

                  <div className="flex items-center gap-4 pt-6">
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={unit.is_purchasable}
                        onChange={(e) => updateUnit(unit.id, 'is_purchasable', e.target.checked)}
                        className="rounded border-artdeco-accent text-artdeco-accent focus:ring-artdeco-accent"
                      />
                      <label className="text-xs text-artdeco-secondary">Buy</label>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={unit.is_sellable}
                        onChange={(e) => updateUnit(unit.id, 'is_sellable', e.target.checked)}
                        className="rounded border-artdeco-accent text-artdeco-accent focus:ring-artdeco-accent"
                      />
                      <label className="text-xs text-artdeco-secondary">Sell</label>
                    </div>
                  </div>

                  <div className="flex items-center pt-6">
                    {!unit.is_base_unit && (
                      <button
                        type="button"
                        onClick={() => removeUnit(unit.id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {productUnits.length === 1 && (
              <div className="text-center text-sm text-artdeco-secondary opacity-70 mt-4">
                Add additional units like cases, half-cases, dozens, etc. to allow flexible ordering
              </div>
            )}
          </div>

          {/* Inventory Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Package size={20} />
              Inventory Details
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Current Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productData.quantity}
                  onChange={(e) => handleInputChange('quantity', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Initial stock quantity"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Storage Location
                </label>
                <div className="relative">
                  <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <select
                    value={productData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    {locations.map(loc => (
                      <option key={loc} value={loc}>{loc.replace('_', ' ').toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Minimum Stock Level
                </label>
                <div className="relative">
                  <AlertTriangle size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productData.minimum_stock}
                    onChange={(e) => handleInputChange('minimum_stock', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Low stock alert level"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Maximum Stock Level
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productData.maximum_stock}
                  onChange={(e) => handleInputChange('maximum_stock', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Maximum stock capacity"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Reorder Point
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productData.reorder_point}
                  onChange={(e) => handleInputChange('reorder_point', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="When to reorder"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Shelf Life (Days)
                </label>
                <input
                  type="number"
                  min="0"
                  value={productData.shelf_life_days}
                  onChange={(e) => handleInputChange('shelf_life_days', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Days until expiration"
                />
              </div>
            </div>
          </div>

          {/* Storage Requirements */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
              Storage Requirements
            </h2>

            <textarea
              rows={3}
              value={productData.storage_requirements}
              onChange={(e) => handleInputChange('storage_requirements', e.target.value)}
              className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
              placeholder="Special storage requirements (temperature, humidity, etc.)"
            />
          </div>

          {/* Notes */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
              Additional Notes
            </h2>

            <textarea
              rows={4}
              value={productData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
              placeholder="Any additional notes about this product"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-end">
            <button
              onClick={onBack}
              className="art-deco-button-secondary px-8"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading || !isFormValid}
              className="art-deco-button px-8 flex items-center gap-2"
            >
              <Save size={20} />
              {loading ? 'Saving...' : 'Save Product'}
            </button>
          </div>

          {!isFormValid && (
            <div className="text-center text-sm text-red-500">
              Please fill in all required fields (*)
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};