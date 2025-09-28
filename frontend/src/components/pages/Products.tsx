import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  Eye,
  Edit,
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart,
  Trash2,
  Hash,
} from 'lucide-react';
import { inventoryApi, InventoryUtils, type InventoryItem, type FractionalQuantity } from '../../services/api';
import { FractionalQuantityInput } from '../ui/FractionalQuantityInput';
import { UnitSelector } from '../ui/UnitSelector';

interface ProductWithStats extends InventoryItem {
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  cost_price: number;
  sale_price: number;
}

interface ProductsProps {
  onNavigate?: (page: string) => void;
}

export const Products: React.FC<ProductsProps> = ({ onNavigate }) => {
  const [products, setProducts] = useState<ProductWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showStockModal, setShowStockModal] = useState<ProductWithStats | null>(null);
  const [showPriceModal, setShowPriceModal] = useState<ProductWithStats | null>(null);
  const [showEditModal, setShowEditModal] = useState<ProductWithStats | null>(null);
  const [stockAdjustment, setStockAdjustment] = useState('');
  const [fractionalAdjustment, setFractionalAdjustment] = useState<FractionalQuantity>({ whole: 0, numerator: 0, denominator: 1 });
  const [adjustmentUnit, setAdjustmentUnit] = useState('case');
  const [newPrice, setNewPrice] = useState('');
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editUnit, setEditUnit] = useState('case');
  const [productUnits, setProductUnits] = useState<{[sku: string]: any[]}>({});
  const [showSetCountModal, setShowSetCountModal] = useState<ProductWithStats | null>(null);
  const [newCount, setNewCount] = useState('');

  // Fallback mock data for when API is unavailable
  const mockProducts: ProductWithStats[] = [
    {
      sku: 'CUC-001',
      name: 'Fresh Cucumbers',
      quantity: 45.0,
      price: 2.50,
      unit_type: 'case',
      location: 'warehouse',
      last_updated: new Date().toISOString(),
      status: 'in-stock',
      cost_price: 1.88,
      sale_price: 2.50,
    },
    {
      sku: 'CAR-001',
      name: 'Orange Carrots',
      quantity: 20.0,
      price: 3.75,
      unit_type: 'pound',
      location: 'warehouse',
      last_updated: new Date().toISOString(),
      status: 'in-stock',
      cost_price: 2.81,
      sale_price: 3.75,
    },
    {
      sku: 'PEP-001',
      name: 'Red Bell Peppers',
      quantity: 2.5,
      fractional_quantity: { whole: 2, numerator: 1, denominator: 2 },
      price: 4.25,
      unit_type: 'case',
      location: 'warehouse',
      last_updated: new Date().toISOString(),
      status: 'low-stock',
      cost_price: 3.19,
      sale_price: 4.25,
    },
    {
      sku: 'PIN-001',
      name: 'Fresh Pineapples',
      quantity: 15.0,
      price: 5.50,
      unit_type: 'each',
      location: 'warehouse',
      last_updated: new Date().toISOString(),
      status: 'in-stock',
      cost_price: 4.13,
      sale_price: 5.50,
    },
    {
      sku: 'TOM-001',
      name: 'Roma Tomatoes',
      quantity: 0.0,
      price: 3.25,
      unit_type: 'case',
      location: 'warehouse',
      last_updated: new Date().toISOString(),
      status: 'out-of-stock',
      cost_price: 2.44,
      sale_price: 3.25,
    },
  ];

  // Fetch data on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const inventoryData = await inventoryApi.getItems();

        // Use real API data - API returns array directly in response.data
        if (inventoryData.data && inventoryData.data.length > 0) {
          const productsWithStats: ProductWithStats[] = inventoryData.data.map((item: any) => ({
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            unit_type: item.unit_type,
            location: item.location,
            last_updated: item.last_updated,
            product_id: 0, // API doesn't provide product_id, use 0 as placeholder
            status: item.quantity === 0 ? 'out-of-stock' : item.quantity < 5 ? 'low-stock' : 'in-stock',
            cost_price: item.price * 0.75,
            sale_price: item.price,
          }));
          setProducts(productsWithStats);
          console.log('Successfully loaded inventory data from API:', productsWithStats.length, 'items');

          // Load units for each product
          loadProductUnits(productsWithStats);
        } else {
          // Use mock data only if API truly returns empty
          console.log('API returned empty data, using mock data');
          setProducts(mockProducts);
        }
      } catch (error) {
        console.error('Failed to fetch inventory:', error);
        setProducts(mockProducts); // Fallback to mock data
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Load units for each product
  const loadProductUnits = async (products: ProductWithStats[]) => {
    const unitsMap: {[sku: string]: any[]} = {};

    // Load units for each product (in batches to avoid overwhelming the API)
    for (const product of products) {
      try {
        const response = await fetch(`http://localhost:8000/api/inventory/${product.sku}/units`);
        if (response.ok) {
          const data = await response.json();
          unitsMap[product.sku] = data.units;
        }
      } catch (error) {
        console.error(`Failed to load units for ${product.sku}:`, error);
      }
    }

    setProductUnits(unitsMap);
  };

  // Convert base quantity to other units for display
  const getUnitConversions = (product: ProductWithStats) => {
    const units = productUnits[product.sku];
    if (!units || units.length === 0) return [];

    const baseUnit = units.find(u => u.is_base_unit);
    if (!baseUnit) return [];

    const conversions = [];
    for (const unit of units) {
      const quantityInThisUnit = product.quantity / unit.conversion_to_base;
      if (quantityInThisUnit >= 0.01) { // Only show if meaningful quantity
        conversions.push({
          quantity: quantityInThisUnit,
          unit_name: unit.unit_name,
          unit_abbreviation: unit.unit_abbreviation,
          is_base_unit: unit.is_base_unit
        });
      }
    }

    // Sort by conversion rate (largest units first)
    return conversions.sort((a, b) => {
      const aUnit = units.find(u => u.unit_abbreviation === a.unit_abbreviation);
      const bUnit = units.find(u => u.unit_abbreviation === b.unit_abbreviation);
      return (bUnit?.conversion_to_base || 0) - (aUnit?.conversion_to_base || 0);
    });
  };

  // Filter products based on search
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate statistics
  const totalProducts = products.length;
  const inStock = products.filter(p => p.status === 'in-stock').length;
  const lowStock = products.filter(p => p.status === 'low-stock').length;
  const outOfStock = products.filter(p => p.status === 'out-of-stock').length;
  const avgMargin = products.length > 0
    ? products.reduce((sum, p) => sum + ((p.sale_price - p.cost_price) / p.sale_price * 100), 0) / products.length
    : 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-stock': return 'bg-green-500';
      case 'low-stock': return 'bg-yellow-500';
      case 'out-of-stock': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const handleStockAdjustment = async () => {
    if (!showStockModal) return;

    let adjustment = 0;
    let newFractionalQuantity: FractionalQuantity | undefined;

    // Use fractional adjustment if provided, otherwise use decimal adjustment
    if (fractionalAdjustment.whole !== 0 || fractionalAdjustment.numerator !== 0) {
      adjustment = InventoryUtils.convertFractionalToDecimal(fractionalAdjustment);
      newFractionalQuantity = fractionalAdjustment;
    } else if (stockAdjustment) {
      adjustment = parseFloat(stockAdjustment);
      newFractionalQuantity = InventoryUtils.convertDecimalToFractional(Math.abs(adjustment));
    } else {
      return;
    }

    const newQuantity = Math.max(0, showStockModal.quantity + adjustment);
    const finalFractionalQuantity = InventoryUtils.convertDecimalToFractional(newQuantity);

    // Update the product in the local state
    setProducts(prev => prev.map(p =>
      p.sku === showStockModal.sku
        ? {
            ...p,
            quantity: newQuantity,
            fractional_quantity: finalFractionalQuantity,
            unit_type: adjustmentUnit,
            status: newQuantity === 0 ? 'out-of-stock' : newQuantity < 5 ? 'low-stock' : 'in-stock'
          }
        : p
    ));

    // Make API call to update inventory
    try {
      const response = await fetch(`http://localhost:8000/api/inventory/${showStockModal.sku}/stock`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quantity_change: adjustment,
          unit_type: adjustmentUnit,
          reason: 'Manual stock adjustment'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Stock updated successfully:', result);

        // Force refresh inventory cache and get updated values
        await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });
        const inventoryData = await inventoryApi.getItems();
        if (inventoryData.data && inventoryData.data.length > 0) {
          const productsWithStats: ProductWithStats[] = inventoryData.data.map((item: any) => ({
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            unit_type: item.unit_type,
            location: item.location,
            last_updated: item.last_updated,
            product_id: 0,
            status: item.quantity === 0 ? 'out-of-stock' : item.quantity < 5 ? 'low-stock' : 'in-stock',
            cost_price: item.price * 0.75,
            sale_price: item.price,
          }));
          setProducts(productsWithStats);
        }
      } else {
        const error = await response.json();
        console.error('Failed to update stock:', error);
        alert('Failed to update stock: ' + error.detail);
      }
    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Error updating stock: ' + error);
    }

    // Close modals and reset
    setShowStockModal(null);
    setSelectedProduct(null);
    setStockAdjustment('');
    setFractionalAdjustment({ whole: 0, numerator: 0, denominator: 1 });
  };

  const handlePriceUpdate = async () => {
    if (!showPriceModal || !newPrice) return;

    const price = parseFloat(newPrice);
    if (price <= 0) return;

    // Update the product in the local state
    setProducts(prev => prev.map(p =>
      p.sku === showPriceModal.sku
        ? { ...p, price, sale_price: price, cost_price: price * 0.75 }
        : p
    ));

    // Make API call to update price
    try {
      const response = await fetch(`http://localhost:8000/api/inventory/${showPriceModal.sku}/price`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          price: price
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Price updated successfully:', result);

        // Force refresh inventory cache and get updated values
        await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });
        const inventoryData = await inventoryApi.getItems();
        if (inventoryData.data && inventoryData.data.length > 0) {
          const productsWithStats: ProductWithStats[] = inventoryData.data.map((item: any) => ({
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            unit_type: item.unit_type,
            location: item.location,
            last_updated: item.last_updated,
            product_id: 0,
            status: item.quantity === 0 ? 'out-of-stock' : item.quantity < 5 ? 'low-stock' : 'in-stock',
            cost_price: item.price * 0.75,
            sale_price: item.price,
          }));
          setProducts(productsWithStats);
        }
      } else {
        const error = await response.json();
        console.error('Failed to update price:', error);
        alert('Failed to update price: ' + error.detail);
      }
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Error updating price: ' + error);
    }

    // Close modals and reset
    setShowPriceModal(null);
    setSelectedProduct(null);
    setNewPrice('');
  };

  // Quick stock adjustment for voice commands and mobile use
  const handleQuickStockAdjustment = async (product: ProductWithStats, adjustment: number) => {
    try {
      // Update local state immediately for better UX
      const newQuantity = Math.max(0, product.quantity + adjustment);
      setProducts(prev => prev.map(p =>
        p.sku === product.sku
          ? {
              ...p,
              quantity: newQuantity,
              status: newQuantity === 0 ? 'out-of-stock' : newQuantity < 5 ? 'low-stock' : 'in-stock'
            }
          : p
      ));

      // Make API call to update inventory
      const response = await fetch(`http://localhost:8000/api/inventory/${product.sku}/stock`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quantity_change: adjustment,
          unit_type: product.unit_type,
          reason: `Quick adjustment: ${adjustment > 0 ? '+' : ''}${adjustment} ${product.unit_type}(s)`
        })
      });

      if (response.ok) {
        console.log(`Stock adjusted for ${product.name}: ${adjustment > 0 ? '+' : ''}${adjustment}`);

        // Force refresh inventory cache and get updated values
        await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });
        const inventoryData = await inventoryApi.getItems();
        if (inventoryData.data && inventoryData.data.length > 0) {
          const productsWithStats: ProductWithStats[] = inventoryData.data.map((item: any) => ({
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            unit_type: item.unit_type,
            location: item.location,
            last_updated: item.last_updated,
            product_id: 0,
            status: item.quantity === 0 ? 'out-of-stock' : item.quantity < 5 ? 'low-stock' : 'in-stock',
            cost_price: item.price * 0.75,
            sale_price: item.price,
          }));
          setProducts(productsWithStats);
        }
      } else {
        // Revert local state on failure
        setProducts(prev => prev.map(p =>
          p.sku === product.sku ? { ...p, quantity: product.quantity } : p
        ));

        const error = await response.json();
        console.error('Failed to adjust stock:', error);
        alert(`Failed to adjust stock: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error adjusting stock:', error);
      alert('Error adjusting stock: ' + error);

      // Revert local state on error
      setProducts(prev => prev.map(p =>
        p.sku === product.sku ? { ...p, quantity: product.quantity } : p
      ));
    }
  };

  const handleEditProduct = async () => {
    if (!showEditModal || !editName || !editPrice) return;

    const price = parseFloat(editPrice);
    if (price <= 0) return;

    // For now, we'll update the price. Later we can add name/unit editing if the API supports it
    try {
      const response = await fetch(`http://localhost:8000/api/inventory/${showEditModal.sku}/price`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          price: price
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Product updated successfully:', result);

        // Force refresh inventory cache and get updated values
        await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });
        const inventoryData = await inventoryApi.getItems();
        if (inventoryData.data && inventoryData.data.length > 0) {
          const productsWithStats: ProductWithStats[] = inventoryData.data.map((item: any) => ({
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            unit_type: item.unit_type,
            location: item.location,
            last_updated: item.last_updated,
            product_id: 0,
            status: item.quantity === 0 ? 'out-of-stock' : item.quantity < 5 ? 'low-stock' : 'in-stock',
            cost_price: item.price * 0.75,
            sale_price: item.price,
          }));
          setProducts(productsWithStats);
        }
      } else {
        const error = await response.json();
        console.error('Failed to update product:', error);
        alert('Failed to update product: ' + error.detail);
      }
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Error updating product: ' + error);
    }

    // Close modals and reset
    setShowEditModal(null);
    setSelectedProduct(null);
    setEditName('');
    setEditPrice('');
    setEditUnit('case');
  };

  const handleDeleteProduct = async (product: ProductWithStats) => {
    if (!confirm(`Are you sure you want to delete "${product.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/api/inventory/${product.sku}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Product deleted successfully:', result);

        // Remove product from local state
        setProducts(prev => prev.filter(p => p.sku !== product.sku));
      } else {
        const error = await response.json();
        console.error('Failed to delete product:', error);
        alert('Failed to delete product: ' + error.detail);
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Error deleting product: ' + error);
    }
  };

  const handleSetCount = async () => {
    if (!showSetCountModal || newCount === '') return;

    const targetCount = parseFloat(newCount);
    if (isNaN(targetCount) || targetCount < 0) {
      alert('Please enter a valid count (0 or greater)');
      return;
    }

    const adjustment = targetCount - showSetCountModal.quantity;
    const finalFractionalQuantity = InventoryUtils.convertDecimalToFractional(targetCount);

    // Update the product in the local state
    setProducts(prev => prev.map(p =>
      p.sku === showSetCountModal.sku
        ? {
            ...p,
            quantity: targetCount,
            fractional_quantity: finalFractionalQuantity,
            status: targetCount === 0 ? 'out-of-stock' : targetCount < 5 ? 'low-stock' : 'in-stock'
          }
        : p
    ));

    // Make API call to update inventory
    try {
      const response = await fetch(`http://localhost:8000/api/inventory/${showSetCountModal.sku}/stock`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quantity_change: adjustment,
          unit_type: showSetCountModal.unit_type,
          reason: `Set count to ${targetCount}`
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Stock updated successfully:', result);

        // Force refresh inventory cache and get updated values
        await fetch('http://localhost:8000/api/inventory/refresh', { method: 'POST' });

        // Fetch fresh data from the API
        const inventoryResponse = await fetch('http://localhost:8000/api/inventory');
        if (inventoryResponse.ok) {
          const updatedInventory = await inventoryResponse.json();
          setProducts(updatedInventory);
        }
      } else {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error('Failed to update inventory');
      }
    } catch (error) {
      console.error('Error updating inventory:', error);
      alert('Error updating inventory: ' + error);

      // Revert local state on error
      setProducts(prev => prev.map(p =>
        p.sku === showSetCountModal.sku ? { ...p, quantity: showSetCountModal.quantity } : p
      ));
    }

    // Close modal and reset
    setShowSetCountModal(null);
    setNewCount('');
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pt-32 pb-12 px-6"
      >
        <div className="container mx-auto text-center">
          <div className="art-deco-card p-12">
            <div className="text-artdeco-secondary">Loading inventory...</div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center"
        >
          <h1 className="section-title">Inventory Management</h1>
          <button
            onClick={() => onNavigate?.('create-product')}
            className="art-deco-button flex items-center gap-2"
          >
            <Plus size={20} />
            Add Item
          </button>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="art-deco-card p-6"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gold-500" size={20} />
            <input
              type="text"
              placeholder="Search inventory by name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="art-deco-input pl-10 w-full"
            />
          </div>
        </motion.div>

        {/* Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 lg:grid-cols-5 gap-6"
        >
          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Total Items</p>
                <p className="metric-value">{totalProducts}</p>
              </div>
              <Package className="text-gold-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">In Stock</p>
                <p className="metric-value">{inStock}</p>
              </div>
              <TrendingUp className="text-green-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Low Stock</p>
                <p className="metric-value">{lowStock}</p>
              </div>
              <AlertTriangle className="text-yellow-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Out of Stock</p>
                <p className="metric-value">{outOfStock}</p>
              </div>
              <TrendingDown className="text-red-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Avg Cost Margin</p>
                <p className="metric-value">{avgMargin.toFixed(1)}%</p>
              </div>
              <BarChart className="text-blue-500" size={32} />
            </div>
          </div>
        </motion.div>

        {/* Products Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="art-deco-card overflow-hidden"
        >
          <div className="p-6 border-b border-gold-500 border-opacity-20">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-artdeco-primary font-display">
                Inventory Overview
              </h3>
              <div className="text-artdeco-secondary">
                Showing {filteredProducts.length} of {totalProducts} items
              </div>
            </div>
          </div>

          <div className="art-deco-table">
            <table className="w-full">
              <thead>
                <tr className="art-deco-table th">
                  <th className="text-left p-4">Item</th>
                  <th className="text-left p-4">SKU</th>
                  <th className="text-left p-4">Quantity</th>
                  <th className="text-left p-4">Cost</th>
                  <th className="text-left p-4">Sale Price</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr
                    key={product.sku}
                    className={`art-deco-table td hover:bg-gold-500 hover:bg-opacity-5 transition-colors ${
                      product.status === 'out-of-stock' ? 'bg-red-500 bg-opacity-5' :
                      product.status === 'low-stock' ? 'bg-yellow-500 bg-opacity-5' : ''
                    }`}
                  >
                    <td className="p-4">
                      <div>
                        <button
                          onClick={() => onNavigate && onNavigate(`product-detail/${product.sku}`)}
                          className="font-semibold text-artdeco-primary hover:text-gold-500 transition-colors text-left cursor-pointer"
                          title="View product details"
                        >
                          {product.name}
                        </button>
                        <div className="text-sm text-artdeco-secondary opacity-70">
                          {product.location}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-mono text-artdeco-secondary">
                        {product.sku}
                      </span>
                    </td>
                    <td className="p-4">
                      <div>
                        {(() => {
                          const conversions = getUnitConversions(product);
                          if (conversions.length > 0) {
                            return (
                              <>
                                <div className="font-semibold text-artdeco-primary">
                                  {conversions[0]?.quantity >= 1
                                    ? Math.floor(conversions[0].quantity * 100) / 100
                                    : (conversions[0]?.quantity || 0).toFixed(2)
                                  } {conversions[0]?.unit_abbreviation}
                                </div>
                                {conversions.length > 1 && (
                                  <div className="text-xs text-artdeco-secondary opacity-70">
                                    {conversions.slice(1).map((conv, idx) =>
                                      `${conv.quantity >= 1
                                        ? Math.floor(conv.quantity * 100) / 100
                                        : conv.quantity.toFixed(2)
                                      } ${conv.unit_abbreviation}`
                                    ).join(' • ')}
                                  </div>
                                )}
                              </>
                            );
                          } else {
                            return (
                              <div className="font-semibold text-artdeco-primary">
                                {product.fractional_quantity ?
                                  InventoryUtils.formatFractionalQuantity(product.fractional_quantity) :
                                  product.quantity
                                } {product.unit_type}
                              </div>
                            );
                          }
                        })()}
                        {product.status === 'low-stock' && (
                          <div className="text-xs text-yellow-500">Low Stock Alert</div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-artdeco-secondary">
                        ${product.cost_price.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-artdeco-primary">
                        ${product.sale_price.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getStatusColor(product.status)}`}>
                        {product.status.replace('-', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        {/* Quick Stock Actions - Voice Friendly */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleQuickStockAdjustment(product, -1)}
                            className="px-2 py-1 text-xs bg-red-500 bg-opacity-20 text-red-400 hover:bg-opacity-30 rounded transition-colors"
                            title="Remove 1 case"
                          >
                            -1
                          </button>
                          <button
                            onClick={() => handleQuickStockAdjustment(product, +1)}
                            className="px-2 py-1 text-xs bg-green-500 bg-opacity-20 text-green-400 hover:bg-opacity-30 rounded transition-colors"
                            title="Add 1 case"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => handleQuickStockAdjustment(product, +5)}
                            className="px-2 py-1 text-xs bg-green-500 bg-opacity-20 text-green-400 hover:bg-opacity-30 rounded transition-colors"
                            title="Add 5 cases"
                          >
                            +5
                          </button>
                        </div>
                        {/* Main Action Buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            className="p-1 text-artdeco-secondary hover:text-gold-500 transition-colors"
                            title="View Details"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setShowStockModal(product);
                              setStockAdjustment('');
                              setAdjustmentUnit(product.unit_type);
                            }}
                            className="p-1 text-artdeco-secondary hover:text-blue-400 transition-colors"
                            title="Adjust Stock"
                          >
                            <Package size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setShowPriceModal(product);
                              setNewPrice(product.sale_price.toString());
                            }}
                            className="p-1 text-artdeco-secondary hover:text-green-400 transition-colors"
                            title="Update Price"
                          >
                            <BarChart size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setShowEditModal(product);
                              setEditName(product.name);
                              setEditPrice(product.sale_price.toString());
                              setEditUnit(product.unit_type);
                            }}
                            className="p-1 text-artdeco-secondary hover:text-gold-500 transition-colors"
                            title="Edit Item"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => {
                              setShowSetCountModal(product);
                              setNewCount(product.quantity.toString());
                            }}
                            className="p-1 text-artdeco-secondary hover:text-purple-400 transition-colors"
                            title="Set Count"
                          >
                            <Hash size={14} />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Product Detail Modal */}
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedProduct(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-2xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-2xl font-bold text-artdeco-primary font-display">
                      {selectedProduct.name}
                    </h3>
                    <p className="text-artdeco-secondary">{selectedProduct.sku}</p>
                  </div>
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-3xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Current Stock:</span>
                      <span className="font-semibold text-artdeco-primary">
                        {selectedProduct.quantity} {selectedProduct.unit_type}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Cost Price:</span>
                      <span className="font-semibold text-artdeco-primary">
                        ${selectedProduct.cost_price.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Sale Price:</span>
                      <span className="font-semibold text-artdeco-primary">
                        ${selectedProduct.sale_price.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Location:</span>
                      <span className="font-semibold text-artdeco-primary">
                        {selectedProduct.location}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Status:</span>
                      <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getStatusColor(selectedProduct.status)}`}>
                        {selectedProduct.status.replace('-', ' ').toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-artdeco-secondary">Last Updated:</span>
                      <span className="font-semibold text-artdeco-primary">
                        {new Date(selectedProduct.last_updated || '').toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="border-t border-gold-500 border-opacity-20 pt-6">
                  <h4 className="text-lg font-bold text-artdeco-primary mb-4">Quick Actions</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        setShowStockModal(selectedProduct);
                        setStockAdjustment('');
                      }}
                      className="art-deco-button flex-1"
                    >
                      Adjust Stock
                    </button>
                    <button
                      onClick={() => {
                        setShowPriceModal(selectedProduct);
                        setNewPrice(selectedProduct?.price.toString() || '');
                      }}
                      className="art-deco-button flex-1"
                    >
                      Update Price
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Stock Adjustment Modal */}
        {showStockModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowStockModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-artdeco-primary font-display">
                      Adjust Stock
                    </h3>
                    <p className="text-artdeco-secondary">{showStockModal.name}</p>
                  </div>
                  <button
                    onClick={() => setShowStockModal(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Current Stock:</label>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {showStockModal.fractional_quantity ?
                      InventoryUtils.formatFractionalQuantity(showStockModal.fractional_quantity) :
                      showStockModal.quantity
                    } {showStockModal.unit_type}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Adjustment Unit
                  </label>
                  {productUnits[showStockModal.sku] ? (
                    <select
                      value={adjustmentUnit}
                      onChange={(e) => setAdjustmentUnit(e.target.value)}
                      className="art-deco-input w-full mb-4"
                    >
                      {productUnits[showStockModal.sku].map((unit: any) => (
                        <option key={unit.unit_abbreviation} value={unit.unit_abbreviation}>
                          {unit.unit_name} ({unit.unit_abbreviation})
                          {unit.conversion_to_base !== 1.0 && ` - ${unit.conversion_to_base} base units`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <UnitSelector
                      value={adjustmentUnit}
                      onChange={setAdjustmentUnit}
                      className="mb-4"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Stock Adjustment (+ to add, - to remove)
                  </label>
                  <FractionalQuantityInput
                    value={fractionalAdjustment}
                    onChange={setFractionalAdjustment}
                    placeholder="Enter adjustment amount"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Or use decimal adjustment:
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={stockAdjustment}
                    onChange={(e) => setStockAdjustment(e.target.value)}
                    className="art-deco-input w-full"
                    placeholder="e.g., +1.5 or -0.75"
                  />
                </div>

                {(stockAdjustment || fractionalAdjustment.whole !== 0 || fractionalAdjustment.numerator !== 0) && (
                  <div className="p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg">
                    <div className="text-sm text-artdeco-secondary">New Stock Level:</div>
                    <div className="text-lg font-semibold text-artdeco-primary">
                      {(() => {
                        const adjustment = fractionalAdjustment.whole !== 0 || fractionalAdjustment.numerator !== 0
                          ? InventoryUtils.convertFractionalToDecimal(fractionalAdjustment)
                          : parseFloat(stockAdjustment || '0');
                        const newQuantity = Math.max(0, showStockModal.quantity + adjustment);
                        const newFractional = InventoryUtils.convertDecimalToFractional(newQuantity);
                        return InventoryUtils.formatFractionalQuantity(newFractional);
                      })()} {adjustmentUnit}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleStockAdjustment}
                    disabled={!stockAdjustment && fractionalAdjustment.whole === 0 && fractionalAdjustment.numerator === 0}
                    className="art-deco-button flex-1"
                  >
                    Update Stock
                  </button>
                  <button
                    onClick={() => setShowStockModal(null)}
                    className="art-deco-button-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Price Update Modal */}
        {showPriceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPriceModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-artdeco-primary font-display">
                      Update Price
                    </h3>
                    <p className="text-artdeco-secondary">{showPriceModal.name}</p>
                  </div>
                  <button
                    onClick={() => setShowPriceModal(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Current Price:</label>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    ${showPriceModal.price.toFixed(2)}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    New Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Enter new price"
                    autoFocus
                  />
                </div>

                {newPrice && parseFloat(newPrice) > 0 && (
                  <div className="p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg">
                    <div className="text-sm text-artdeco-secondary">New Total Value:</div>
                    <div className="text-lg font-semibold text-artdeco-primary">
                      Sale: ${parseFloat(newPrice).toFixed(2)} | Cost: ${(parseFloat(newPrice) * 0.75).toFixed(2)}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handlePriceUpdate}
                    disabled={!newPrice || parseFloat(newPrice) <= 0}
                    className="art-deco-button flex-1"
                  >
                    Update Price
                  </button>
                  <button
                    onClick={() => setShowPriceModal(null)}
                    className="art-deco-button-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Edit Product Modal */}
        {showEditModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowEditModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-artdeco-primary font-display">
                      Edit Product
                    </h3>
                    <p className="text-artdeco-secondary">{showEditModal.sku}</p>
                  </div>
                  <button
                    onClick={() => setShowEditModal(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Current Name:</label>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {showEditModal.name}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="art-deco-input w-full"
                    placeholder="Enter product name"
                  />
                  <div className="text-xs text-artdeco-secondary opacity-70 mt-1">
                    Note: Name changes require backend support (coming soon)
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Price per Unit ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="art-deco-input w-full"
                    placeholder="Enter price"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Unit Type
                  </label>
                  <UnitSelector
                    value={editUnit}
                    onChange={setEditUnit}
                    disabled={true}
                  />
                  <div className="text-xs text-artdeco-secondary opacity-70 mt-1">
                    Note: Unit changes require backend support (coming soon)
                  </div>
                </div>

                {editPrice && parseFloat(editPrice) > 0 && (
                  <div className="p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg">
                    <div className="text-sm text-artdeco-secondary">New Pricing:</div>
                    <div className="text-lg font-semibold text-artdeco-primary">
                      Sale: ${parseFloat(editPrice).toFixed(2)} | Cost: ${(parseFloat(editPrice) * 0.75).toFixed(2)}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleEditProduct}
                    disabled={!editName || !editPrice || parseFloat(editPrice) <= 0}
                    className="art-deco-button flex-1"
                  >
                    Update Product
                  </button>
                  <button
                    onClick={() => setShowEditModal(null)}
                    className="art-deco-button-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Set Count Modal */}
        {showSetCountModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowSetCountModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-artdeco-primary font-display">
                      Set Inventory Count
                    </h3>
                    <p className="text-artdeco-secondary">{showSetCountModal.name}</p>
                  </div>
                  <button
                    onClick={() => setShowSetCountModal(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-artdeco-secondary mb-1">Current Stock:</label>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {showSetCountModal.fractional_quantity ?
                      InventoryUtils.formatFractionalQuantity(showSetCountModal.fractional_quantity) :
                      showSetCountModal.quantity
                    } {showSetCountModal.unit_type}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    New Count
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newCount}
                    onChange={(e) => setNewCount(e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder={`Enter new count in ${showSetCountModal.unit_type}`}
                    autoFocus
                  />
                </div>

                {newCount && parseFloat(newCount) >= 0 && (
                  <div className="p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg">
                    <div className="text-sm text-artdeco-secondary">Adjustment:</div>
                    <div className="text-lg font-semibold text-artdeco-primary">
                      {parseFloat(newCount) - showSetCountModal.quantity >= 0 ? '+' : ''}
                      {(parseFloat(newCount) - showSetCountModal.quantity).toFixed(2)} {showSetCountModal.unit_type}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleSetCount}
                    disabled={!newCount || parseFloat(newCount) < 0}
                    className="art-deco-button flex-1"
                  >
                    Set Count
                  </button>
                  <button
                    onClick={() => {
                      setShowSetCountModal(null);
                      setNewCount('');
                    }}
                    className="art-deco-button-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

      </div>
    </motion.div>
  );
};