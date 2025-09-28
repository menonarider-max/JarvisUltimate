import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Calendar,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  FileText,
  Eye,
  X,
  Send,
  Repeat,
  Building,
  TrendingUp,
  Filter
} from 'lucide-react';

interface Expense {
  expense_id: string;
  vendor_name: string;
  category: string;
  amount: number;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue' | 'scheduled';
  payment_method?: 'square' | 'ach' | 'check' | 'wire';
  description: string;
  invoice_number?: string;
  is_recurring: boolean;
  recurrence_period?: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  notes?: string;
  created_at: string;
  paid_date?: string;
  payment_reference?: string;
}

interface ExpenseStats {
  totalPending: number;
  totalOverdue: number;
  monthlyTotal: number;
  averageExpense: number;
}

interface ExpensesProps {
  onNavigate?: (page: string) => void;
}

export const Expenses: React.FC<ExpensesProps> = ({ onNavigate }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [stats, setStats] = useState<ExpenseStats>({ totalPending: 0, totalOverdue: 0, monthlyTotal: 0, averageExpense: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [vendors, setVendors] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    loadExpenseData();
  }, []);

  const loadExpenseData = async () => {
    try {
      setLoading(true);

      // Mock data for now
      const mockExpenses: Expense[] = [
        {
          expense_id: '1',
          vendor_name: 'Electric Company',
          category: 'Utilities',
          amount: 450.00,
          due_date: '2024-01-15',
          status: 'pending',
          description: 'Monthly electricity bill',
          is_recurring: true,
          recurrence_period: 'monthly',
          created_at: '2024-01-01T00:00:00Z'
        },
        {
          expense_id: '2',
          vendor_name: 'Office Supplies Inc',
          category: 'Office',
          amount: 120.50,
          due_date: '2024-01-10',
          status: 'paid',
          description: 'Office supplies and stationery',
          is_recurring: false,
          created_at: '2024-01-01T00:00:00Z',
          paid_date: '2024-01-08T00:00:00Z'
        }
      ];

      setExpenses(mockExpenses);
      setStats({
        totalPending: 450.00,
        totalOverdue: 0,
        monthlyTotal: 570.50,
        averageExpense: 285.25
      });
      setVendors(['Electric Company', 'Office Supplies Inc']);
    } catch (error) {
      console.error('Error loading expense data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredExpenses = () => {
    return expenses.filter(expense => {
      const matchesSearch = !searchTerm ||
        expense.vendor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.description.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = selectedStatus === 'all' || expense.status === selectedStatus;
      const matchesCategory = selectedCategory === 'all' || expense.category === selectedCategory;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="text-green-400" size={16} />;
      case 'overdue': return <AlertTriangle className="text-red-400" size={16} />;
      case 'scheduled': return <Clock className="text-blue-400" size={16} />;
      default: return <Clock className="text-yellow-400" size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-400';
      case 'overdue': return 'text-red-400';
      case 'scheduled': return 'text-blue-400';
      default: return 'text-yellow-400';
    }
  };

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

  const filteredExpenses = getFilteredExpenses();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <h1 className="section-title">Business Expenses</h1>
          <button
            onClick={() => onNavigate?.('create-expense')}
            className="art-deco-button flex items-center gap-2"
          >
            <Plus size={20} />
            Add Expense
          </button>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="art-deco-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-artdeco-secondary opacity-80">Total Pending</div>
                <div className="text-2xl font-bold text-artdeco-primary">${stats.totalPending.toFixed(2)}</div>
              </div>
              <Clock className="text-yellow-400" size={24} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="art-deco-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-artdeco-secondary opacity-80">Overdue</div>
                <div className="text-2xl font-bold text-red-400">${stats.totalOverdue.toFixed(2)}</div>
              </div>
              <AlertTriangle className="text-red-400" size={24} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="art-deco-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-artdeco-secondary opacity-80">Monthly Total</div>
                <div className="text-2xl font-bold text-artdeco-primary">${stats.monthlyTotal.toFixed(2)}</div>
              </div>
              <TrendingUp className="text-artdeco-accent" size={24} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="art-deco-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-artdeco-secondary opacity-80">Average</div>
                <div className="text-2xl font-bold text-artdeco-primary">${stats.averageExpense.toFixed(2)}</div>
              </div>
              <DollarSign className="text-artdeco-accent" size={24} />
            </div>
          </motion.div>
        </div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="art-deco-card p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" size={20} />
              <input
                type="text"
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="scheduled">Scheduled</option>
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent"
            >
              <option value="all">All Categories</option>
              <option value="Utilities">Utilities</option>
              <option value="Rent">Rent</option>
              <option value="Inventory">Inventory</option>
              <option value="Insurance">Insurance</option>
              <option value="Office">Office</option>
            </select>

            <button
              onClick={() => onNavigate?.('create-expense')}
              className="art-deco-button flex items-center gap-2"
            >
              <Plus size={20} />
              Add Expense
            </button>
          </div>
        </motion.div>

        {/* Expenses List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="art-deco-card overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-artdeco-secondary bg-opacity-10">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-artdeco-secondary">Vendor</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-artdeco-secondary">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-artdeco-secondary">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-artdeco-secondary">Due Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-artdeco-secondary">Status</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-artdeco-secondary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense, index) => (
                  <motion.tr
                    key={expense.expense_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 + index * 0.05 }}
                    className="border-b border-artdeco-accent border-opacity-20 hover:bg-artdeco-secondary hover:bg-opacity-5"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-artdeco-primary">{expense.vendor_name}</div>
                        <div className="text-sm text-artdeco-secondary opacity-70">{expense.description}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-artdeco-secondary">{expense.category}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-artdeco-primary">${expense.amount.toFixed(2)}</span>
                    </td>
                    <td className="px-6 py-4 text-artdeco-secondary">
                      {new Date(expense.due_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className={`flex items-center gap-2 ${getStatusColor(expense.status)}`}>
                        {getStatusIcon(expense.status)}
                        <span className="capitalize font-medium">{expense.status}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedExpense(expense)}
                          className="text-artdeco-secondary hover:text-artdeco-primary transition-colors"
                          title="View details"
                        >
                          <Eye size={18} />
                        </button>
                        {expense.status === 'pending' && (
                          <button
                            className="text-green-400 hover:text-green-300 transition-colors"
                            title="Pay now"
                          >
                            <Send size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredExpenses.length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="mx-auto h-12 w-12 text-artdeco-secondary opacity-50 mb-4" />
              <h3 className="text-lg font-medium text-artdeco-primary mb-2">No expenses found</h3>
              <p className="text-artdeco-secondary opacity-70">
                {searchTerm || selectedStatus !== 'all' || selectedCategory !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Start by adding your first expense'
                }
              </p>
            </div>
          )}
        </motion.div>

        {/* Modals */}
        {showCreateForm && <CreateExpenseModal />}
      </div>
    </motion.div>
  );
};

// Placeholder for CreateExpenseModal
const CreateExpenseModal = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-6"
  >
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="art-deco-card p-6 w-full max-w-2xl"
    >
      <h3 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
        Create Expense (Coming Soon)
      </h3>
      <p className="text-artdeco-secondary mb-6">
        This feature is under development.
      </p>
      <button className="art-deco-button-secondary">Close</button>
    </motion.div>
  </motion.div>
);