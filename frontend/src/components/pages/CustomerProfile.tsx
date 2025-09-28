import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Calendar,
  Truck,
  FileText,
  Edit,
  Receipt,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import { customerApi, invoiceApi, paymentApi, type Customer, type Invoice, type Payment } from '../../services/api';

interface CustomerWithStats extends Customer {
  totalInvoices: number;
  totalOwed: number;
  lastOrderDate: string | null;
  isOverLimit: boolean;
}

interface Transaction {
  id: string;
  type: 'invoice' | 'payment';
  date: string;
  amount: number;
  description: string;
  status: string;
  reference?: string;
  balance?: number;
}

interface CustomerProfileProps {
  customerId: string;
  onBack: () => void;
  onEdit?: (customerId: string) => void;
  onNavigate?: (page: string) => void;
}

export const CustomerProfile: React.FC<CustomerProfileProps> = ({ customerId, onBack, onEdit, onNavigate }) => {
  const [customer, setCustomer] = useState<CustomerWithStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const [customerData, customerStatsData, customerInvoicesData, customerPaymentsData] = await Promise.all([
          customerApi.getCustomer(customerId),
          customerApi.getCustomerStats(customerId),
          fetch(`${customerApi.baseURL || 'http://localhost:8000'}/api/customers/${customerId}/invoices`).then(res => res.json()) as Promise<Invoice[]>,
          paymentApi.getPayments(customerId),
        ]);

        if (!customerData) {
          console.error('Customer not found - customerData is null/undefined');
          console.log('Customer ID:', customerId);
          console.log('customerStatsData:', customerStatsData);
          onBack();
          return;
        }

        // Use backend-calculated stats
        const customerStats = customerStatsData || {
          total_invoices: 0,
          total_outstanding: 0,
          last_order_date: null,
          is_over_limit: false
        };

        const customerWithStats: CustomerWithStats = {
          ...customerData,
          totalInvoices: customerStats.total_invoices,
          totalOwed: customerStats.total_outstanding,
          lastOrderDate: customerStats.last_order_date,
          isOverLimit: customerStats.is_over_limit
        };

        // Create combined transaction timeline
        const allTransactions: Transaction[] = [
          // Add invoices as transactions
          ...customerInvoicesData.map((invoice): Transaction => ({
            id: invoice.invoice_id,
            type: 'invoice',
            date: invoice.invoice_date,
            amount: invoice.total_amount,
            description: `Invoice ${invoice.invoice_number}`,
            status: invoice.status,
            reference: invoice.invoice_number,
            balance: invoice.balance_due,
          })),
          // Add payments as transactions
          ...customerPaymentsData.map((payment): Transaction => ({
            id: payment.payment_id,
            type: 'payment',
            date: payment.payment_date,
            amount: -payment.amount, // Negative to show it reduces balance
            description: `Payment for ${payment.invoice_number}`,
            status: payment.status,
            reference: payment.reference_number,
          })),
        ];

        // Sort transactions by date (newest first)
        allTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        setCustomer(customerWithStats);
        setTransactions(allTransactions);
      } catch (error) {
        console.error('Error fetching customer data:', error);
        console.log('Failed for customer ID:', customerId);
        console.log('Error details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerData();
  }, [customerId, onBack]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  const getTransactionIcon = (transaction: Transaction) => {
    if (transaction.type === 'invoice') {
      switch (transaction.status) {
        case 'paid':
          return <CheckCircle size={16} className="text-green-400" />;
        case 'overdue':
          return <XCircle size={16} className="text-red-400" />;
        case 'sent':
          return <Clock size={16} className="text-yellow-400" />;
        default:
          return <Receipt size={16} className="text-artdeco-secondary" />;
      }
    } else {
      return <DollarSign size={16} className="text-green-400" />;
    }
  };

  const getStatusColor = (transaction: Transaction) => {
    if (transaction.type === 'payment') return 'text-green-400';

    switch (transaction.status) {
      case 'paid':
        return 'text-green-400';
      case 'overdue':
        return 'text-red-400';
      case 'sent':
        return 'text-yellow-400';
      default:
        return 'text-artdeco-secondary';
    }
  };

  if (loading) {
    return (
      <div className="pt-32 pb-12 px-6">
        <div className="container mx-auto max-w-4xl">
          <div className="flex items-center justify-center">
            <div className="text-artdeco-secondary">Loading customer profile...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="pt-32 pb-12 px-6">
        <div className="container mx-auto max-w-4xl">
          <div className="flex items-center justify-center">
            <div className="text-red-400">Customer not found</div>
          </div>
        </div>
      </div>
    );
  }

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
            <h1 className="section-title">{customer.business_name}</h1>
          </div>

          <button
            onClick={() => onEdit && onEdit(customerId)}
            className="art-deco-button flex items-center gap-2"
          >
            <Edit size={20} />
            Edit Customer
          </button>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Building size={20} />
              Business Information
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {customer.contact_person && (
                  <div className="flex items-center gap-3">
                    <User size={16} className="text-artdeco-secondary" />
                    <span className="text-artdeco-secondary">{customer.contact_person}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Phone size={16} className="text-artdeco-secondary" />
                  <span className="text-artdeco-secondary">{customer.phone}</span>
                </div>
                {customer.email && (
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-artdeco-secondary" />
                    <span className="text-artdeco-secondary">{customer.email}</span>
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-start gap-3">
                    <MapPin size={16} className="text-artdeco-secondary mt-1" />
                    <div className="text-artdeco-secondary">
                      <div>{customer.address}</div>
                      <div>{customer.city}, {customer.state} {customer.zip_code}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-sm text-artdeco-secondary opacity-70">Customer Since</div>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {new Date(customer.created_at || Date.now()).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-artdeco-secondary opacity-70">Payment Terms</div>
                  <div className="text-lg font-semibold text-artdeco-primary">
                    {customer.payment_terms} days
                  </div>
                </div>
                <div>
                  <div className="text-sm text-artdeco-secondary opacity-70">Delivery Preferences</div>
                  <div className="text-sm font-semibold text-artdeco-primary">
                    {customer.preferred_delivery_time || 'No special preferences'}
                  </div>
                </div>
                {customer.preferred_delivery_time && (
                  <div>
                    <div className="text-sm text-artdeco-secondary opacity-70">Preferred Delivery Time</div>
                    <div className="text-lg font-semibold text-artdeco-primary flex items-center gap-2">
                      <Truck size={16} />
                      {customer.preferred_delivery_time}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Account Summary */}
          <div className="grid md:grid-cols-4 gap-4">
            <div className="metric-card">
              <p className="metric-label">Total Orders</p>
              <p className="metric-value">{customer.totalInvoices}</p>
            </div>
            <div className="metric-card">
              <p className="metric-label">Amount Owed</p>
              <p className={`metric-value ${customer.isOverLimit ? 'text-red-400' : ''}`}>
                ${customer.totalOwed.toFixed(2)}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-label">Avg Order Value</p>
              <p className="metric-value text-artdeco-primary">
                ${customer.totalInvoices > 0 ? (customer.totalOwed / customer.totalInvoices).toFixed(2) : '0.00'}
              </p>
            </div>
            <div className="metric-card">
              <p className="metric-label">Last Order</p>
              <p className="metric-value text-sm">
                {formatDate(customer.lastOrderDate)}
              </p>
            </div>
          </div>

          {/* Notes */}
          {customer.notes && (
            <div className="art-deco-card p-6">
              <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
                <FileText size={20} />
                Notes
              </h2>
              <p className="text-artdeco-secondary leading-relaxed">
                {customer.notes}
              </p>
            </div>
          )}

          {/* Quick Actions */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <CreditCard size={20} />
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button
                onClick={() => onNavigate && onNavigate(`create-invoice?customer_id=${customerId}`)}
                className="art-deco-button flex items-center justify-center gap-2 text-sm py-3"
              >
                <FileText size={16} />
                Create Invoice
              </button>
              <button
                onClick={() => onNavigate && onNavigate(`create-payment?customer_id=${customerId}`)}
                className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
              >
                <CreditCard size={16} />
                Record Payment
              </button>
              <button
                onClick={() => onEdit && onEdit(customerId)}
                className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
              >
                <Edit size={16} />
                Edit Customer
              </button>
              <button
                onClick={() => onNavigate && onNavigate(`invoices?customer_id=${customerId}`)}
                className="art-deco-button-secondary flex items-center justify-center gap-2 text-sm py-3"
              >
                <Receipt size={16} />
                View All Orders
              </button>
            </div>
          </div>

          {/* Transaction History */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Receipt size={20} />
              Transaction History
            </h2>

            {transactions.length === 0 ? (
              <p className="text-artdeco-secondary text-center py-8">
                No transactions found for this customer.
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 bg-artdeco-surface rounded-lg border border-artdeco-accent/20 hover:border-artdeco-accent/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {getTransactionIcon(transaction)}
                      <div>
                        <div className="font-medium text-artdeco-primary">
                          {transaction.description}
                        </div>
                        <div className="text-sm text-artdeco-secondary opacity-70">
                          {formatDate(transaction.date)}
                          {transaction.reference && (
                            <span className="ml-2">• Ref: {transaction.reference}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`font-semibold ${
                        transaction.amount >= 0 ? 'text-artdeco-primary' : 'text-green-400'
                      }`}>
                        {transaction.amount >= 0 ? '+' : ''}${Math.abs(transaction.amount).toFixed(2)}
                      </div>
                      <div className={`text-sm capitalize ${getStatusColor(transaction)}`}>
                        {transaction.status}
                        {transaction.balance !== undefined && transaction.type === 'invoice' && (
                          <span className="ml-2 text-artdeco-secondary">
                            (Balance: ${transaction.balance.toFixed(2)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};