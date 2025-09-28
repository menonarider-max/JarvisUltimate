import { motion } from 'framer-motion';
import { Package } from 'lucide-react';

export const Products: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="section-title"
        >
          Product & Inventory Management
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="art-deco-card p-12 text-center"
        >
          <Package className="mx-auto mb-4 text-6xl text-artdeco-primary" />
          <h2 className="text-2xl font-display font-semibold text-artdeco-secondary mb-4">
            Inventory Management System
          </h2>
          <p className="text-artdeco-secondary opacity-70 text-lg">
            Comprehensive product catalog and inventory tracking system coming soon.
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
};