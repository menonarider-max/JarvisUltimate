import { useState } from 'react';
import { Navigation } from './components/layout/Navigation';
import { Dashboard } from './components/pages/Dashboard';
import { Customers } from './components/pages/Customers';
import { Products } from './components/pages/Products';
import { Invoices } from './components/pages/Invoices';
import { Payments } from './components/pages/Payments';
import { Expenses } from './components/pages/Expenses';
import { Reports } from './components/pages/Reports';
import { CreateInvoice } from './components/pages/CreateInvoice';
import { CreateExpense } from './components/pages/CreateExpense';
import { CreateCustomer } from './components/pages/CreateCustomer';
import { CreateProduct } from './components/pages/CreateProduct';
import { CreatePayment } from './components/pages/CreatePayment';
import { CustomerProfile } from './components/pages/CustomerProfile';
import { ProductDetail } from './components/pages/ProductDetail';
import { motion, AnimatePresence } from 'framer-motion';


function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedProductSku, setSelectedProductSku] = useState<string | null>(null);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onNavigate={setActiveTab} />;
      case 'customers':
        return <Customers onNavigate={(page) => {
          console.log('Customers directory navigation request:', page);
          if (page.startsWith('customer-profile/')) {
            const customerIdString = page.split('/')[1];
            if (customerIdString && customerIdString !== 'undefined') {
              setSelectedCustomerId(customerIdString);
              setActiveTab('customer-profile');
            } else {
              setActiveTab('customers');
            }
          } else if (page.startsWith('edit-customer/')) {
            const customerIdString = page.split('/')[1];
            if (customerIdString && customerIdString !== 'undefined') {
              setSelectedCustomerId(customerIdString);
              setActiveTab('edit-customer');
            } else {
              setActiveTab('customers');
            }
          } else if (page.includes('customer_id=')) {
            // Handle query parameters like create-invoice?customer_id=123
            const urlParams = new URLSearchParams(page.split('?')[1] || '');
            const customerIdFromUrl = urlParams.get('customer_id');
            if (customerIdFromUrl) {
              setSelectedCustomerId(customerIdFromUrl);
            }
            // Navigate to the requested page (without query parameters for tab switching)
            const tabName = page.split('?')[0];
            setActiveTab(tabName);
          } else {
            setSelectedCustomerId(null);
            setActiveTab(page);
          }
        }} />;
      case 'products':
        return <Products onNavigate={(page) => {
          console.log('Products navigation request:', page);
          if (page.startsWith('product-detail/')) {
            const productSku = page.split('/')[1];
            if (productSku && productSku !== 'undefined') {
              setSelectedProductSku(productSku);
              setActiveTab('product-detail');
            } else {
              setActiveTab('products');
            }
          } else {
            setSelectedProductSku(null);
            setActiveTab(page);
          }
        }} />;
      case 'invoices':
        return <Invoices onNavigate={setActiveTab} />;
      case 'payments':
        return <Payments onNavigate={setActiveTab} />;
      case 'expenses':
        return <Expenses onNavigate={setActiveTab} />;
      case 'reports':
        return <Reports />;
      case 'create-invoice':
        return <CreateInvoice onBack={() => setActiveTab('invoices')} selectedCustomerId={selectedCustomerId || undefined} />;
      case 'create-expense':
        return <CreateExpense onBack={() => setActiveTab('expenses')} />;
      case 'create-customer':
        return <CreateCustomer onBack={() => setActiveTab('customers')} />;
      case 'create-product':
        return <CreateProduct onBack={() => setActiveTab('products')} />;
      case 'create-payment':
        return <CreatePayment onBack={() => setActiveTab('payments')} selectedCustomerId={selectedCustomerId || undefined} />;
      case 'customer-profile':
        console.log('Rendering customer profile with ID:', selectedCustomerId);
        return selectedCustomerId ? (
          <CustomerProfile
            customerId={selectedCustomerId}
            onBack={() => setActiveTab('customers')}
            onEdit={(customerId) => {
              setSelectedCustomerId(customerId);
              setActiveTab('edit-customer');
            }}
            onNavigate={(page) => {
              console.log('CustomerProfile navigation request:', page);
              if (page.includes('customer_id=')) {
                // Extract customer_id from the URL parameters and set it
                const urlParams = new URLSearchParams(page.split('?')[1] || '');
                const customerIdFromUrl = urlParams.get('customer_id');
                if (customerIdFromUrl) {
                  setSelectedCustomerId(customerIdFromUrl);
                }
              }
              // Navigate to the requested page (without query parameters for tab switching)
              const tabName = page.split('?')[0];
              setActiveTab(tabName);
            }}
          />
        ) : (
          <Dashboard onNavigate={setActiveTab} />
        );
      case 'edit-customer':
        return selectedCustomerId ? (
          <CreateCustomer
            editCustomerId={selectedCustomerId}
            onBack={() => setActiveTab('customer-profile')}
          />
        ) : (
          <Dashboard onNavigate={setActiveTab} />
        );
      case 'product-detail':
        return selectedProductSku ? (
          <ProductDetail
            productSku={selectedProductSku}
            onBack={() => setActiveTab('products')}
          />
        ) : (
          <Dashboard onNavigate={setActiveTab} />
        );
      default:
        return <Dashboard onNavigate={setActiveTab} />;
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