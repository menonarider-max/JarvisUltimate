import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  Search,
  Plus,
  Filter,
  Calendar,
  DollarSign,
  Eye,
  X,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  FileText,
  User,
  Banknote
} from 'lucide-react';
import { customerApi, invoiceApi, Customer, Invoice } from '../../services/api';

interface Payment {
  payment_id: string;
  invoice_id: string;
  customer_id: string;
  amount: number;
  payment_method: 'cash' | 'check' | 'credit_card' | 'ach' | 'wire_transfer';
  payment_date: string;
  reference_number?: string;
  notes?: string;
  status: 'completed' | 'pending' | 'failed' | 'voided';
  invoice_number: string;
  customer_name: string;
}

interface PaymentStats {
  totalCollected: number;
  paymentsThisMonth: number;
  pendingPayments: number;
  averagePayment: number;
}

interface PaymentsProps {
  onNavigate?: (page: string) => void;
}

export const Payments: React.FC<PaymentsProps> = ({ onNavigate }) => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats>({
    totalCollected: 0,
    paymentsThisMonth: 0,
    pendingPayments: 0,
    averagePayment: 0
  });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  useEffect(() => {
    loadPaymentData();
  }, []);

  const loadPaymentData = async () => {
    try {
      setLoading(true);
      const [customersData, invoicesData] = await Promise.all([
        customerApi.getCustomers(),
        invoiceApi.getInvoices()
      ]);

      setCustomers(customersData);
      setInvoices(invoicesData);

      // Generate mock payment data based on invoices
      const mockPayments = generateMockPayments(invoicesData, customersData);
      setPayments(mockPayments);

      // Calculate stats
      const currentMonth = new Date().getMonth();
      const totalCollected = mockPayments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0);
      const paymentsThisMonth = mockPayments.filter(p => {
        const paymentMonth = new Date(p.payment_date).getMonth();
        return paymentMonth === currentMonth && p.status === 'completed';
      }).length;
      const pendingPayments = mockPayments.filter(p => p.status === 'pending').length;
      const completedPayments = mockPayments.filter(p => p.status === 'completed');
      const averagePayment = completedPayments.length > 0 ? totalCollected / completedPayments.length : 0;

      setStats({
        totalCollected,
        paymentsThisMonth,
        pendingPayments,
        averagePayment
      });
    } catch (error) {
      console.error('Failed to load payment data:', error);
      // Use fallback mock data
      const mockPayments = generateFallbackMockPayments();
      setPayments(mockPayments);
      setStats({
        totalCollected: 45750,
        paymentsThisMonth: 18,
        pendingPayments: 3,
        averagePayment: 2542
      });
    } finally {
      setLoading(false);
    }
  };

  const generateMockPayments = (invoicesData: Invoice[], customersData: Customer[]): Payment[] => {
    const methods: Payment['payment_method'][] = ['cash', 'check', 'credit_card', 'ach', 'wire_transfer'];
    const statuses: Payment['status'][] = ['completed', 'completed', 'completed', 'completed', 'pending', 'failed'];

    return invoicesData
      .filter(invoice => invoice.amount_paid > 0 || Math.random() > 0.7) // Some invoices have payments
      .slice(0, 25) // Limit to reasonable number
      .map((invoice, index) => {
        const customer = customersData.find(c => c.customer_id === invoice.customer_id);
        const paymentAmount = invoice.amount_paid > 0 ? invoice.amount_paid : Math.min(
          invoice.balance_due,
          Math.floor(Math.random() * invoice.total_amount) + 100
        );

        return {
          payment_id: `PAY-${String(index + 1).padStart(3, '0')}`,
          invoice_id: invoice.invoice_id,
          customer_id: invoice.customer_id,
          amount: paymentAmount,
          payment_method: methods[Math.floor(Math.random() * methods.length)],
          payment_date: new Date(Date.now() - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
          reference_number: Math.random() > 0.5 ? `REF${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}` : undefined,
          notes: Math.random() > 0.7 ? 'Payment processed via voice command' : undefined,
          status: statuses[Math.floor(Math.random() * statuses.length)],
          invoice_number: invoice.invoice_number,
          customer_name: customer?.business_name || 'Unknown Customer'
        };
      });
  };

  const generateFallbackMockPayments = (): Payment[] => {
    return [
      {
        payment_id: 'PAY-001',
        invoice_id: 'inv-001',
        customer_id: 'cust-001',
        amount: 1500.00,
        payment_method: 'check',
        payment_date: '2025-09-20',
        reference_number: 'REF1001',
        notes: 'Payment for fresh produce delivery',
        status: 'completed',
        invoice_number: 'INV-2025-001',
        customer_name: 'Rodriguez Market'
      },
      {
        payment_id: 'PAY-002',
        invoice_id: 'inv-002',
        customer_id: 'cust-002',
        amount: 2350.75,
        payment_method: 'ach',
        payment_date: '2025-09-19',
        reference_number: 'REF1002',
        notes: 'Electronic payment - weekly order',
        status: 'completed',
        invoice_number: 'INV-2025-002',
        customer_name: 'Fresh Foods Inc'
      },
      {
        payment_id: 'PAY-003',
        invoice_id: 'inv-003',
        customer_id: 'cust-003',
        amount: 850.25,
        payment_method: 'cash',
        payment_date: '2025-09-21',
        notes: 'Cash payment received',
        status: 'completed',
        invoice_number: 'INV-2025-003',
        customer_name: 'Corner Store LLC'
      },
      {
        payment_id: 'PAY-004',
        invoice_id: 'inv-004',
        customer_id: 'cust-004',
        amount: 3200.00,
        payment_method: 'credit_card',
        payment_date: '2025-09-22',
        reference_number: 'REF1004',
        status: 'pending',
        invoice_number: 'INV-2025-004',
        customer_name: 'Metro Grocers'
      }
    ];
  };

  const getFilteredPayments = () => {
    return payments.filter(payment => {
      const matchesSearch =
        payment.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.payment_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (payment.reference_number && payment.reference_number.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesMethod = selectedMethod === 'all' || payment.payment_method === selectedMethod;
      const matchesStatus = selectedStatus === 'all' || payment.status === selectedStatus;

      return matchesSearch && matchesMethod && matchesStatus;
    });
  };

  const getStatusColor = (status: Payment['status']) => {
    switch (status) {
      case 'completed': return 'text-green-500';
      case 'pending': return 'text-yellow-500';
      case 'failed': return 'text-red-500';
      case 'voided': return 'text-gray-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: Payment['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle size={16} />;
      case 'pending': return <AlertCircle size={16} />;
      case 'failed': return <X size={16} />;
      case 'voided': return <X size={16} />;
      default: return <AlertCircle size={16} />;
    }
  };

  const getMethodIcon = (method: Payment['payment_method']) => {
    switch (method) {
      case 'cash': return <Banknote size={16} />;
      case 'check': return <FileText size={16} />;
      case 'credit_card': return <CreditCard size={16} />;
      case 'ach': return <TrendingUp size={16} />;
      case 'wire_transfer': return <TrendingUp size={16} />;
      default: return <DollarSign size={16} />;
    }
  };

  const formatMethodName = (method: Payment['payment_method']) => {
    switch (method) {
      case 'cash': return 'Cash';
      case 'check': return 'Check';
      case 'credit_card': return 'Credit Card';
      case 'ach': return 'ACH Transfer';
      case 'wire_transfer': return 'Wire Transfer';
      default: return method;
    }
  };

  const StatCard = ({ title, value, icon, subtitle }: { title: string; value: string | number; icon: React.ReactNode; subtitle?: string }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="art-deco-card p-6"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-artdeco-accent">{icon}</div>
        <div className="text-right">
          <div className="text-2xl font-display font-bold text-artdeco-primary">{value}</div>
          <div className="text-sm text-artdeco-secondary opacity-70">{title}</div>
          {subtitle && <div className="text-xs text-artdeco-accent">{subtitle}</div>}
        </div>
      </div>
    </motion.div>
  );


  const PaymentDetailModal = ({ payment }: { payment: Payment }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={() => setSelectedPayment(null)}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-artdeco-light rounded-lg max-w-2xl w-full"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-artdeco-accent">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-semibold text-artdeco-primary">
              Payment Details
            </h2>
            <button
              onClick={() => setSelectedPayment(null)}
              className="text-artdeco-secondary hover:text-artdeco-primary transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm text-artdeco-secondary">Payment ID</label>
                <div className="font-mono text-artdeco-primary">{payment.payment_id}</div>
              </div>
              <div>
                <label className="text-sm text-artdeco-secondary">Invoice</label>
                <div className="text-artdeco-primary">{payment.invoice_number}</div>
              </div>
              <div>
                <label className="text-sm text-artdeco-secondary">Customer</label>
                <div className="text-artdeco-primary">{payment.customer_name}</div>
              </div>
              <div>
                <label className="text-sm text-artdeco-secondary">Status</label>
                <div className={`flex items-center gap-2 ${getStatusColor(payment.status)}`}>
                  {getStatusIcon(payment.status)}
                  <span className="capitalize">{payment.status}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-artdeco-secondary">Amount</label>
                <div className="text-2xl font-bold text-artdeco-primary">${payment.amount.toFixed(2)}</div>
              </div>
              <div>
                <label className="text-sm text-artdeco-secondary">Payment Method</label>
                <div className="flex items-center gap-2 text-artdeco-primary">
                  {getMethodIcon(payment.payment_method)}
                  <span>{formatMethodName(payment.payment_method)}</span>
                </div>
              </div>
              <div>
                <label className="text-sm text-artdeco-secondary">Payment Date</label>
                <div className="text-artdeco-primary">{new Date(payment.payment_date).toLocaleDateString()}</div>
              </div>
              {payment.reference_number && (
                <div>
                  <label className="text-sm text-artdeco-secondary">Reference Number</label>
                  <div className="font-mono text-artdeco-primary">{payment.reference_number}</div>
                </div>
              )}
            </div>
          </div>

          {payment.notes && (
            <div className="mt-6">
              <label className="text-sm text-artdeco-secondary">Notes</label>
              <div className="mt-1 p-3 bg-artdeco-secondary bg-opacity-10 rounded-lg text-artdeco-primary">
                {payment.notes}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pt-32 pb-12 px-6"
      >
        <div className="container mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-artdeco-accent"></div>
          </div>
        </div>
      </motion.div>
    );
  }

  const filteredPayments = getFilteredPayments();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="section-title"
        >
          Payment Processing
        </motion.h1>

        {/* Statistics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <StatCard
            title="Total Collected"
            value={`$${stats.totalCollected.toLocaleString()}`}
            icon={<DollarSign size={24} />}
            subtitle="This period"
          />
          <StatCard
            title="Payments This Month"
            value={stats.paymentsThisMonth}
            icon={<TrendingUp size={24} />}
            subtitle="Completed"
          />
          <StatCard
            title="Pending Payments"
            value={stats.pendingPayments}
            icon={<AlertCircle size={24} />}
            subtitle="Requires attention"
          />
          <StatCard
            title="Average Payment"
            value={`$${stats.averagePayment.toLocaleString()}`}
            icon={<CreditCard size={24} />}
            subtitle="Per transaction"
          />
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="art-deco-card p-6 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex flex-col md:flex-row gap-4 items-center flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" size={20} />
                <input
                  type="text"
                  placeholder="Search payments, invoices, customers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">Cash</option>
                  <option value="check">Check</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="ach">ACH</option>
                  <option value="wire_transfer">Wire Transfer</option>
                </select>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value="all">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="voided">Voided</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => onNavigate?.('create-payment')}
              className="art-deco-button flex items-center gap-2"
            >
              <Plus size={20} />
              Record Payment
            </button>
          </div>
        </motion.div>

        {/* Payments Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="art-deco-card overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-artdeco-secondary bg-opacity-10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Payment ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Invoice</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-artdeco-secondary uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-artdeco-secondary bg-opacity-5 divide-y divide-artdeco-accent">
                {filteredPayments.map((payment) => (
                  <tr key={payment.payment_id} className="hover:bg-artdeco-secondary hover:bg-opacity-5">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-mono text-sm text-artdeco-primary">{payment.payment_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User size={16} className="text-artdeco-secondary mr-2" />
                        <div className="text-sm text-artdeco-primary">{payment.customer_name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-artdeco-primary">{payment.invoice_number}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-artdeco-primary">${payment.amount.toFixed(2)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-artdeco-secondary">
                        {getMethodIcon(payment.payment_method)}
                        <span>{formatMethodName(payment.payment_method)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-artdeco-secondary">
                      {new Date(payment.payment_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
                        {getStatusIcon(payment.status)}
                        <span className="capitalize">{payment.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => setSelectedPayment(payment)}
                        className="text-artdeco-accent hover:text-artdeco-primary transition-colors"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredPayments.length === 0 && (
              <div className="text-center py-12">
                <CreditCard size={48} className="mx-auto text-artdeco-secondary mb-4" />
                <h3 className="text-lg font-medium text-artdeco-secondary mb-2">No payments found</h3>
                <p className="text-artdeco-secondary">Try adjusting your search criteria or record a new payment.</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Modals */}
      {selectedPayment && <PaymentDetailModal payment={selectedPayment} />}
    </motion.div>
  );
};