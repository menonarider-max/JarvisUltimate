import { motion } from 'framer-motion';
import { Button } from '../ui/Button';

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'customers', label: 'Customers' },
  { id: 'products', label: 'Inventory' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'payments', label: 'Payments' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'reports', label: 'Reports' },
];

const createPages = [
  { id: 'create-invoice', label: 'Create Invoice' },
  { id: 'create-customer', label: 'Add Customer' },
  { id: 'create-expense', label: 'Add Expense' },
  { id: 'create-payment', label: 'Record Payment' },
];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
}) => {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 bg-art-deco-gradient border-b-4 border-artdeco-primary shadow-xl"
    >
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-4"
          >
            <div className="text-3xl font-display font-bold bg-gold-gradient bg-clip-text text-transparent">
              MORALES PRODUCE CO
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <div className="flex items-center space-x-2">
            {tabs.map((tab, index) => (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Button
                  variant="primary"
                  size="sm"
                  isActive={activeTab === tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className="nav-button"
                >
                  {tab.label}
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.nav>
  );
};