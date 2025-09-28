import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Edit, Package, Scale, Calculator, Save, X } from 'lucide-react';

interface UnitType {
  unit_name: string;
  unit_abbreviation: string;
  conversion_to_base: number;
  is_base_unit: boolean;
  unit_weight?: number; // Weight in lbs for weight-based units
}

interface ProductWithUnits {
  sku: string;
  name: string;
  quantity: number;
  price: number;
  unit_type: string;
  location: string;
  last_updated: string;
  units?: UnitType[];
  base_weight?: number; // Weight per base unit (e.g., lbs per case)
  category?: string;
  barcode_upc?: string;
  barcode_internal?: string;
}

interface ProductDetailProps {
  productSku: string;
  onBack: () => void;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({ productSku, onBack }) => {
  const [product, setProduct] = useState<ProductWithUnits | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProduct, setEditedProduct] = useState<Partial<ProductWithUnits>>({});

  useEffect(() => {
    fetchProductDetails();
  }, [productSku]);

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/api/inventory/${productSku}`);
      if (response.ok) {
        const productData = await response.json();

        // Fetch unit information
        const unitsResponse = await fetch(`http://localhost:8000/api/inventory/${productSku}/units`);
        let units: UnitType[] = [];
        if (unitsResponse.ok) {
          const unitsData = await unitsResponse.json();
          units = unitsData.units || [];
        }

        setProduct({
          ...productData,
          units
        });
      }
    } catch (error) {
      console.error('Failed to fetch product details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!product || !editedProduct) return;

    try {
      // Update stock if changed
      if (editedProduct.quantity !== undefined && editedProduct.quantity !== product.quantity) {
        const adjustment = editedProduct.quantity - product.quantity;
        const response = await fetch(`http://localhost:8000/api/inventory/${productSku}/stock`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quantity_change: adjustment,
            unit_type: product.unit_type,
            reason: `Set count to ${editedProduct.quantity} from product detail page`
          })
        });

        if (!response.ok) {
          throw new Error('Failed to update stock');
        }
      }

      // Update basic product info if changed
      if (editedProduct.price !== undefined) {
        const response = await fetch(`http://localhost:8000/api/inventory/${productSku}/price`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ price: editedProduct.price })
        });

        if (!response.ok) {
          throw new Error('Failed to update price');
        }
      }

      // Update UPC barcode if changed
      if (editedProduct.barcode_upc !== undefined && editedProduct.barcode_upc !== product.barcode_upc) {
        const response = await fetch(`http://localhost:8000/api/barcode/assign`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sku: productSku,
            barcode: editedProduct.barcode_upc,
            type: 'upc'
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.detail || 'Failed to update UPC barcode');
        }
      }

      // Update internal barcode if changed
      if (editedProduct.barcode_internal !== undefined && editedProduct.barcode_internal !== product.barcode_internal) {
        const response = await fetch(`http://localhost:8000/api/barcode/assign`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sku: productSku,
            barcode: editedProduct.barcode_internal,
            type: 'internal'
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.detail || 'Failed to update internal barcode');
        }
      }

      // Force refresh inventory cache and get updated values
      await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });

      // Refresh product data
      await fetchProductDetails();
      setIsEditing(false);
      setEditedProduct({});
    } catch (error) {
      console.error('Failed to save changes:', error);
      alert(`Failed to save changes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const calculateInventoryByUnit = (baseQuantity: number, targetUnit: UnitType) => {
    if (targetUnit.is_base_unit) {
      return baseQuantity;
    }
    return baseQuantity / targetUnit.conversion_to_base;
  };

  const calculateWeightInventory = (baseQuantity: number, baseWeight?: number) => {
    if (!baseWeight) return null;
    return baseQuantity * baseWeight;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-artdeco-primary">Loading product details...</div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-red-400">Product not found</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-6"
        >
          <button
            onClick={onBack}
            className="art-deco-button-secondary p-2"
            title="Back to Products"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-3xl font-bold text-artdeco-primary font-display">
            {product.name}
          </h1>
          <span className="text-artdeco-secondary font-mono">
            {product.sku}
          </span>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="art-deco-card"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-artdeco-primary flex items-center gap-2">
                  <Package size={20} />
                  Product Information
                </h2>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="art-deco-button-secondary p-2"
                  title={isEditing ? "Cancel" : "Edit"}
                >
                  {isEditing ? <X size={16} /> : <Edit size={16} />}
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">SKU</label>
                  <div className="font-mono text-artdeco-primary font-semibold">
                    {product.sku}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Name</label>
                  <div className="text-artdeco-primary font-semibold">
                    {product.name}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Current Stock</label>
                  {isEditing ? (
                    <div className="flex gap-2 items-end">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editedProduct.quantity ?? product.quantity}
                        onChange={(e) => setEditedProduct(prev => ({ ...prev, quantity: parseFloat(e.target.value) }))}
                        className="art-deco-input flex-1"
                        placeholder="Stock quantity"
                      />
                      <div className="text-artdeco-secondary pb-2 text-sm">
                        {product.unit_type}
                      </div>
                    </div>
                  ) : (
                    <div className="text-2xl font-bold text-artdeco-primary">
                      {product.quantity} {product.unit_type}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Price per Unit</label>
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      value={editedProduct.price ?? product.price}
                      onChange={(e) => setEditedProduct(prev => ({ ...prev, price: parseFloat(e.target.value) }))}
                      className="art-deco-input w-full"
                      placeholder="Price"
                    />
                  ) : (
                    <div className="text-xl font-bold text-gold-500">
                      ${product.price.toFixed(2)}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Location</label>
                  <div className="text-artdeco-primary">
                    {product.location}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">UPC Barcode</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedProduct.barcode_upc ?? product.barcode_upc ?? ''}
                      onChange={(e) => setEditedProduct(prev => ({ ...prev, barcode_upc: e.target.value }))}
                      className="art-deco-input w-full"
                      placeholder="UPC Barcode (e.g., 123456789012)"
                    />
                  ) : (
                    <div className="text-artdeco-primary font-mono">
                      {product.barcode_upc || 'Not assigned'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Internal Barcode</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedProduct.barcode_internal ?? product.barcode_internal ?? ''}
                      onChange={(e) => setEditedProduct(prev => ({ ...prev, barcode_internal: e.target.value }))}
                      className="art-deco-input w-full"
                      placeholder="Internal barcode (custom)"
                    />
                  ) : (
                    <div className="text-artdeco-primary font-mono">
                      {product.barcode_internal || 'Not assigned'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Last Updated</label>
                  <div className="text-artdeco-secondary text-sm">
                    {new Date(product.last_updated).toLocaleString()}
                  </div>
                </div>

                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <button
                      onClick={handleSave}
                      className="art-deco-button flex-1 flex items-center gap-2"
                    >
                      <Save size={16} />
                      Save Changes
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditedProduct({});
                      }}
                      className="art-deco-button-secondary flex-1"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Unit Conversions Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="art-deco-card"
          >
            <div className="p-6">
              <h2 className="text-xl font-bold text-artdeco-primary flex items-center gap-2 mb-4">
                <Calculator size={20} />
                Unit Conversions
              </h2>

              {product.units && product.units.length > 0 ? (
                <div className="space-y-3">
                  {product.units.map((unit, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded border ${
                        unit.is_base_unit
                          ? 'border-gold-500 bg-gold-500 bg-opacity-10'
                          : 'border-artdeco-secondary border-opacity-20 bg-slate-800 bg-opacity-30'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-semibold text-artdeco-primary">
                            {unit.unit_name}
                          </div>
                          <div className="text-sm text-artdeco-secondary">
                            {unit.unit_abbreviation}
                            {unit.is_base_unit && ' (Base Unit)'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-artdeco-primary">
                            {calculateInventoryByUnit(product.quantity, unit).toFixed(2)}
                          </div>
                          <div className="text-xs text-artdeco-secondary">
                            {unit.conversion_to_base !== 1 &&
                              `1:${unit.conversion_to_base} ratio`
                            }
                          </div>
                        </div>
                      </div>
                      {unit.unit_weight && (
                        <div className="mt-2 text-sm text-artdeco-secondary">
                          Weight: {unit.unit_weight} lbs per {unit.unit_abbreviation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-artdeco-secondary py-8">
                  <Calculator size={48} className="mx-auto mb-2 opacity-50" />
                  <p>No unit conversions configured</p>
                  <p className="text-sm mt-2">Add unit types to enable multi-unit tracking</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Weight-Based Inventory Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="art-deco-card lg:col-span-2"
          >
            <div className="p-6">
              <h2 className="text-xl font-bold text-artdeco-primary flex items-center gap-2 mb-4">
                <Scale size={20} />
                Weight-Based Inventory
              </h2>

              {product.base_weight ? (
                <div className="bg-slate-800 bg-opacity-30 p-4 rounded border border-artdeco-secondary border-opacity-20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm text-artdeco-secondary mb-1">Base Weight</label>
                      <div className="text-lg font-semibold text-artdeco-primary">
                        {product.base_weight} lbs per {product.unit_type}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-artdeco-secondary mb-1">Total Weight</label>
                      <div className="text-lg font-semibold text-gold-500">
                        {calculateWeightInventory(product.quantity, product.base_weight)?.toFixed(2) || 'N/A'} lbs
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-artdeco-secondary mb-1">Weight Value</label>
                      <div className="text-lg font-semibold text-green-400">
                        ${((calculateWeightInventory(product.quantity, product.base_weight) || 0) * (product.price / (product.base_weight || 1))).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-artdeco-secondary py-8">
                  <Scale size={48} className="mx-auto mb-2 opacity-50" />
                  <p>No weight information configured</p>
                  <p className="text-sm mt-2">Add base weight to enable weight-based calculations</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};