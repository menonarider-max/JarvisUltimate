import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  Eye,
  Edit,
  FileText,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Clock,
  Mail,
  Filter,
} from 'lucide-react';
import { invoiceApi, customerApi, type Invoice, type Customer } from '../../services/api';

interface InvoiceWithCustomer extends Invoice {
  customerName: string;
  customerType: string;
}

interface InvoicesProps {
  onNavigate?: (page: string) => void;
}

export const Invoices: React.FC<InvoicesProps> = ({ onNavigate }) => {
  const [invoices, setInvoices] = useState<InvoiceWithCustomer[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithCustomer | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch data on component mount and when refreshKey changes
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [invoicesData, customersData] = await Promise.all([
          invoiceApi.getInvoices(),
          customerApi.getCustomers(),
        ]);

        // Map invoices with customer data
        const invoicesWithCustomers: InvoiceWithCustomer[] = invoicesData.map(invoice => {
          const customer = customersData.find(c => c.customer_id === invoice.customer_id);
          return {
            ...invoice,
            customerName: customer?.business_name || 'Unknown Customer',
            customerType: customer?.requires_delivery ? 'Delivery' : 'Pickup',
          };
        });

        setInvoices(invoicesWithCustomers);
        setCustomers(customersData);
      } catch (error) {
        console.error('Failed to fetch invoices and customers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [refreshKey]);

  // Expose refresh function for external triggers
  const refreshData = () => {
    setRefreshKey(prev => prev + 1);
  };

  // Make refreshData available on window for debugging (can be removed in production)
  useEffect(() => {
    (window as any).refreshInvoices = refreshData;
    return () => {
      delete (window as any).refreshInvoices;
    };
  }, []);

  // Filter invoices based on search and status
  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch = !searchTerm ||
      invoice.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.total_amount.toString().includes(searchTerm);

    const matchesStatus = filterStatus === 'all' ||
      (filterStatus === 'overdue' ? isOverdue(invoice) : invoice.status === filterStatus);

    return matchesSearch && matchesStatus;
  });

  // Calculate statistics
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(inv => inv.status === 'paid');
  const pendingInvoices = invoices.filter(inv => inv.status === 'sent' || inv.status === 'draft');
  const overdueInvoices = invoices.filter(inv => {
    const dueDate = new Date(inv.due_date);
    return inv.balance_due > 0 && dueDate < new Date();
  });

  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total_amount, 0);
  const paidAmount = paidInvoices.reduce((sum, inv) => sum + inv.amount_paid, 0);
  const pendingAmount = pendingInvoices.reduce((sum, inv) => sum + inv.balance_due, 0);
  const overdueAmount = overdueInvoices.reduce((sum, inv) => sum + inv.balance_due, 0);

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'bg-green-500';
      case 'sent':
      case 'draft':
        return 'bg-yellow-500';
      case 'overdue':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Check if invoice is overdue
  const isOverdue = (invoice: Invoice) => {
    const dueDate = new Date(invoice.due_date);
    return invoice.balance_due > 0 && dueDate < new Date();
  };

  const handleEmailInvoice = async (invoiceId: string) => {
    try {
      // TODO: Implement email API call
      console.log('Sending email for invoice:', invoiceId);
      // Add notification here when available
    } catch (error) {
      console.error('Error sending email:', error);
    }
  };

  const handlePrintInvoice = (invoiceId: string) => {
    // TODO: Implement print functionality
    console.log('Printing invoice:', invoiceId);
    window.print();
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
            <div className="text-artdeco-secondary">Loading invoices...</div>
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
          <h1 className="section-title">Invoice Management</h1>
          <button
            onClick={() => onNavigate?.('create-invoice')}
            className="art-deco-button flex items-center gap-2"
          >
            <Plus size={20} />
            Create Invoice
          </button>
        </motion.div>

        {/* Search and Filter */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="art-deco-card p-6"
        >
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gold-500" size={20} />
              <input
                type="text"
                placeholder="Search invoices or customers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="art-deco-input pl-10 w-full"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="art-deco-input"
              >
                <option value="all">All Status</option>
                <option value="paid">Paid</option>
                <option value="sent">Sent</option>
                <option value="draft">Draft</option>
              </select>
              <button className="art-deco-button flex items-center gap-2">
                <Filter size={16} />
                Filter
              </button>
            </div>
          </div>
        </motion.div>

        {/* Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Total Invoices</p>
                <p className="metric-value">{totalInvoices}</p>
              </div>
              <FileText className="text-gold-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Paid ({paidInvoices.length})</p>
                <p className="metric-value">${paidAmount.toFixed(2)}</p>
              </div>
              <CheckCircle className="text-green-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Pending ({pendingInvoices.length})</p>
                <p className="metric-value">${pendingAmount.toFixed(2)}</p>
              </div>
              <Clock className="text-yellow-500" size={32} />
            </div>
          </div>

          <div className="metric-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="metric-label">Overdue ({overdueInvoices.length})</p>
                <p className="metric-value">${overdueAmount.toFixed(2)}</p>
              </div>
              <AlertCircle className="text-red-500" size={32} />
            </div>
          </div>
        </motion.div>

        {/* Invoices Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="art-deco-card overflow-hidden"
        >
          <div className="p-6 border-b border-gold-500 border-opacity-20">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-artdeco-primary font-display">
                Recent Invoices
              </h3>
              <div className="text-artdeco-secondary">
                Showing {filteredInvoices.length} of {totalInvoices} invoices
              </div>
            </div>
          </div>

          <div className="art-deco-table">
            <table className="w-full">
              <thead>
                <tr className="art-deco-table th">
                  <th className="text-left p-4">Invoice #</th>
                  <th className="text-left p-4">Customer</th>
                  <th className="text-left p-4">Date</th>
                  <th className="text-left p-4">Due Date</th>
                  <th className="text-left p-4">Amount</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((invoice) => (
                  <tr
                    key={invoice.invoice_id}
                    className={`art-deco-table td hover:bg-gold-500 hover:bg-opacity-5 transition-colors cursor-pointer ${
                      isOverdue(invoice) ? 'bg-red-500 bg-opacity-5' : ''
                    }`}
                    onClick={() => onNavigate && onNavigate(`invoice-detail/${invoice.invoice_id}`)}
                  >
                    <td className="p-4">
                      <div>
                        <div className="font-semibold text-artdeco-primary">
                          {invoice.invoice_number}
                        </div>
                        {invoice.created_via_voice && (
                          <div className="text-xs text-artdeco-secondary opacity-70">
                            Voice Created
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <div className="font-medium text-artdeco-secondary">
                          {invoice.customerName}
                        </div>
                        <div className="text-xs text-artdeco-secondary opacity-70">
                          {invoice.customerType}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-artdeco-secondary">
                        <Calendar size={14} />
                        {formatDate(invoice.invoice_date)}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className={`text-sm ${isOverdue(invoice) ? 'text-red-400' : 'text-artdeco-secondary'}`}>
                        {formatDate(invoice.due_date)}
                        {isOverdue(invoice) && (
                          <div className="text-xs text-red-400">OVERDUE</div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <div className="font-semibold text-artdeco-primary">
                          ${invoice.total_amount.toFixed(2)}
                        </div>
                        <div className="text-xs text-artdeco-secondary opacity-70">
                          Due: ${invoice.balance_due.toFixed(2)}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getStatusColor(invoice.status)}`}>
                        {invoice.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInvoice(invoice);
                          }}
                          className="p-2 text-artdeco-secondary hover:text-gold-500 transition-colors"
                          title="View Invoice"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate && onNavigate(`edit-invoice/${invoice.invoice_id}`);
                          }}
                          className="p-2 text-artdeco-secondary hover:text-gold-500 transition-colors"
                          title="Edit Invoice"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEmailInvoice(invoice.invoice_id);
                          }}
                          className="p-2 text-artdeco-secondary hover:text-gold-500 transition-colors"
                          title="Email Invoice"
                        >
                          <Mail size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrintInvoice(invoice.invoice_id);
                          }}
                          className="p-2 text-artdeco-secondary hover:text-gold-500 transition-colors"
                          title="Print Invoice"
                        >
                          <FileText size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Invoice Detail Modal */}
        {selectedInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedInvoice(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-4xl w-full max-h-90vh overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <h3 className="text-2xl font-bold text-artdeco-primary font-display">
                      {selectedInvoice.invoice_number}
                    </h3>
                    <span className={`px-3 py-1 rounded text-sm font-bold text-white ${getStatusColor(selectedInvoice.status)}`}>
                      {selectedInvoice.status.toUpperCase()}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedInvoice(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-3xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Invoice Header Info */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Invoice Details</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-artdeco-secondary">Invoice Date:</span>
                        <span className="font-semibold text-artdeco-primary">
                          {formatDate(selectedInvoice.invoice_date)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-artdeco-secondary">Due Date:</span>
                        <span className={`font-semibold ${isOverdue(selectedInvoice) ? 'text-red-400' : 'text-artdeco-primary'}`}>
                          {formatDate(selectedInvoice.due_date)}
                        </span>
                      </div>
                      {selectedInvoice.created_via_voice && (
                        <div className="flex justify-between">
                          <span className="text-artdeco-secondary">Creation Method:</span>
                          <span className="font-semibold text-gold-500">Voice Command</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Bill To</h4>
                    <div className="space-y-1">
                      <div className="font-semibold text-artdeco-primary">
                        {selectedInvoice.customerName}
                      </div>
                      <div className="text-artdeco-secondary">
                        {selectedInvoice.customerType} Customer
                      </div>
                    </div>
                  </div>
                </div>

                {/* Voice Command */}
                {selectedInvoice.voice_command_text && (
                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Voice Command</h4>
                    <div className="bg-navy-600 p-4 rounded border border-gold-500 border-opacity-20">
                      <p className="text-artdeco-secondary italic">
                        "{selectedInvoice.voice_command_text}"
                      </p>
                    </div>
                  </div>
                )}

                {/* Invoice Totals */}
                <div className="border-t border-gold-500 border-opacity-20 pt-6">
                  <h4 className="text-lg font-bold text-artdeco-primary mb-4">Payment Summary</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between text-artdeco-secondary">
                      <span>Subtotal:</span>
                      <span>${selectedInvoice.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-artdeco-secondary">
                      <span>Tax ({(selectedInvoice.tax_rate * 100).toFixed(2)}%):</span>
                      <span>${selectedInvoice.tax_amount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-artdeco-primary border-t border-gold-500 border-opacity-20 pt-2">
                      <span>Total:</span>
                      <span>${selectedInvoice.total_amount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-artdeco-secondary">
                      <span>Amount Paid:</span>
                      <span>${selectedInvoice.amount_paid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-gold-500">
                      <span>Balance Due:</span>
                      <span>${selectedInvoice.balance_due.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Delivery Information */}
                {selectedInvoice.delivery_date && (
                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Delivery Information</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-artdeco-secondary">Delivery Date:</span>
                        <span className="font-semibold text-artdeco-primary">
                          {formatDate(selectedInvoice.delivery_date)}
                        </span>
                      </div>
                      {selectedInvoice.delivery_notes && (
                        <div>
                          <span className="text-artdeco-secondary block mb-1">Delivery Notes:</span>
                          <p className="text-artdeco-primary">{selectedInvoice.delivery_notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {selectedInvoice.notes && (
                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Notes</h4>
                    <p className="text-artdeco-secondary">{selectedInvoice.notes}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Create Invoice Modal */}
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-2xl w-full max-h-90vh overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold text-artdeco-primary font-display">
                    Create New Invoice
                  </h3>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="text-artdeco-secondary hover:text-gold-500 text-3xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Voice Command Option */}
                <div className="art-deco-card p-4 bg-gradient-to-r from-gold-500 to-gold-600 bg-opacity-10">
                  <h4 className="text-lg font-bold text-artdeco-primary mb-3 flex items-center gap-2">
                    🎤 Voice Command Creation
                  </h4>
                  <p className="text-artdeco-secondary mb-4">
                    Create invoices naturally using voice commands like:
                    <br />
                    <em className="text-gold-500">"Create invoice for El Patron for 3 cucumbers, 20# carrots, 1/2 red bell peppers"</em>
                  </p>
                  <textarea
                    placeholder="Enter your voice command here..."
                    className="art-deco-input w-full h-20 resize-none"
                  />
                  <div className="flex gap-2 mt-3">
                    <button className="art-deco-button flex-1">
                      🎤 Use Voice
                    </button>
                    <button className="art-deco-button flex-1">
                      📝 Process Command
                    </button>
                  </div>
                </div>

                <div className="text-center text-artdeco-secondary opacity-70">
                  — OR —
                </div>

                {/* Manual Form */}
                <form className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Customer
                      </label>
                      <select className="art-deco-input w-full">
                        <option value="">Select Customer</option>
                        {customers.map((customer) => (
                          <option key={customer.customer_id} value={customer.customer_id}>
                            {customer.business_name} ({customer.customer_code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Invoice Date
                      </label>
                      <input
                        type="date"
                        defaultValue={new Date().toISOString().split('T')[0]}
                        className="art-deco-input w-full"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Due Date
                      </label>
                      <input
                        type="date"
                        className="art-deco-input w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Payment Terms (Days)
                      </label>
                      <input
                        type="number"
                        defaultValue="30"
                        className="art-deco-input w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-artdeco-secondary font-medium mb-2">
                      Invoice Items
                    </label>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-sm font-bold text-artdeco-secondary">
                        <span>Product</span>
                        <span>Quantity</span>
                        <span>Unit Price</span>
                        <span className="hidden md:block">Total</span>
                        <span>Action</span>
                      </div>

                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                        <input
                          placeholder="Product name"
                          className="art-deco-input text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Qty"
                          className="art-deco-input text-sm"
                        />
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Price"
                          className="art-deco-input text-sm"
                        />
                        <span className="hidden md:flex items-center text-artdeco-secondary">
                          $0.00
                        </span>
                        <button
                          type="button"
                          className="text-red-400 hover:text-red-300 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="mt-2 text-gold-500 hover:text-gold-400 font-bold flex items-center gap-1"
                    >
                      <Plus size={16} />
                      Add Item
                    </button>
                  </div>

                  <div>
                    <label className="block text-artdeco-secondary font-medium mb-2">
                      Notes
                    </label>
                    <textarea
                      placeholder="Additional notes or special instructions..."
                      className="art-deco-input w-full h-20 resize-none"
                    />
                  </div>

                  {/* Invoice Summary */}
                  <div className="border-t border-gold-500 border-opacity-20 pt-4">
                    <div className="space-y-2 text-right">
                      <div className="flex justify-between text-artdeco-secondary">
                        <span>Subtotal:</span>
                        <span>$0.00</span>
                      </div>
                      <div className="flex justify-between text-artdeco-secondary">
                        <span>Tax (8.75%):</span>
                        <span>$0.00</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-artdeco-primary border-t border-gold-500 border-opacity-20 pt-2">
                        <span>Total:</span>
                        <span>$0.00</span>
                      </div>
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="flex-1 px-4 py-2 border border-artdeco-secondary text-artdeco-secondary hover:bg-artdeco-secondary hover:text-navy-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="art-deco-button flex-1"
                    >
                      Create Invoice
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};