import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  Eye,
  Edit,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  Calendar,
  Truck,
  Users,
  CreditCard,
  AlertTriangle,
  FileText,
  CheckCircle,
  XCircle,
  Trash2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { customerApi, invoiceApi, type Customer, type Invoice } from '../../services/api';
import { NotificationContainer, useNotifications } from '../ui/Notification';

interface CustomerWithStats extends Customer {
  totalInvoices: number;
  totalOwed: number;
  lastOrderDate: string | null;
  isOverLimit: boolean;
}

interface CustomersProps {
  onNavigate?: (page: string) => void;
}

export const Customers: React.FC<CustomersProps> = ({ onNavigate }) => {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithStats | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof CustomerWithStats>('business_name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<CustomerWithStats | null>(null);
  const { notifications, addNotification, removeNotification } = useNotifications();

  // Fetch customer data
  const fetchCustomersData = async () => {
    try {
      setLoading(true);
      const [customersData, invoicesData] = await Promise.all([
        customerApi.getCustomers(),
        invoiceApi.getInvoices(),
      ]);

      // Calculate stats for each customer
      const customersWithStats: CustomerWithStats[] = customersData.map(customer => {
        const customerInvoices = invoicesData.filter(inv => inv.customer_id === customer.customer_id);
        const totalOwed = customerInvoices.reduce((sum, inv) => sum + inv.balance_due, 0);
        const lastInvoice = customerInvoices.sort((a, b) =>
          new Date(b.invoice_date).getTime() - new Date(a.invoice_date).getTime()
        )[0];

        return {
          ...customer,
          totalInvoices: customerInvoices.length,
          totalOwed,
          lastOrderDate: lastInvoice?.invoice_date || null,
          isOverLimit: false,
        };
      });

      setCustomers(customersWithStats);
    } catch (error) {
      console.error('Failed to fetch customers and invoices:', error);
      addNotification({
        type: 'error',
        title: 'Loading Failed',
        message: 'Failed to load customer data. Please refresh the page.'
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchCustomersData();
  }, []);

  // Handle column sorting
  const handleSort = (field: keyof CustomerWithStats) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Filter and sort customers
  const filteredAndSortedCustomers = customers
    .filter(customer => {
      if (!searchTerm) return true;

      const searchLower = searchTerm.toLowerCase();
      return (
        customer.business_name.toLowerCase().includes(searchLower) ||
        customer.customer_code.toLowerCase().includes(searchLower) ||
        (customer.contact_person && customer.contact_person.toLowerCase().includes(searchLower)) ||
        (customer.phone && customer.phone.toLowerCase().includes(searchLower)) ||
        (customer.email && customer.email.toLowerCase().includes(searchLower))
      );
    })
    .sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      // Handle null/undefined values
      if (aValue === null || aValue === undefined) aValue = '';
      if (bValue === null || bValue === undefined) bValue = '';

      // Convert to strings for comparison if not numbers
      if (typeof aValue === 'string') aValue = aValue.toLowerCase();
      if (typeof bValue === 'string') bValue = bValue.toLowerCase();

      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  // Calculate statistics
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter(c => c.is_active).length;
  const inactiveCustomers = customers.filter(c => !c.is_active).length;
  const deliveryCustomers = customers.filter(c => c.requires_delivery).length;
  const totalOwed = customers.reduce((sum, c) => sum + c.totalOwed, 0);

  // Bulk actions functions
  const handleSelectAll = () => {
    if (selectedCustomers.length === filteredAndSortedCustomers.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(filteredAndSortedCustomers.map(c => c.customer_id));
    }
  };

  const handleSelectCustomer = (customerId: string) => {
    setSelectedCustomers(prev =>
      prev.includes(customerId)
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  const handleBulkAction = (action: string) => {
    console.log(`Bulk action: ${action} for customers:`, selectedCustomers);
    // Here you would implement the actual bulk actions
    setSelectedCustomers([]);
    setShowBulkActions(false);
  };

  // Delete customer
  const handleDeleteCustomer = (customer: CustomerWithStats) => {
    setCustomerToDelete(customer);
  };

  const confirmDeleteCustomer = async () => {
    if (!customerToDelete) return;

    try {
      const result = await customerApi.deleteCustomer(customerToDelete.customer_id);

      if (result) {
        if (result.soft_delete) {
          addNotification({
            type: 'warning',
            title: 'Customer Deactivated',
            message: `${customerToDelete.business_name} has been deactivated because they have existing invoices.`
          });
        } else {
          addNotification({
            type: 'success',
            title: 'Customer Deleted',
            message: `${customerToDelete.business_name} has been permanently deleted.`
          });
        }

        // Refresh the customer list without reloading the page
        await fetchCustomersData();
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      addNotification({
        type: 'error',
        title: 'Delete Failed',
        message: `Failed to delete ${customerToDelete.business_name}: ${errorMessage}`
      });
    } finally {
      setCustomerToDelete(null);
    }
  };

  // Format date
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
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
            <div className="text-artdeco-secondary">Loading customers...</div>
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
          <h1 className="section-title">Customer Management</h1>
          <button
            onClick={() => onNavigate?.('create-customer')}
            className="art-deco-button flex items-center gap-2"
          >
            <Plus size={20} />
            Add Customer
          </button>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="art-deco-card p-6"
        >
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gold-500" size={20} />
            <input
              type="text"
              placeholder="Search customers by name, code, contact, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="art-deco-input pl-10 w-full"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary hover:text-gold-500"
              >
                ×
              </button>
            )}
          </div>
        </motion.div>


        {/* Customers Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="art-deco-card overflow-hidden"
        >
          <div className="p-6 border-b border-gold-500 border-opacity-20">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-artdeco-primary font-display">
                Customer Directory
              </h3>
              <div className="text-artdeco-secondary">
                Showing {filteredAndSortedCustomers.length} of {totalCustomers} customers
              </div>
            </div>

            {/* Bulk Actions Bar */}
            {selectedCustomers.length > 0 && (
              <div className="flex items-center justify-between bg-gold-500 bg-opacity-10 p-3 rounded-lg border border-gold-500 border-opacity-30">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-artdeco-primary">
                    {selectedCustomers.length} customer{selectedCustomers.length !== 1 ? 's' : ''} selected
                  </span>
                  <button
                    onClick={() => setSelectedCustomers([])}
                    className="text-xs text-artdeco-secondary hover:text-artdeco-primary"
                  >
                    Clear Selection
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleBulkAction('activate')}
                    className="art-deco-button-secondary text-xs py-1 px-3"
                  >
                    Activate
                  </button>
                  <button
                    onClick={() => handleBulkAction('deactivate')}
                    className="art-deco-button-secondary text-xs py-1 px-3"
                  >
                    Deactivate
                  </button>
                  <button
                    onClick={() => handleBulkAction('export')}
                    className="art-deco-button-secondary text-xs py-1 px-3"
                  >
                    Export
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="art-deco-table">
            <table className="w-full">
              <thead>
                <tr className="art-deco-table th">
                  <th className="text-left p-4 w-12">
                    <input
                      type="checkbox"
                      checked={selectedCustomers.length === filteredAndSortedCustomers.length && filteredAndSortedCustomers.length > 0}
                      onChange={handleSelectAll}
                      className="w-4 h-4"
                    />
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('business_name')}
                      className="flex items-center gap-2 text-left hover:text-gold-500 transition-colors"
                    >
                      Customer
                      {sortField === 'business_name' && (
                        sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                      )}
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('contact_person')}
                      className="flex items-center gap-2 text-left hover:text-gold-500 transition-colors"
                    >
                      Contact
                      {sortField === 'contact_person' && (
                        sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                      )}
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('totalOwed')}
                      className="flex items-center gap-2 text-left hover:text-gold-500 transition-colors"
                    >
                      Balance
                      {sortField === 'totalOwed' && (
                        sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                      )}
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('lastOrderDate')}
                      className="flex items-center gap-2 text-left hover:text-gold-500 transition-colors"
                    >
                      Last Order
                      {sortField === 'lastOrderDate' && (
                        sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                      )}
                    </button>
                  </th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedCustomers.map((customer) => (
                  <tr
                    key={customer.customer_id}
                    className="art-deco-table td hover:bg-gold-500 hover:bg-opacity-5 transition-colors"
                  >
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selectedCustomers.includes(customer.customer_id)}
                        onChange={() => handleSelectCustomer(customer.customer_id)}
                        className="w-4 h-4"
                      />
                    </td>
                    <td className="p-4">
                      <div className="space-y-2">
                        <button
                          onClick={() => {
                            console.log('Customer clicked:', customer.business_name, 'ID:', customer.customer_id, 'Type:', typeof customer.customer_id);
                            if (onNavigate) {
                              const navPath = `customer-profile/${customer.customer_id}`;
                              console.log('Navigation path:', navPath);
                              onNavigate(navPath);
                            } else {
                              console.error('onNavigate is not defined');
                            }
                          }}
                          className="font-semibold text-artdeco-primary hover:text-gold-500 transition-colors text-left"
                        >
                          {customer.business_name}
                        </button>
                        <div className="flex items-center gap-2">
                          {/* Status Indicator */}
                          <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                            customer.is_active
                              ? 'bg-green-500 bg-opacity-20 text-green-400 border border-green-500 border-opacity-30'
                              : 'bg-red-500 bg-opacity-20 text-red-400 border border-red-500 border-opacity-30'
                          }`}>
                            {customer.is_active ? <CheckCircle size={12} /> : <XCircle size={12} />}
                            {customer.is_active ? 'Active' : 'Inactive'}
                          </span>
                          {/* Delivery Indicator */}
                          {customer.requires_delivery && (
                            <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-blue-500 bg-opacity-20 text-blue-400 border border-blue-500 border-opacity-30">
                              <Truck size={12} />
                              Delivery
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-artdeco-secondary opacity-70">
                          Code: {customer.customer_code}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        {customer.contact_person && (
                          <div className="text-sm text-artdeco-secondary">
                            {customer.contact_person}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-artdeco-secondary opacity-70">
                          <Phone size={12} />
                          {customer.phone}
                        </div>
                        {customer.email && (
                          <div className="flex items-center gap-2 text-xs text-artdeco-secondary opacity-70">
                            <Mail size={12} />
                            {customer.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm font-semibold text-artdeco-secondary">
                        ${customer.totalOwed.toFixed(2)}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-artdeco-secondary">
                        <Calendar size={14} />
                        <div>
                          <div className="text-sm">
                            {formatDate(customer.lastOrderDate)}
                          </div>
                          <div className="text-xs opacity-70">
                            {customer.totalInvoices} orders
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="p-2 text-yellow-400 hover:text-yellow-300 transition-colors"
                          title="View Customer Details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => onNavigate && onNavigate(`edit-customer/${customer.customer_id}`)}
                          className="p-2 text-artdeco-secondary hover:text-gold-500 transition-colors"
                          title="Edit Customer"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => onNavigate && onNavigate(`create-invoice?customer_id=${customer.customer_id}`)}
                          className="p-2 text-blue-400 hover:text-blue-300 transition-colors"
                          title="Create Invoice"
                        >
                          <FileText size={16} />
                        </button>
                        <button
                          onClick={() => onNavigate && onNavigate(`create-payment?customer_id=${customer.customer_id}`)}
                          className="p-2 text-green-400 hover:text-green-300 transition-colors"
                          title="Record Payment"
                        >
                          <CreditCard size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteCustomer(customer)}
                          className="p-2 text-red-400 hover:text-red-300 transition-colors"
                          title="Delete Customer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Customer Detail Modal */}
        {selectedCustomer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedCustomer(null)}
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
                  <div>
                    <h3 className="text-2xl font-bold text-artdeco-primary font-display">
                      {selectedCustomer.business_name}
                    </h3>
                    <p className="text-artdeco-secondary">{selectedCustomer.customer_code}</p>
                  </div>
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="text-artdeco-secondary hover:text-gold-500 text-3xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Contact Information */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Contact Information</h4>
                    <div className="space-y-2">
                      {selectedCustomer.contact_person && (
                        <div className="flex items-center gap-3">
                          <Users size={16} className="text-gold-500" />
                          <span className="text-artdeco-secondary">{selectedCustomer.contact_person}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <Phone size={16} className="text-gold-500" />
                        <span className="text-artdeco-secondary">{selectedCustomer.phone}</span>
                      </div>
                      {selectedCustomer.email && (
                        <div className="flex items-center gap-3">
                          <Mail size={16} className="text-gold-500" />
                          <span className="text-artdeco-secondary">{selectedCustomer.email}</span>
                        </div>
                      )}
                      {selectedCustomer.address && (
                        <div className="flex items-start gap-3">
                          <MapPin size={16} className="text-gold-500 mt-0.5" />
                          <div className="text-artdeco-secondary">
                            <div>{selectedCustomer.address}</div>
                            <div>{selectedCustomer.city}, {selectedCustomer.state} {selectedCustomer.zip_code}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Business Details</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-artdeco-secondary">Payment Terms:</span>
                        <span className="font-semibold text-artdeco-primary">
                          {selectedCustomer.payment_terms} days
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-artdeco-secondary">Delivery Required:</span>
                        <span className="font-semibold text-artdeco-primary">
                          {selectedCustomer.requires_delivery ? 'Yes' : 'No'}
                        </span>
                      </div>
                      {selectedCustomer.preferred_delivery_time && (
                        <div className="flex justify-between">
                          <span className="text-artdeco-secondary">Preferred Time:</span>
                          <span className="font-semibold text-artdeco-primary">
                            {selectedCustomer.preferred_delivery_time}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="border-t border-gold-500 border-opacity-20 pt-6">
                  <h4 className="text-lg font-bold text-artdeco-primary mb-4">Financial Summary</h4>
                  <div className="grid md:grid-cols-4 gap-4">
                    <div className="metric-card">
                      <p className="metric-label">Total Orders</p>
                      <p className="metric-value">{selectedCustomer.totalInvoices}</p>
                    </div>
                    <div className="metric-card">
                      <p className="metric-label">Amount Owed</p>
                      <p className="metric-value">
                        ${selectedCustomer.totalOwed.toFixed(2)}
                      </p>
                    </div>
                    <div className="metric-card">
                      <p className="metric-label">Last Order</p>
                      <p className="metric-value text-sm">
                        {formatDate(selectedCustomer.lastOrderDate)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions Section */}
                <div className="border-t border-gold-500 border-opacity-20 pt-6">
                  <h4 className="text-lg font-bold text-artdeco-primary mb-4">Quick Actions</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        onNavigate && onNavigate(`create-invoice?customer_id=${selectedCustomer.customer_id}`);
                      }}
                      className="art-deco-button flex items-center justify-center gap-2 text-sm py-3"
                    >
                      <FileText size={16} />
                      Create Invoice
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        onNavigate && onNavigate(`edit-customer/${selectedCustomer.customer_id}`);
                      }}
                      className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
                    >
                      <Edit size={16} />
                      Edit Customer
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        onNavigate && onNavigate(`invoices?customer_id=${selectedCustomer.customer_id}`);
                      }}
                      className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
                    >
                      <FileText size={16} />
                      View Orders
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        onNavigate && onNavigate(`create-payment?customer_id=${selectedCustomer.customer_id}`);
                      }}
                      className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
                    >
                      <CreditCard size={16} />
                      Record Payment
                    </button>
                  </div>
                </div>

                {/* Notes */}
                {selectedCustomer.notes && (
                  <div className="border-t border-gold-500 border-opacity-20 pt-6">
                    <h4 className="text-lg font-bold text-artdeco-primary mb-3">Notes</h4>
                    <p className="text-artdeco-secondary bg-navy-600 p-4 rounded border border-gold-500 border-opacity-20">
                      {selectedCustomer.notes}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Create Customer Modal */}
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
                    Add New Customer
                  </h3>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="text-artdeco-secondary hover:text-gold-500 text-3xl font-bold"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6">
                <form className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Business Name *
                      </label>
                      <input
                        type="text"
                        required
                        className="art-deco-input w-full"
                        placeholder="Enter business name"
                      />
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Customer Code
                      </label>
                      <input
                        type="text"
                        className="art-deco-input w-full"
                        placeholder="Auto-generated if empty"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Contact Person
                      </label>
                      <input
                        type="text"
                        className="art-deco-input w-full"
                        placeholder="Primary contact name"
                      />
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        className="art-deco-input w-full"
                        placeholder="(555) 000-0000"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-artdeco-secondary font-medium mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="art-deco-input w-full"
                      placeholder="contact@business.com"
                    />
                  </div>

                  <div>
                    <label className="block text-artdeco-secondary font-medium mb-2">
                      Address
                    </label>
                    <input
                      type="text"
                      className="art-deco-input w-full"
                      placeholder="Street address"
                    />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        City
                      </label>
                      <input
                        type="text"
                        className="art-deco-input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        State
                      </label>
                      <input
                        type="text"
                        className="art-deco-input w-full"
                        placeholder="TX"
                      />
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        ZIP Code
                      </label>
                      <input
                        type="text"
                        className="art-deco-input w-full"
                        placeholder="78701"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Credit Limit
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="art-deco-input w-full"
                        placeholder="5000.00"
                      />
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Payment Terms (Days)
                      </label>
                      <select className="art-deco-input w-full">
                        <option value="14">14 days</option>
                        <option value="21">21 days</option>
                        <option value="30" selected>30 days</option>
                        <option value="60">60 days</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="requires-delivery"
                        className="w-4 h-4"
                      />
                      <label htmlFor="requires-delivery" className="text-artdeco-secondary">
                        Requires Delivery
                      </label>
                    </div>
                    <div>
                      <label className="block text-artdeco-secondary font-medium mb-2">
                        Preferred Delivery Time
                      </label>
                      <input
                        type="time"
                        className="art-deco-input w-full"
                        defaultValue="08:00"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-artdeco-secondary font-medium mb-2">
                      Notes
                    </label>
                    <textarea
                      className="art-deco-input w-full h-20 resize-none"
                      placeholder="Special instructions, preferences, or notes about this customer..."
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="flex-1 px-4 py-2 border border-artdeco-secondary text-artdeco-secondary hover:bg-artdeco-secondary hover:text-navy-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="art-deco-button flex-1"
                    >
                      Add Customer
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Delete Confirmation Modal */}
        {customerToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setCustomerToDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="art-deco-card max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gold-500 border-opacity-20">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-red-400" size={24} />
                  <h3 className="text-xl font-bold text-artdeco-primary font-display">
                    Confirm Delete
                  </h3>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-artdeco-secondary">
                  Are you sure you want to delete <strong>{customerToDelete.business_name}</strong>?
                </p>

{customerToDelete.totalInvoices > 0 ? (
                  <div className="bg-yellow-500 bg-opacity-10 border border-yellow-500 border-opacity-30 rounded p-3">
                    <p className="text-yellow-400 text-sm">
                      <strong>Note:</strong> This customer has {customerToDelete.totalInvoices} existing orders.
                      They will be deactivated instead of permanently deleted to preserve invoice history.
                    </p>
                  </div>
                ) : (
                  <div className="bg-red-500 bg-opacity-10 border border-red-500 border-opacity-30 rounded p-3">
                    <p className="text-red-400 text-sm">
                      <strong>Warning:</strong> This customer will be permanently deleted. This action cannot be undone.
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setCustomerToDelete(null)}
                    className="flex-1 px-4 py-2 border border-artdeco-secondary text-artdeco-secondary hover:bg-artdeco-secondary hover:text-navy-800 transition-colors rounded"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteCustomer}
                    className="flex-1 px-4 py-2 bg-red-500 text-white hover:bg-red-600 transition-colors rounded font-medium"
                  >
                    {customerToDelete.totalInvoices > 0 ? 'Deactivate' : 'Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
      <NotificationContainer notifications={notifications} onDismiss={removeNotification} />
    </motion.div>
  );
};