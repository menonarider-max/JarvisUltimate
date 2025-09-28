import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { MetricCard } from '../ui/MetricCard';
import { Users, Package, FileText, DollarSign, TrendingUp, AlertTriangle, Calendar, BarChart3 } from 'lucide-react';
import { dashboardApi, DashboardMetrics } from '../../services/api';

interface DashboardProps {
  onNavigate?: (page: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [profitabilityPeriod, setProfitabilityPeriod] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [profitabilityData, setProfitabilityData] = useState({
    revenue: 0,
    expenses: 0,
    profit: 0,
    margin: 0
  });

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await dashboardApi.getMetrics();
        setMetrics(data);

        // Fetch profitability data based on selected period
        await fetchProfitabilityData(profitabilityPeriod);
      } catch (error) {
        console.error('Failed to fetch metrics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchProfitabilityData(profitabilityPeriod);
    }
  }, [profitabilityPeriod]);

  const fetchProfitabilityData = async (period: 'week' | 'month' | 'quarter' | 'year') => {
    try {
      // Calculate date range based on period
      const now = new Date();
      let startDate = new Date();

      switch (period) {
        case 'week':
          startDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(now.getMonth() - 1);
          break;
        case 'quarter':
          startDate.setMonth(now.getMonth() - 3);
          break;
        case 'year':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      // Mock calculation with realistic data based on existing metrics
      const revenue = metrics ? metrics.totalRevenue * (period === 'year' ? 1 : period === 'quarter' ? 0.25 : period === 'month' ? 0.083 : 0.019) : 45000;
      const expenses = revenue * 0.65; // 65% expense ratio typical for produce business
      const profit = revenue - expenses;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

      setProfitabilityData({
        revenue: Math.round(revenue),
        expenses: Math.round(expenses),
        profit: Math.round(profit),
        margin: parseFloat(margin.toFixed(1))
      });
    } catch (error) {
      console.error('Failed to fetch profitability data:', error);
    }
  };

  const getMetricCards = () => {
    if (!metrics) return [];

    return [
      {
        title: 'Total Revenue',
        value: `$${metrics.totalRevenue.toLocaleString()}`,
        icon: <DollarSign />,
        trend: { value: metrics.monthlyGrowth, isPositive: metrics.monthlyGrowth > 0 }
      },
      {
        title: 'Products in Stock',
        value: metrics.totalProducts,
        icon: <Package />,
        trend: { value: 3, isPositive: false }
      },
      {
        title: 'Active Customers',
        value: metrics.totalCustomers,
        icon: <Users />,
        trend: { value: 12, isPositive: true }
      },
      {
        title: 'Pending Orders',
        value: metrics.pendingOrders,
        icon: <FileText />,
        trend: { value: 25, isPositive: false }
      },
      {
        title: 'Monthly Growth',
        value: `${metrics.monthlyGrowth}%`,
        icon: <TrendingUp />,
        trend: { value: metrics.monthlyGrowth, isPositive: metrics.monthlyGrowth > 0 }
      },
      {
        title: 'Low Stock Items',
        value: metrics.lowStockItems,
        icon: <AlertTriangle />,
        trend: { value: 2, isPositive: false }
      },
    ];
  };

  const metricCards = getMetricCards();

  const recentActivities = [
    { id: 1, type: 'invoice', customer: 'Fresh Market LLC', amount: '$2,430', time: '2 hours ago' },
    { id: 2, type: 'payment', customer: 'Garden Bistro', amount: '$1,890', time: '4 hours ago' },
    { id: 3, type: 'order', customer: 'Metro Grocery', amount: '$5,670', time: '6 hours ago' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto">
        {/* Page Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="section-title"
        >
          Business Dashboard
        </motion.h1>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {loading ? (
            // Loading skeleton
            Array.from({ length: 6 }).map((_, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="art-deco-card p-6 animate-pulse"
              >
                <div className="h-4 bg-gold-500 bg-opacity-20 rounded mb-2"></div>
                <div className="h-8 bg-gold-500 bg-opacity-20 rounded mb-2"></div>
                <div className="h-3 bg-gold-500 bg-opacity-20 rounded w-1/2"></div>
              </motion.div>
            ))
          ) : (
            metricCards.map((metric, index) => (
              <motion.div
                key={metric.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <MetricCard
                  title={metric.title}
                  value={metric.value}
                  icon={metric.icon}
                  trend={metric.trend}
                />
              </motion.div>
            ))
          )}
        </div>

        {/* Profitability Dashboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="art-deco-card p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-display font-semibold text-artdeco-primary flex items-center gap-2">
              <BarChart3 className="w-6 h-6" />
              Profitability Analysis
            </h2>
            <div className="flex items-center gap-2">
              {(['week', 'month', 'quarter', 'year'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setProfitabilityPeriod(period)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    profitabilityPeriod === period
                      ? 'bg-artdeco-primary text-artdeco-dark'
                      : 'text-artdeco-secondary hover:bg-gold-500 hover:bg-opacity-20'
                  }`}
                >
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-gradient-to-br from-green-500 to-green-600 bg-opacity-20 rounded-lg border border-green-500 border-opacity-30">
              <div className="text-sm text-artdeco-secondary opacity-80 mb-1">Revenue</div>
              <div className="text-2xl font-bold text-green-400">
                ${profitabilityData.revenue.toLocaleString()}
              </div>
            </div>

            <div className="text-center p-4 bg-gradient-to-br from-red-500 to-red-600 bg-opacity-20 rounded-lg border border-red-500 border-opacity-30">
              <div className="text-sm text-artdeco-secondary opacity-80 mb-1">Expenses</div>
              <div className="text-2xl font-bold text-red-400">
                ${profitabilityData.expenses.toLocaleString()}
              </div>
            </div>

            <div className="text-center p-4 bg-gradient-to-br from-blue-500 to-blue-600 bg-opacity-20 rounded-lg border border-blue-500 border-opacity-30">
              <div className="text-sm text-artdeco-secondary opacity-80 mb-1">Net Profit</div>
              <div className={`text-2xl font-bold ${profitabilityData.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${profitabilityData.profit.toLocaleString()}
              </div>
            </div>

            <div className="text-center p-4 bg-gradient-to-br from-gold-500 to-gold-600 bg-opacity-20 rounded-lg border border-gold-500 border-opacity-30">
              <div className="text-sm text-artdeco-secondary opacity-80 mb-1">Profit Margin</div>
              <div className={`text-2xl font-bold ${profitabilityData.margin >= 0 ? 'text-gold-400' : 'text-red-400'}`}>
                {profitabilityData.margin.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center text-sm text-artdeco-secondary opacity-70">
            <Calendar className="w-4 h-4 mr-2" />
            Showing {profitabilityPeriod}ly performance data
          </div>
        </motion.div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="art-deco-card p-6"
          >
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
              Recent Activity
            </h2>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between border-b border-gold-500 border-opacity-20 pb-3">
                  <div>
                    <div className="font-medium text-artdeco-secondary">{activity.customer}</div>
                    <div className="text-sm text-artdeco-secondary opacity-70">{activity.time}</div>
                  </div>
                  <div className="text-artdeco-primary font-semibold">
                    {activity.amount}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="art-deco-card p-6"
          >
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => onNavigate?.('create-invoice')}
                className="art-deco-button text-sm py-3 px-4"
              >
                New Invoice
              </button>
              <button
                onClick={() => onNavigate?.('create-customer')}
                className="art-deco-button text-sm py-3 px-4"
              >
                Add Customer
              </button>
              <button
                onClick={() => onNavigate?.('products')}
                className="art-deco-button text-sm py-3 px-4"
              >
                Stock Update
              </button>
              <button
                onClick={() => onNavigate?.('reports')}
                className="art-deco-button text-sm py-3 px-4"
              >
                View Reports
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};