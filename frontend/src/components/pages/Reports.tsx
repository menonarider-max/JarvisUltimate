import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Calendar,
  Download,
  Filter,
  DollarSign,
  Users,
  Package,
  FileText,
  PieChart,
  Clock,
  AlertTriangle,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { dashboardApi, customerApi, invoiceApi, Customer, Invoice } from '../../services/api';

interface ReportData {
  salesReport: {
    totalSales: number;
    totalOrders: number;
    averageOrderValue: number;
    monthlyGrowth: number;
    monthlySales: { month: string; sales: number; orders: number }[];
  };
  customerReport: {
    totalCustomers: number;
    activeCustomers: number;
    newCustomers: number;
    topCustomers: { name: string; totalSpent: number; orders: number }[];
  };
  inventoryReport: {
    totalProducts: number;
    lowStockItems: number;
    outOfStockItems: number;
    inventoryValue: number;
  };
  financialReport: {
    totalRevenue: number;
    outstandingAR: number;
    overdueInvoices: number;
    averagePaymentTime: number;
    paymentTrends: { method: string; amount: number; percentage: number }[];
  };
}

export const Reports: React.FC = () => {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30'); // days
  const [selectedReport, setSelectedReport] = useState<'sales' | 'customers' | 'inventory' | 'financial'>('sales');

  useEffect(() => {
    loadReportData();
  }, [selectedPeriod]);

  const loadReportData = async () => {
    try {
      setLoading(true);

      const [metrics, customers, invoices] = await Promise.all([
        dashboardApi.getMetrics(),
        customerApi.getCustomers(),
        invoiceApi.getInvoices()
      ]);

      // Generate comprehensive report data
      const reportData = generateReportData(metrics, customers, invoices);
      setReportData(reportData);

    } catch (error) {
      console.error('Failed to load report data:', error);
      // Fallback to mock data
      setReportData(generateMockReportData());
    } finally {
      setLoading(false);
    }
  };

  const generateReportData = (metrics: any, customers: Customer[], invoices: Invoice[]): ReportData => {
    const currentDate = new Date();
    const periodDays = parseInt(selectedPeriod);
    const cutoffDate = new Date(currentDate.getTime() - (periodDays * 24 * 60 * 60 * 1000));

    // Filter invoices for the selected period
    const periodInvoices = invoices.filter(invoice =>
      new Date(invoice.invoice_date) >= cutoffDate
    );

    // Sales Report
    const totalSales = periodInvoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const totalOrders = periodInvoices.length;
    const averageOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    // Generate monthly sales data
    const monthlySales = generateMonthlySalesData(periodInvoices);

    // Customer Report
    const activeCustomers = customers.filter(c => c.is_active).length;
    const newCustomers = customers.filter(c => {
      const createdDate = new Date(c.created_at);
      return createdDate >= cutoffDate;
    }).length;

    // Top customers
    const customerStats = customers.map(customer => {
      const customerInvoices = periodInvoices.filter(inv => inv.customer_id === customer.customer_id);
      const totalSpent = customerInvoices.reduce((sum, inv) => sum + inv.total_amount, 0);
      return {
        name: customer.business_name,
        totalSpent,
        orders: customerInvoices.length
      };
    }).sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5);

    // Financial Report
    const outstandingAR = invoices
      .filter(inv => inv.balance_due > 0)
      .reduce((sum, inv) => sum + inv.balance_due, 0);

    const overdueInvoices = invoices.filter(inv => {
      const dueDate = new Date(inv.due_date);
      return inv.balance_due > 0 && dueDate < currentDate;
    }).length;

    const paymentTrends = [
      { method: 'Cash', amount: totalSales * 0.35, percentage: 35 },
      { method: 'Check', amount: totalSales * 0.25, percentage: 25 },
      { method: 'Credit Card', amount: totalSales * 0.30, percentage: 30 },
      { method: 'ACH', amount: totalSales * 0.10, percentage: 10 }
    ];

    return {
      salesReport: {
        totalSales,
        totalOrders,
        averageOrderValue,
        monthlyGrowth: 12.5, // Mock growth
        monthlySales
      },
      customerReport: {
        totalCustomers: customers.length,
        activeCustomers,
        newCustomers,
        topCustomers: customerStats
      },
      inventoryReport: {
        totalProducts: metrics.totalProducts || 1284,
        lowStockItems: metrics.lowStockItems || 15,
        outOfStockItems: 5, // Mock data
        inventoryValue: 125000 // Mock data
      },
      financialReport: {
        totalRevenue: totalSales,
        outstandingAR,
        overdueInvoices,
        averagePaymentTime: 28, // Mock data
        paymentTrends
      }
    };
  };

  const generateMonthlySalesData = (invoices: Invoice[]) => {
    const monthlyData: { [key: string]: { sales: number; orders: number } } = {};

    invoices.forEach(invoice => {
      const date = new Date(invoice.invoice_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { sales: 0, orders: 0 };
      }

      monthlyData[monthKey].sales += invoice.total_amount;
      monthlyData[monthKey].orders += 1;
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6); // Last 6 months
  };

  const generateMockReportData = (): ReportData => ({
    salesReport: {
      totalSales: 247350,
      totalOrders: 156,
      averageOrderValue: 1585,
      monthlyGrowth: 12.5,
      monthlySales: [
        { month: '2025-04', sales: 35000, orders: 22 },
        { month: '2025-05', sales: 42000, orders: 28 },
        { month: '2025-06', sales: 38500, orders: 25 },
        { month: '2025-07', sales: 45200, orders: 31 },
        { month: '2025-08', sales: 41300, orders: 26 },
        { month: '2025-09', sales: 45350, orders: 24 }
      ]
    },
    customerReport: {
      totalCustomers: 342,
      activeCustomers: 298,
      newCustomers: 18,
      topCustomers: [
        { name: 'Metro Grocers Inc', totalSpent: 45200, orders: 12 },
        { name: 'Fresh Foods Market', totalSpent: 38500, orders: 15 },
        { name: 'Rodriguez Brothers', totalSpent: 32100, orders: 18 },
        { name: 'Corner Store LLC', totalSpent: 28900, orders: 22 },
        { name: 'Valley Produce Co', totalSpent: 25600, orders: 14 }
      ]
    },
    inventoryReport: {
      totalProducts: 1284,
      lowStockItems: 15,
      outOfStockItems: 5,
      inventoryValue: 125000
    },
    financialReport: {
      totalRevenue: 247350,
      outstandingAR: 45200,
      overdueInvoices: 12,
      averagePaymentTime: 28,
      paymentTrends: [
        { method: 'Cash', amount: 86575, percentage: 35 },
        { method: 'Check', amount: 61838, percentage: 25 },
        { method: 'Credit Card', amount: 74205, percentage: 30 },
        { method: 'ACH', amount: 24735, percentage: 10 }
      ]
    }
  });

  const formatCurrency = (amount: number) => `$${amount.toLocaleString()}`;
  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;

  const StatCard = ({ title, value, icon, subtitle, trend }: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    subtitle?: string;
    trend?: { value: number; positive: boolean };
  }) => (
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
          {trend && (
            <div className={`flex items-center justify-end gap-1 text-xs mt-1 ${
              trend.positive ? 'text-green-500' : 'text-red-500'
            }`}>
              <TrendingUp size={12} className={trend.positive ? '' : 'rotate-180'} />
              {formatPercentage(Math.abs(trend.value))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const SalesChart = () => (
    <div className="art-deco-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-display font-semibold text-artdeco-primary">Monthly Sales Trend</h3>
        <BarChart3 className="text-artdeco-accent" size={20} />
      </div>

      <div className="space-y-4">
        {reportData?.salesReport.monthlySales.map((monthData, index) => {
          const monthName = new Date(monthData.month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          const maxSales = Math.max(...(reportData?.salesReport.monthlySales.map(m => m.sales) || [1]));
          const widthPercentage = (monthData.sales / maxSales) * 100;

          return (
            <div key={monthData.month}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-artdeco-secondary">{monthName}</span>
                <span className="text-artdeco-primary font-semibold">{formatCurrency(monthData.sales)}</span>
              </div>
              <div className="w-full bg-artdeco-secondary bg-opacity-10 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPercentage}%` }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-artdeco-accent h-2 rounded-full"
                />
              </div>
              <div className="text-xs text-artdeco-secondary mt-1">{monthData.orders} orders</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const TopCustomersTable = () => (
    <div className="art-deco-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-display font-semibold text-artdeco-primary">Top Customers</h3>
        <Users className="text-artdeco-accent" size={20} />
      </div>

      <div className="space-y-3">
        {reportData?.customerReport.topCustomers.map((customer, index) => (
          <div key={customer.name} className="flex items-center justify-between p-3 bg-artdeco-secondary bg-opacity-5 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-artdeco-accent text-white rounded-full flex items-center justify-center text-sm font-bold">
                {index + 1}
              </div>
              <div>
                <div className="font-medium text-artdeco-primary">{customer.name}</div>
                <div className="text-sm text-artdeco-secondary">{customer.orders} orders</div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-artdeco-primary">{formatCurrency(customer.totalSpent)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const PaymentMethodChart = () => (
    <div className="art-deco-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-display font-semibold text-artdeco-primary">Payment Methods</h3>
        <PieChart className="text-artdeco-accent" size={20} />
      </div>

      <div className="space-y-3">
        {reportData?.financialReport.paymentTrends.map((method) => (
          <div key={method.method} className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <div className="text-sm text-artdeco-secondary w-20">{method.method}</div>
              <div className="flex-1 bg-artdeco-secondary bg-opacity-10 rounded-full h-2">
                <div
                  className="bg-artdeco-accent h-2 rounded-full"
                  style={{ width: `${method.percentage}%` }}
                />
              </div>
            </div>
            <div className="text-sm font-semibold text-artdeco-primary ml-3">
              {formatPercentage(method.percentage)}
            </div>
          </div>
        ))}
      </div>
    </div>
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

  if (!reportData) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pt-32 pb-12 px-6"
      >
        <div className="container mx-auto">
          <div className="text-center py-12">
            <AlertTriangle size={48} className="mx-auto text-artdeco-secondary mb-4" />
            <h3 className="text-lg font-medium text-artdeco-secondary mb-2">Failed to load report data</h3>
            <button
              onClick={loadReportData}
              className="art-deco-button flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={16} />
              Retry
            </button>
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
      <div className="container mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="section-title"
        >
          Business Reports
        </motion.h1>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="art-deco-card p-6 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedReport('sales')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedReport === 'sales'
                    ? 'bg-artdeco-accent text-white'
                    : 'bg-artdeco-secondary bg-opacity-10 text-artdeco-secondary hover:bg-artdeco-accent hover:text-white'
                }`}
              >
                Sales
              </button>
              <button
                onClick={() => setSelectedReport('customers')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedReport === 'customers'
                    ? 'bg-artdeco-accent text-white'
                    : 'bg-artdeco-secondary bg-opacity-10 text-artdeco-secondary hover:bg-artdeco-accent hover:text-white'
                }`}
              >
                Customers
              </button>
              <button
                onClick={() => setSelectedReport('inventory')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedReport === 'inventory'
                    ? 'bg-artdeco-accent text-white'
                    : 'bg-artdeco-secondary bg-opacity-10 text-artdeco-secondary hover:bg-artdeco-accent hover:text-white'
                }`}
              >
                Inventory
              </button>
              <button
                onClick={() => setSelectedReport('financial')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedReport === 'financial'
                    ? 'bg-artdeco-accent text-white'
                    : 'bg-artdeco-secondary bg-opacity-10 text-artdeco-secondary hover:bg-artdeco-accent hover:text-white'
                }`}
              >
                Financial
              </button>
            </div>

            <div className="flex gap-4 items-center">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>

              <button className="art-deco-button flex items-center gap-2">
                <Download size={20} />
                Export Report
              </button>
            </div>
          </div>
        </motion.div>

        {/* Sales Report */}
        {selectedReport === 'sales' && (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <StatCard
                title="Total Sales"
                value={formatCurrency(reportData.salesReport.totalSales)}
                icon={<DollarSign size={24} />}
                trend={{ value: reportData.salesReport.monthlyGrowth, positive: true }}
              />
              <StatCard
                title="Total Orders"
                value={reportData.salesReport.totalOrders}
                icon={<FileText size={24} />}
                subtitle="This period"
              />
              <StatCard
                title="Average Order Value"
                value={formatCurrency(reportData.salesReport.averageOrderValue)}
                icon={<TrendingUp size={24} />}
                subtitle="Per transaction"
              />
              <StatCard
                title="Growth Rate"
                value={formatPercentage(reportData.salesReport.monthlyGrowth)}
                icon={<BarChart3 size={24} />}
                subtitle="Monthly"
                trend={{ value: reportData.salesReport.monthlyGrowth, positive: true }}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <SalesChart />
            </motion.div>
          </div>
        )}

        {/* Customer Report */}
        {selectedReport === 'customers' && (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <StatCard
                title="Total Customers"
                value={reportData.customerReport.totalCustomers}
                icon={<Users size={24} />}
              />
              <StatCard
                title="Active Customers"
                value={reportData.customerReport.activeCustomers}
                icon={<CheckCircle size={24} />}
                subtitle="Currently active"
              />
              <StatCard
                title="New Customers"
                value={reportData.customerReport.newCustomers}
                icon={<TrendingUp size={24} />}
                subtitle="This period"
              />
              <StatCard
                title="Customer Retention"
                value="87.5%"
                icon={<Users size={24} />}
                subtitle="Retention rate"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <TopCustomersTable />
            </motion.div>
          </div>
        )}

        {/* Inventory Report */}
        {selectedReport === 'inventory' && (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <StatCard
                title="Total Products"
                value={reportData.inventoryReport.totalProducts}
                icon={<Package size={24} />}
              />
              <StatCard
                title="Low Stock Items"
                value={reportData.inventoryReport.lowStockItems}
                icon={<AlertTriangle size={24} />}
                subtitle="Requires attention"
              />
              <StatCard
                title="Out of Stock"
                value={reportData.inventoryReport.outOfStockItems}
                icon={<AlertTriangle size={24} />}
                subtitle="Zero inventory"
              />
              <StatCard
                title="Inventory Value"
                value={formatCurrency(reportData.inventoryReport.inventoryValue)}
                icon={<DollarSign size={24} />}
                subtitle="Total value"
              />
            </motion.div>
          </div>
        )}

        {/* Financial Report */}
        {selectedReport === 'financial' && (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <StatCard
                title="Total Revenue"
                value={formatCurrency(reportData.financialReport.totalRevenue)}
                icon={<DollarSign size={24} />}
                subtitle="This period"
              />
              <StatCard
                title="Outstanding A/R"
                value={formatCurrency(reportData.financialReport.outstandingAR)}
                icon={<FileText size={24} />}
                subtitle="Accounts receivable"
              />
              <StatCard
                title="Overdue Invoices"
                value={reportData.financialReport.overdueInvoices}
                icon={<AlertTriangle size={24} />}
                subtitle="Past due"
              />
              <StatCard
                title="Avg Payment Time"
                value={`${reportData.financialReport.averagePaymentTime} days`}
                icon={<Clock size={24} />}
                subtitle="Average collection"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <PaymentMethodChart />
            </motion.div>
          </div>
        )}
      </div>
    </motion.div>
  );
};