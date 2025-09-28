import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Trash2, Save, Send, Mic, Calendar, User, DollarSign, Printer, Download, X } from 'lucide-react';
import { Customer, invoiceApi, InvoiceCreate, InvoiceItem as ApiInvoiceItem } from '../../services/api';

interface CreateInvoiceProps {
  onBack: () => void;
  selectedCustomerId?: string;
}

interface InvoiceItem {
  id: string;
  product: string;
  sku?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  total: number;
  quantityInput?: string; // Track the input string separately
  unitPriceInput?: string; // Track the input string separately
}

interface Product {
  sku: string;
  name: string;
  price: number;
  unit_type: string;
  units?: {
    unit_name: string;
    unit_abbreviation: string;
    conversion_to_base: number;
    is_base_unit: boolean;
    unit_weight?: number;
  }[];
}

export const CreateInvoice: React.FC<CreateInvoiceProps> = ({ onBack, selectedCustomerId }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [invoiceData, setInvoiceData] = useState({
    invoiceNumber: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    terms: 30,
    notes: '',
    deliveryDate: '',
    deliveryNotes: ''
  });

  const [items, setItems] = useState<InvoiceItem[]>([
    { id: '1', product: '', sku: '', quantity: 1, unit: '', unitPrice: 0, total: 0 }
  ]);

  const [subtotal, setSubtotal] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showPaymentTermsModal, setShowPaymentTermsModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [productSearches, setProductSearches] = useState<{[itemId: string]: string}>({ '1': '' });
  const [showProductDropdowns, setShowProductDropdowns] = useState<{[itemId: string]: boolean}>({ '1': false });

  useEffect(() => {
    loadCustomers();
    loadProducts();
  }, []);

  useEffect(() => {
    calculateTotals();
  }, [items]);

  // Pre-select customer if selectedCustomerId is provided
  useEffect(() => {
    if (selectedCustomerId && customers.length > 0) {
      const customer = customers.find(c => c.customer_id === selectedCustomerId);
      if (customer) {
        setSelectedCustomer(customer);
        setCustomerSearch(customer.business_name);
        console.log('Pre-selected customer for invoice:', customer.business_name);
      }
    }
  }, [selectedCustomerId, customers]);

  // Filter customers based on search
  const filteredCustomers = customers.filter(customer =>
    customer.business_name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    customer.customer_code.toLowerCase().includes(customerSearch.toLowerCase()) ||
    (customer.contact_person && customer.contact_person.toLowerCase().includes(customerSearch.toLowerCase()))
  ).slice(0, 10); // Limit to 10 results

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(customer.business_name);
    setShowCustomerDropdown(false);
  };

  const handleCustomerSearchChange = (value: string) => {
    setCustomerSearch(value);
    setShowCustomerDropdown(value.length > 0);
    // Clear selection if search doesn't match current customer
    if (selectedCustomer && !selectedCustomer.business_name.toLowerCase().includes(value.toLowerCase())) {
      setSelectedCustomer(null);
    }
  };

  // Product search helpers
  const getFilteredProducts = (searchTerm: string) => {
    return products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 10);
  };

  const handleProductSelect = (itemId: string, product: Product) => {
    // Update the item with selected product
    updateItem(itemId, 'sku', product.sku);
    updateItem(itemId, 'product', product.name);
    updateItem(itemId, 'unitPrice', product.price);

    // Update search state
    setProductSearches(prev => ({ ...prev, [itemId]: product.name }));
    setShowProductDropdowns(prev => ({ ...prev, [itemId]: false }));
  };

  const handleProductSearchChange = (itemId: string, value: string) => {
    setProductSearches(prev => ({ ...prev, [itemId]: value }));
    setShowProductDropdowns(prev => ({ ...prev, [itemId]: value.length > 0 }));

    // Clear selection if search doesn't match current product
    const currentItem = items.find(item => item.id === itemId);
    if (currentItem && currentItem.sku) {
      const currentProduct = products.find(p => p.sku === currentItem.sku);
      if (currentProduct && !currentProduct.name.toLowerCase().includes(value.toLowerCase())) {
        updateItem(itemId, 'sku', '');
        updateItem(itemId, 'product', '');
        updateItem(itemId, 'unit', '');
        updateItem(itemId, 'unitPrice', 0);
      }
    }
  };

  const loadCustomers = async () => {
    try {
      const { customerApi } = await import('../../services/api');
      const customerData = await customerApi.getCustomers();
      setCustomers(customerData || []);
    } catch (error) {
      console.error('Failed to load customers:', error);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/inventory');
      if (response.ok) {
        const inventoryData = await response.json();
        const productList: Product[] = [];

        for (const item of inventoryData) {
          // Fetch unit information for each product
          try {
            const unitsResponse = await fetch(`http://localhost:8000/api/inventory/${item.sku}/units`);
            let units = [];
            if (unitsResponse.ok) {
              const unitsData = await unitsResponse.json();
              units = unitsData.units || [];
            }

            productList.push({
              sku: item.sku,
              name: item.name,
              price: item.price,
              unit_type: item.unit_type,
              units
            });
          } catch (error) {
            console.error(`Failed to load units for ${item.sku}:`, error);
            productList.push({
              sku: item.sku,
              name: item.name,
              price: item.price,
              unit_type: item.unit_type,
              units: []
            });
          }
        }

        setProducts(productList);
      }
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const calculateTotals = () => {
    const newSubtotal = items.reduce((sum, item) => sum + item.total, 0);
    const newTotal = newSubtotal; // No tax for tax-free products

    setSubtotal(newSubtotal);
    setTotalAmount(newTotal);
  };

  const addItem = () => {
    const newItemId = Date.now().toString();
    const newItem: InvoiceItem = {
      id: newItemId,
      product: '',
      sku: '',
      quantity: 1,
      unit: 'case',
      unitPrice: 0,
      total: 0
    };
    setItems([...items, newItem]);
    // Initialize search states for new item
    setProductSearches(prev => ({ ...prev, [newItemId]: '' }));
    setShowProductDropdowns(prev => ({ ...prev, [newItemId]: false }));
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
      // Clean up search states for removed item
      setProductSearches(prev => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });
      setShowProductDropdowns(prev => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };

        // When product is selected, auto-fill details
        if (field === 'sku' && typeof value === 'string') {
          const selectedProduct = products.find(p => p.sku === value);
          if (selectedProduct) {
            updatedItem.product = selectedProduct.name;
            updatedItem.unitPrice = selectedProduct.price;
            updatedItem.unit = selectedProduct.unit_type;
          }
        }

        // When unit is changed, adjust price based on conversion
        if (field === 'unit' && typeof value === 'string' && updatedItem.sku) {
          const selectedProduct = products.find(p => p.sku === updatedItem.sku);
          if (selectedProduct && selectedProduct.units) {
            const selectedUnit = selectedProduct.units.find(u => u.unit_abbreviation === value);
            if (selectedUnit && !selectedUnit.is_base_unit) {
              // Adjust price based on unit conversion
              updatedItem.unitPrice = selectedProduct.price * selectedUnit.conversion_to_base;
            } else {
              updatedItem.unitPrice = selectedProduct.price;
            }
          }
        }

        if (field === 'quantity' || field === 'unitPrice') {
          updatedItem.total = updatedItem.quantity * updatedItem.unitPrice;
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const handleVoiceRecord = () => {
    setIsVoiceRecording(!isVoiceRecording);
    // TODO: Implement voice recording functionality
    console.log('Voice recording:', isVoiceRecording ? 'stopped' : 'started');
  };

  const handleSave = async () => {
    if (!selectedCustomer) {
      alert('Please select a customer');
      return;
    }

    // Check if there are valid items - accept items with either product name or sku
    const validItems = items.filter(item =>
      (item.product && item.product.trim() !== '') ||
      (item.sku && item.sku.trim() !== '')
    );

    // Debug logging (can be removed in production)
    console.log('Total items:', items.length, 'Valid items:', validItems.length);

    if (validItems.length === 0) {
      alert('Please add at least one item to the invoice');
      return;
    }

    setLoading(true);
    try {
      // Prepare invoice data for API
      const invoiceCreateData: InvoiceCreate = {
        customer_id: selectedCustomer.customer_id,
        invoice_number: invoiceData.invoiceNumber,
        invoice_date: invoiceData.invoiceDate,
        due_date: invoiceData.dueDate,
        items: items.filter(item =>
          (item.product && item.product.trim() !== '') ||
          (item.sku && item.sku.trim() !== '')
        ).map(item => ({
          product: item.sku || item.product,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total: item.total
        })),
        subtotal,
        tax_rate: 0,
        tax_amount: 0,
        total_amount: totalAmount,
        notes: invoiceData.notes,
        delivery_date: invoiceData.deliveryDate || undefined,
        delivery_notes: invoiceData.deliveryNotes || undefined
      };

      console.log('Creating invoice...', invoiceCreateData);

      // Create invoice via API
      const createdInvoice = await invoiceApi.createInvoice(invoiceCreateData);

      if (createdInvoice) {
        console.log('Invoice created successfully:', createdInvoice);

        // Process inventory deductions for each item
        for (const item of items.filter(item => item.sku)) {
          try {
            // Calculate quantity to deduct based on unit
            let quantityToDeduct = item.quantity;

            // If using a non-base unit, convert to base unit quantity
            const selectedProduct = products.find(p => p.sku === item.sku);
            if (selectedProduct && selectedProduct.units && item.unit) {
              const selectedUnit = selectedProduct.units.find(u => u.unit_abbreviation === item.unit);
              if (selectedUnit && !selectedUnit.is_base_unit) {
                quantityToDeduct = item.quantity * selectedUnit.conversion_to_base;
              }
            }

            // Get current stock
            const currentStockResponse = await fetch(`http://localhost:8000/api/inventory/${item.sku}`);
            if (currentStockResponse.ok) {
              const currentData = await currentStockResponse.json();
              const newStock = Math.max(0, currentData.quantity - quantityToDeduct);

              // Update stock
              const stockUpdateResponse = await fetch(`http://localhost:8000/api/inventory/${item.sku}/stock`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: newStock })
              });

              if (!stockUpdateResponse.ok) {
                console.warn(`Failed to update inventory for ${item.sku}:`, await stockUpdateResponse.text());
              } else {
                console.log(`Updated inventory for ${item.sku}: ${currentData.quantity} → ${newStock} (deducted ${quantityToDeduct})`);
              }
            }
          } catch (error) {
            console.error(`Error adjusting inventory for ${item.sku}:`, error);
          }
        }

        alert('Invoice created successfully!');

        // Trigger refresh of invoices page if available
        if ((window as any).refreshInvoices) {
          (window as any).refreshInvoices();
        }

        onBack();
      } else {
        throw new Error('Failed to create invoice');
      }
    } catch (error) {
      console.error('Failed to save invoice:', error);
      alert('Failed to create invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    await handleSave();
    // TODO: Send invoice via email
    console.log('Invoice sent!');
  };

  const handlePrint = async () => {
    await handleSave();
    // Open browser print dialog
    window.print();
  };

  const handleSaveAsPdf = async () => {
    await handleSave();
    // Generate PDF and trigger download
    try {
      // Create a temporary invoice display for PDF generation
      const printContent = document.createElement('div');
      printContent.innerHTML = `
        <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
          <h1>INVOICE</h1>
          <div style="margin: 20px 0;">
            <strong>Invoice #:</strong> ${invoiceData.invoiceNumber}<br>
            <strong>Date:</strong> ${invoiceData.invoiceDate}<br>
            <strong>Due Date:</strong> ${invoiceData.dueDate}<br>
          </div>

          <div style="margin: 20px 0;">
            <strong>Bill To:</strong><br>
            ${selectedCustomer?.business_name || 'Customer'}<br>
            ${selectedCustomer?.contact_person || ''}<br>
            ${selectedCustomer?.email || ''}<br>
            ${selectedCustomer?.phone || ''}<br>
          </div>

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="border-bottom: 2px solid #333;">
                <th style="text-align: left; padding: 8px;">Item</th>
                <th style="text-align: right; padding: 8px;">Qty</th>
                <th style="text-align: right; padding: 8px;">Unit Price</th>
                <th style="text-align: right; padding: 8px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${items.filter(item => item.product).map(item => `
                <tr style="border-bottom: 1px solid #ccc;">
                  <td style="padding: 8px;">${item.product}</td>
                  <td style="text-align: right; padding: 8px;">${item.quantity}</td>
                  <td style="text-align: right; padding: 8px;">$${item.unitPrice.toFixed(2)}</td>
                  <td style="text-align: right; padding: 8px;">$${item.total.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div style="text-align: right; margin: 20px 0;">
            <strong>Total: $${totalAmount.toFixed(2)}</strong>
          </div>

          ${invoiceData.notes ? `<div style="margin: 20px 0;"><strong>Notes:</strong><br>${invoiceData.notes}</div>` : ''}
        </div>
      `;

      // Use browser's built-in print functionality to save as PDF
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Invoice ${invoiceData.invoiceNumber}</title>
              <style>
                @media print {
                  body { margin: 0; }
                }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
              <script>
                window.onload = function() {
                  window.print();
                  setTimeout(function() { window.close(); }, 100);
                }
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="text-artdeco-accent hover:text-artdeco-primary transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="section-title">Create New Invoice</h1>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleVoiceRecord}
              className={`p-2 rounded-lg transition-colors ${
                isVoiceRecording
                  ? 'bg-red-500 text-white'
                  : 'bg-artdeco-accent text-white hover:bg-artdeco-primary'
              }`}
              title="Voice input"
            >
              <Mic size={20} />
            </button>

            <button
              onClick={() => {
                console.log('=== SAVE & CLOSE CLICKED ===');
                console.log('Loading:', loading);
                console.log('Selected customer:', selectedCustomer?.business_name || 'None');
                handleSave().then(() => onBack());
              }}
              disabled={loading || !selectedCustomer}
              className="art-deco-button flex items-center gap-2"
              title={`${loading ? 'Loading...' : !selectedCustomer ? 'Select a customer first' : 'Save invoice and close'}`}
            >
              <X size={20} />
              Save & Close
            </button>

            <button
              onClick={handleSend}
              disabled={loading || !selectedCustomer}
              className="art-deco-button flex items-center gap-2"
            >
              <Send size={20} />
              Save & Send
            </button>

            <button
              onClick={handlePrint}
              disabled={loading || !selectedCustomer}
              className="art-deco-button flex items-center gap-2"
            >
              <Printer size={20} />
              Save & Print
            </button>

            <button
              onClick={handleSaveAsPdf}
              disabled={loading || !selectedCustomer}
              className="art-deco-button flex items-center gap-2"
            >
              <Download size={20} />
              Save as PDF
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Invoice Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Header */}
            <div className="art-deco-card p-6">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">Invoice Details</h2>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={invoiceData.invoiceNumber}
                    onChange={(e) => setInvoiceData({...invoiceData, invoiceNumber: e.target.value})}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>

                <div className="relative">
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Customer *
                  </label>
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => handleCustomerSearchChange(e.target.value)}
                    onFocus={() => setShowCustomerDropdown(customerSearch.length > 0)}
                    onBlur={() => {
                      // Delay hiding dropdown to allow clicks
                      setTimeout(() => setShowCustomerDropdown(false), 200);
                    }}
                    placeholder="Search customers..."
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                  {showCustomerDropdown && filteredCustomers.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-artdeco-accent rounded-lg shadow-xl max-h-60 overflow-y-auto">
                      {filteredCustomers.map((customer) => (
                        <div
                          key={customer.customer_id}
                          onClick={() => handleCustomerSelect(customer)}
                          className="px-3 py-2 hover:bg-artdeco-accent hover:bg-opacity-20 cursor-pointer border-b border-artdeco-accent border-opacity-20 last:border-b-0"
                        >
                          <div className="font-medium text-artdeco-primary">
                            {customer.business_name}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {customerSearch && filteredCustomers.length === 0 && showCustomerDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-artdeco-accent rounded-lg shadow-xl p-3">
                      <div className="text-artdeco-secondary text-sm">
                        No customers found matching "{customerSearch}"
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={invoiceData.invoiceDate}
                    onChange={(e) => setInvoiceData({...invoiceData, invoiceDate: e.target.value})}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={invoiceData.dueDate}
                    onChange={(e) => setInvoiceData({...invoiceData, dueDate: e.target.value})}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="art-deco-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-display font-semibold text-artdeco-primary">Items</h2>
                <button
                  onClick={addItem}
                  className="art-deco-button-secondary flex items-center gap-2"
                >
                  <Plus size={16} />
                  Add Item
                </button>
              </div>

              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-12 gap-4 items-center p-4 bg-artdeco-secondary bg-opacity-5 rounded-lg">
                    <div className="col-span-1">
                      <label className="block text-xs text-artdeco-secondary mb-1">Quantity</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.quantityInput || (item.quantity === 0 ? '' : item.quantity.toString())}
                        onChange={(e) => {
                          const value = e.target.value;
                          // Allow only digits, one decimal point, and backspace/delete
                          if (value === '' || /^\d*\.?\d*$/.test(value)) {
                            const numValue = value === '' ? 0 : (parseFloat(value) || 0);
                            // Update both the number and string values
                            setItems(items.map(itm =>
                              itm.id === item.id
                                ? {
                                    ...itm,
                                    quantity: numValue,
                                    quantityInput: value,
                                    total: numValue * itm.unitPrice
                                  }
                                : itm
                            ));
                          }
                        }}
                        className="w-full border border-artdeco-accent rounded px-2 py-1 text-sm bg-artdeco-secondary bg-opacity-5 focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        placeholder="0"
                      />
                    </div>

                    <div className="col-span-4 relative">
                      <label className="block text-xs text-artdeco-secondary mb-1">Product</label>
                      <input
                        type="text"
                        value={productSearches[item.id] || ''}
                        onChange={(e) => handleProductSearchChange(item.id, e.target.value)}
                        onFocus={() => setShowProductDropdowns(prev => ({ ...prev, [item.id]: (productSearches[item.id]?.length || 0) > 0 }))}
                        onBlur={() => {
                          setTimeout(() => setShowProductDropdowns(prev => ({ ...prev, [item.id]: false })), 200);
                        }}
                        placeholder="Search products..."
                        className="w-full border border-artdeco-accent rounded px-2 py-1 text-sm bg-artdeco-secondary bg-opacity-5 focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                      />
                      {showProductDropdowns[item.id] && (() => {
                        const filteredProducts = getFilteredProducts(productSearches[item.id] || '');
                        return filteredProducts.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-artdeco-accent rounded-lg shadow-xl max-h-60 overflow-y-auto">
                            {filteredProducts.map((product) => (
                              <div
                                key={product.sku}
                                onClick={() => handleProductSelect(item.id, product)}
                                className="px-3 py-2 hover:bg-artdeco-accent hover:bg-opacity-20 cursor-pointer border-b border-artdeco-accent border-opacity-20 last:border-b-0"
                              >
                                <div className="font-medium text-artdeco-primary">
                                  {product.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                      {productSearches[item.id] && showProductDropdowns[item.id] && getFilteredProducts(productSearches[item.id]).length === 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-artdeco-accent rounded-lg shadow-xl p-3">
                          <div className="text-artdeco-secondary text-sm">
                            No products found matching "{productSearches[item.id]}"
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="col-span-3">
                      <label className="block text-xs text-artdeco-secondary mb-1">Unit</label>
                      <select
                        value={item.unit || 'case'}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                        className="w-full border border-artdeco-accent rounded px-2 py-1 text-sm bg-artdeco-secondary bg-opacity-5 focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                      >
                        {/* Standard options always available */}
                        <option value="case">Case</option>
                        <option value="count">Count</option>
                        <option value="weight">Weight (lbs)</option>

                        {/* Product-specific units if available */}
                        {item.sku && (() => {
                          const selectedProduct = products.find(p => p.sku === item.sku);
                          if (selectedProduct && selectedProduct.units) {
                            return selectedProduct.units.map((unit) => {
                              // Skip if it's already in our standard options
                              if (['case', 'count', 'weight'].includes(unit.unit_abbreviation.toLowerCase())) {
                                return null;
                              }
                              return (
                                <option key={unit.unit_abbreviation} value={unit.unit_abbreviation}>
                                  {unit.unit_name} ({unit.unit_abbreviation})
                                  {unit.unit_weight ? ` - ${unit.unit_weight}lbs` : ''}
                                </option>
                              );
                            });
                          }
                          return null;
                        })()}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="block text-xs text-artdeco-secondary mb-1">Unit Price</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.unitPriceInput || (item.unitPrice === 0 ? '' : item.unitPrice.toString())}
                        onChange={(e) => {
                          const value = e.target.value;
                          // Allow only digits, one decimal point, and backspace/delete
                          if (value === '' || /^\d*\.?\d*$/.test(value)) {
                            const numValue = value === '' ? 0 : (parseFloat(value) || 0);
                            // Update both the number and string values
                            setItems(items.map(itm =>
                              itm.id === item.id
                                ? {
                                    ...itm,
                                    unitPrice: numValue,
                                    unitPriceInput: value,
                                    total: itm.quantity * numValue
                                  }
                                : itm
                            ));
                          }
                        }}
                        className="w-full border border-artdeco-accent rounded px-2 py-1 text-sm bg-artdeco-secondary bg-opacity-5 focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        placeholder="0.00"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-xs text-artdeco-secondary mb-1">Total</label>
                      <div className="text-sm font-semibold text-artdeco-primary py-1">
                        ${item.total.toFixed(2)}
                      </div>
                      {item.sku && item.unit && (() => {
                        const selectedProduct = products.find(p => p.sku === item.sku);
                        if (selectedProduct && selectedProduct.units) {
                          const selectedUnit = selectedProduct.units.find(u => u.unit_abbreviation === item.unit);
                          if (selectedUnit && selectedUnit.unit_weight) {
                            const totalWeight = item.quantity * selectedUnit.unit_weight;
                            return (
                              <div className="text-xs text-artdeco-secondary mt-1">
                                {totalWeight.toFixed(1)} lbs
                              </div>
                            );
                          }
                        }
                        return null;
                      })()}
                    </div>

                    <div className="col-span-1 flex justify-center">
                      {items.length > 1 && (
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-red-500 hover:text-red-700 transition-colors"
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Details */}
            <div className="art-deco-card p-6">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">Additional Details</h2>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={invoiceData.deliveryDate}
                    onChange={(e) => setInvoiceData({...invoiceData, deliveryDate: e.target.value})}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Payment Terms (Days)
                  </label>
                  <input
                    type="number"
                    value={invoiceData.terms}
                    onChange={(e) => setInvoiceData({...invoiceData, terms: parseInt(e.target.value) || 30})}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Notes
                </label>
                <textarea
                  value={invoiceData.notes}
                  onChange={(e) => setInvoiceData({...invoiceData, notes: e.target.value})}
                  rows={3}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Internal notes (not visible to customer)"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Delivery Notes
                </label>
                <textarea
                  value={invoiceData.deliveryNotes}
                  onChange={(e) => setInvoiceData({...invoiceData, deliveryNotes: e.target.value})}
                  rows={3}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Special delivery instructions"
                />
              </div>
            </div>
          </div>

          {/* Invoice Summary */}
          <div className="space-y-6">
            {/* Customer Info */}
            {selectedCustomer && (
              <div className="art-deco-card p-6">
                <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                  <User size={20} />
                  Customer Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="font-semibold text-artdeco-primary">{selectedCustomer.business_name}</div>
                  {selectedCustomer.contact_person && (
                    <div className="text-artdeco-secondary">{selectedCustomer.contact_person}</div>
                  )}
                  {selectedCustomer.phone && (
                    <div className="text-artdeco-secondary">{selectedCustomer.phone}</div>
                  )}
                  {selectedCustomer.email && (
                    <div className="text-artdeco-secondary">{selectedCustomer.email}</div>
                  )}
                </div>
              </div>
            )}

            {/* Invoice Totals */}
            <div className="art-deco-card p-6">
              <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                <DollarSign size={20} />
                Invoice Total
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-artdeco-secondary">Subtotal:</span>
                  <span className="text-artdeco-primary font-medium">${subtotal.toFixed(2)}</span>
                </div>

                <hr className="border-artdeco-accent" />

                <div className="flex justify-between text-lg font-semibold">
                  <span className="text-artdeco-primary">Total:</span>
                  <span className="text-artdeco-accent">${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="art-deco-card p-6">
              <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setShowDeliveryModal(true)}
                  className="w-full art-deco-button-secondary text-sm flex items-center justify-center gap-2"
                >
                  <Calendar size={16} />
                  Schedule Delivery
                </button>
                <button
                  onClick={() => setShowPaymentTermsModal(true)}
                  className="w-full art-deco-button-secondary text-sm flex items-center justify-center gap-2"
                >
                  <DollarSign size={16} />
                  Set Payment Terms
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Scheduling Modal */}
        {showDeliveryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowDeliveryModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-artdeco-accent">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-artdeco-primary font-display flex items-center gap-2">
                    <Calendar size={20} />
                    Schedule Delivery
                  </h3>
                  <button
                    onClick={() => setShowDeliveryModal(false)}
                    className="text-artdeco-secondary hover:text-artdeco-primary text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={invoiceData.deliveryDate}
                    onChange={(e) => setInvoiceData(prev => ({ ...prev, deliveryDate: e.target.value }))}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Delivery Notes
                  </label>
                  <textarea
                    rows={3}
                    value={invoiceData.deliveryNotes}
                    onChange={(e) => setInvoiceData(prev => ({ ...prev, deliveryNotes: e.target.value }))}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Special delivery instructions..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowDeliveryModal(false)}
                    className="art-deco-button flex-1"
                  >
                    Save Delivery Info
                  </button>
                  <button
                    onClick={() => setShowDeliveryModal(false)}
                    className="art-deco-button-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Payment Terms Modal */}
        {showPaymentTermsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPaymentTermsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-artdeco-accent">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-artdeco-primary font-display flex items-center gap-2">
                    <DollarSign size={20} />
                    Set Payment Terms
                  </h3>
                  <button
                    onClick={() => setShowPaymentTermsModal(false)}
                    className="text-artdeco-secondary hover:text-artdeco-primary text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Payment Terms (Days)
                  </label>
                  <select
                    value={invoiceData.terms}
                    onChange={(e) => {
                      const terms = parseInt(e.target.value);
                      const newDueDate = new Date(Date.now() + terms * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                      setInvoiceData(prev => ({ ...prev, terms, dueDate: newDueDate }));
                    }}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    <option value={0}>Due on Receipt</option>
                    <option value={15}>Net 15 Days</option>
                    <option value={30}>Net 30 Days</option>
                    <option value={45}>Net 45 Days</option>
                    <option value={60}>Net 60 Days</option>
                    <option value={90}>Net 90 Days</option>
                  </select>
                </div>

                <div className="p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg">
                  <div className="text-sm text-artdeco-secondary">Due Date:</div>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {new Date(invoiceData.dueDate).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowPaymentTermsModal(false)}
                    className="art-deco-button flex-1"
                  >
                    Save Payment Terms
                  </button>
                  <button
                    onClick={() => setShowPaymentTermsModal(false)}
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