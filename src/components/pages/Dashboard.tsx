import { motion } from 'framer-motion';
import { MetricCard } from '../ui/MetricCard';
import { Users, Package, FileText, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';

export const Dashboard: React.FC = () => {
  // Mock data - will be replaced with API calls
  const metrics = [
    {
      title: 'Active Customers',
      value: 47,
      icon: <Users />,
      trend: { value: 12, isPositive: true }
    },
    {
      title: 'Products in Stock',
      value: 156,
      icon: <Package />,
      trend: { value: 3, isPositive: false }
    },
    {
      title: 'Pending Invoices',
      value: 8,
      icon: <FileText />,
      trend: { value: 25, isPositive: false }
    },
    {
      title: 'Monthly Revenue',
      value: '$45,230',
      icon: <DollarSign />,
      trend: { value: 18, isPositive: true }
    },
    {
      title: 'Inventory Value',
      value: '$128,450',
      icon: <TrendingUp />,
      trend: { value: 8, isPositive: true }
    },
    {
      title: 'Low Stock Items',
      value: 3,
      icon: <AlertTriangle />,
      trend: { value: 2, isPositive: false }
    },
  ];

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
          {metrics.map((metric, index) => (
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
          ))}
        </div>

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
              <button className="art-deco-button text-sm py-3 px-4">
                New Invoice
              </button>
              <button className="art-deco-button text-sm py-3 px-4">
                Add Customer
              </button>
              <button className="art-deco-button text-sm py-3 px-4">
                Stock Update
              </button>
              <button className="art-deco-button text-sm py-3 px-4">
                View Reports
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};