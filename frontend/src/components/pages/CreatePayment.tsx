import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, DollarSign, CreditCard, FileText, Calendar, User, Receipt } from 'lucide-react';
import { Customer, Invoice } from '../../services/api';

interface CreatePaymentProps {
  onBack: () => void;
  selectedCustomerId?: string;
}

export const CreatePayment: React.FC<CreatePaymentProps> = ({ onBack, selectedCustomerId }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const [paymentData, setPaymentData] = useState({
    invoice_id: '',
    amount: '',
    payment_method: 'cash',
    payment_date: new Date().toISOString().split('T')[0],
    reference_number: '',
    notes: ''
  });

  const [loading, setLoading] = useState(false);

  const paymentMethods = [
    { value: 'cash', label: 'Cash', icon: DollarSign },
    { value: 'check', label: 'Check', icon: FileText },
    { value: 'credit_card', label: 'Credit Card', icon: CreditCard },
    { value: 'ach', label: 'ACH Transfer', icon: Receipt },
    { value: 'wire_transfer', label: 'Wire Transfer', icon: Receipt }
  ];

  useEffect(() => {
    loadCustomersAndInvoices();
  }, []);

  // Pre-select customer if selectedCustomerId is provided
  useEffect(() => {
    if (selectedCustomerId && customers.length > 0) {
      const customer = customers.find(c => c.customer_id === selectedCustomerId);
      if (customer) {
        setSelectedCustomer(customer);
        console.log('Pre-selected customer for payment:', customer.business_name);
        // Also filter invoices for this customer
        const customerInvoices = invoices.filter(inv => inv.customer_id === selectedCustomerId);
        setInvoices(customerInvoices);
      }
    }
  }, [selectedCustomerId, customers, invoices]);

  const loadCustomersAndInvoices = async () => {
    try {
      const { customerApi, invoiceApi } = await import('../../services/api');

      const [customerData, invoiceData] = await Promise.all([
        customerApi.getCustomers(),
        invoiceApi.getInvoices()
      ]);

      setCustomers(customerData || []);
      setInvoices(invoiceData || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { paymentApi } = await import('../../services/api');

      const paymentCreateData = {
        invoice_id: paymentData.invoice_id,
        amount: parseFloat(paymentData.amount) || 0,
        payment_method: paymentData.payment_method as any,
        payment_date: paymentData.payment_date,
        reference_number: paymentData.reference_number || undefined,
        notes: paymentData.notes || undefined
      };

      const result = await paymentApi.createPayment(paymentCreateData);

      if (result) {
        console.log('Payment created successfully:', result);
        onBack(); // Navigate back after successful save
      } else {
        console.error('Failed to create payment');
      }
    } catch (error) {
      console.error('Error creating payment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setPaymentData(prev => ({
      ...prev,
      [field]: value
    }));

    // If invoice is selected, auto-populate amount with balance due
    if (field === 'invoice_id') {
      const invoice = invoices.find(inv => inv.invoice_id === value);
      if (invoice) {
        setSelectedInvoice(invoice);
        setPaymentData(prev => ({
          ...prev,
          amount: invoice.balance_due.toString()
        }));

        // Find and set the customer
        const customer = customers.find(c => c.customer_id === invoice.customer_id);
        setSelectedCustomer(customer || null);
      }
    }
  };

  const handleCustomerChange = (customerId: string) => {
    const customer = customers.find(c => c.customer_id === customerId);
    setSelectedCustomer(customer || null);

    // Filter invoices for selected customer
    if (customer) {
      const customerInvoices = invoices.filter(inv => inv.customer_id === customerId);
      // Reset invoice selection if current invoice doesn't belong to new customer
      if (selectedInvoice && selectedInvoice.customer_id !== customerId) {
        setSelectedInvoice(null);
        setPaymentData(prev => ({
          ...prev,
          invoice_id: '',
          amount: ''
        }));
      }
    }
  };

  const getFilteredInvoices = () => {
    if (!selectedCustomer) return invoices;
    return invoices.filter(inv => inv.customer_id === selectedCustomer.customer_id && inv.balance_due > 0);
  };

  const isFormValid = paymentData.invoice_id && paymentData.amount && parseFloat(paymentData.amount) > 0;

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
            <h1 className="section-title">Record Payment</h1>
          </div>

          <button
            onClick={handleSave}
            disabled={loading || !isFormValid}
            className="art-deco-button flex items-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Recording...' : 'Record Payment'}
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Payment Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer & Invoice Selection */}
            <div className="art-deco-card p-6">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                <User size={20} />
                Customer & Invoice
              </h2>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Customer (Optional Filter)
                  </label>
                  <select
                    value={selectedCustomer?.customer_id || ''}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    <option value="">All Customers</option>
                    {customers.map((customer) => (
                      <option key={customer.customer_id} value={customer.customer_id}>
                        {customer.business_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Invoice *
                  </label>
                  <select
                    value={paymentData.invoice_id}
                    onChange={(e) => handleInputChange('invoice_id', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    <option value="">Select Invoice</option>
                    {getFilteredInvoices().map((invoice) => {
                      const customer = customers.find(c => c.customer_id === invoice.customer_id);
                      return (
                        <option key={invoice.invoice_id} value={invoice.invoice_id}>
                          {invoice.invoice_number} - {customer?.business_name} (${invoice.balance_due.toFixed(2)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </div>

            {/* Payment Details */}
            <div className="art-deco-card p-6">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                <DollarSign size={20} />
                Payment Details
              </h2>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Payment Amount * ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={paymentData.amount}
                    onChange={(e) => handleInputChange('amount', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Payment Date *
                  </label>
                  <div className="relative">
                    <Calendar size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                    <input
                      type="date"
                      value={paymentData.payment_date}
                      onChange={(e) => handleInputChange('payment_date', e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Payment Method *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                    {paymentMethods.map((method) => {
                      const IconComponent = method.icon;
                      return (
                        <label
                          key={method.value}
                          className={`flex flex-col items-center gap-2 p-3 border rounded-lg cursor-pointer transition-colors ${
                            paymentData.payment_method === method.value
                              ? 'border-artdeco-accent bg-artdeco-accent bg-opacity-10'
                              : 'border-artdeco-secondary border-opacity-30 hover:border-artdeco-accent hover:bg-artdeco-secondary hover:bg-opacity-5'
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment_method"
                            value={method.value}
                            checked={paymentData.payment_method === method.value}
                            onChange={(e) => handleInputChange('payment_method', e.target.value)}
                            className="sr-only"
                          />
                          <IconComponent size={20} className="text-artdeco-accent" />
                          <span className="text-xs text-artdeco-primary text-center">{method.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Reference Number
                  </label>
                  <input
                    type="text"
                    value={paymentData.reference_number}
                    onChange={(e) => handleInputChange('reference_number', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Check number, transaction ID, etc."
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={paymentData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Additional payment notes"
                />
              </div>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="space-y-6">
            {/* Invoice Details */}
            {selectedInvoice && (
              <div className="art-deco-card p-6">
                <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                  <FileText size={20} />
                  Invoice Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Invoice #:</span>
                    <span className="text-artdeco-primary font-medium">{selectedInvoice.invoice_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Total Amount:</span>
                    <span className="text-artdeco-primary font-medium">${selectedInvoice.total_amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Paid Amount:</span>
                    <span className="text-artdeco-primary font-medium">${selectedInvoice.amount_paid.toFixed(2)}</span>
                  </div>
                  <hr className="border-artdeco-accent my-2" />
                  <div className="flex justify-between text-base">
                    <span className="text-artdeco-secondary font-medium">Balance Due:</span>
                    <span className="text-artdeco-accent font-bold">${selectedInvoice.balance_due.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Due Date:</span>
                    <span className={`font-medium ${
                      new Date(selectedInvoice.due_date) < new Date() ? 'text-red-500' : 'text-artdeco-primary'
                    }`}>
                      {new Date(selectedInvoice.due_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Customer Info */}
            {selectedCustomer && (
              <div className="art-deco-card p-6">
                <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                  <User size={20} />
                  Customer Info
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

            {/* Payment Summary */}
            {paymentData.amount && (
              <div className="art-deco-card p-6">
                <h3 className="text-lg font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                  <DollarSign size={20} />
                  Payment Summary
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Payment Amount:</span>
                    <span className="text-artdeco-primary font-bold text-lg">${parseFloat(paymentData.amount || '0').toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Payment Method:</span>
                    <span className="text-artdeco-primary">{paymentMethods.find(m => m.value === paymentData.payment_method)?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-artdeco-secondary">Payment Date:</span>
                    <span className="text-artdeco-primary">{new Date(paymentData.payment_date).toLocaleDateString()}</span>
                  </div>
                  {selectedInvoice && (
                    <div className="flex justify-between pt-2 border-t border-artdeco-accent">
                      <span className="text-artdeco-secondary">New Balance:</span>
                      <span className="text-artdeco-accent font-bold">
                        ${Math.max(0, selectedInvoice.balance_due - parseFloat(paymentData.amount || '0')).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 justify-end mt-8">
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
            {loading ? 'Recording...' : 'Record Payment'}
          </button>
        </div>

        {!isFormValid && (
          <div className="text-center text-sm text-red-500 mt-4">
            Please select an invoice and enter a valid payment amount
          </div>
        )}
      </div>
    </motion.div>
  );
};