import { useState } from 'react';
import { Navigation } from './components/layout/Navigation';
import { Dashboard } from './components/pages/Dashboard';
import { Customers } from './components/pages/Customers';
import { Products } from './components/pages/Products';
import { motion, AnimatePresence } from 'framer-motion';

// Placeholder components for other pages
const PlaceholderPage = ({ title, icon }: { title: string; icon: string }) => (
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
        {title}
      </motion.h1>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="art-deco-card p-12 text-center"
      >
        <div className="text-6xl mb-4">{icon}</div>
        <h2 className="text-2xl font-display font-semibold text-artdeco-secondary mb-4">
          {title} System
        </h2>
        <p className="text-artdeco-secondary opacity-70 text-lg">
          Professional {title.toLowerCase()} management tools coming soon.
        </p>
      </motion.div>
    </div>
  </motion.div>
);

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'customers':
        return <Customers />;
      case 'products':
        return <Products />;
      case 'invoices':
        return <PlaceholderPage title="Invoice Management" icon="📄" />;
      case 'payments':
        return <PlaceholderPage title="Payment Processing" icon="💳" />;
      case 'reports':
        return <PlaceholderPage title="Business Reports" icon="📊" />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen">
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;