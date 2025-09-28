import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Calendar, DollarSign, FileText, Repeat } from 'lucide-react';

interface CreateExpenseProps {
  onBack: () => void;
}

export const CreateExpense: React.FC<CreateExpenseProps> = ({ onBack }) => {
  const [expenseData, setExpenseData] = useState({
    vendor_name: '',
    category: '',
    amount: '',
    description: '',
    due_date: new Date().toISOString().split('T')[0],
    invoice_number: '',
    payment_method: '',
    notes: '',
    is_recurring: false,
    recurrence_period: 'monthly'
  });

  const [loading, setLoading] = useState(false);

  const categories = [
    'Utilities',
    'Rent',
    'Inventory',
    'Insurance',
    'Transportation',
    'Technology',
    'Marketing',
    'Professional Services',
    'Maintenance',
    'Office Supplies',
    'Other'
  ];

  const paymentMethods = [
    { value: 'square', label: 'Square (Card)' },
    { value: 'ach', label: 'ACH Transfer' },
    { value: 'check', label: 'Check' },
    { value: 'wire', label: 'Wire Transfer' }
  ];

  const recurrenceOptions = [
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' }
  ];

  const handleSave = async () => {
    setLoading(true);
    try {
      const { expenseApi } = await import('../../services/api');

      const expenseCreateData = {
        vendor_name: expenseData.vendor_name,
        amount: parseFloat(expenseData.amount) || 0,
        category: expenseData.category,
        description: expenseData.description,
        due_date: expenseData.due_date,
        notes: expenseData.notes || undefined
      };

      const result = await expenseApi.createExpense(expenseCreateData);

      if (result) {
        console.log('Expense created successfully:', result);
        onBack(); // Navigate back after successful save
      } else {
        console.error('Failed to create expense');
      }
    } catch (error) {
      console.error('Error creating expense:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setExpenseData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const isFormValid = expenseData.vendor_name && expenseData.category &&
                     expenseData.amount && expenseData.description && expenseData.due_date;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto max-w-3xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="text-artdeco-accent hover:text-artdeco-primary transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="section-title">Add New Expense</h1>
          </div>

          <button
            onClick={handleSave}
            disabled={loading || !isFormValid}
            className="art-deco-button flex items-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Saving...' : 'Save Expense'}
          </button>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <FileText size={20} />
              Basic Information
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Vendor Name *
                </label>
                <input
                  type="text"
                  value={expenseData.vendor_name}
                  onChange={(e) => handleInputChange('vendor_name', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Enter vendor name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Category *
                </label>
                <select
                  value={expenseData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Amount *
                </label>
                <div className="relative">
                  <DollarSign size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={expenseData.amount}
                    onChange={(e) => handleInputChange('amount', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Due Date *
                </label>
                <div className="relative">
                  <Calendar size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="date"
                    value={expenseData.due_date}
                    onChange={(e) => handleInputChange('due_date', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Invoice Number
                </label>
                <input
                  type="text"
                  value={expenseData.invoice_number}
                  onChange={(e) => handleInputChange('invoice_number', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Optional invoice number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Preferred Payment Method
                </label>
                <select
                  value={expenseData.payment_method}
                  onChange={(e) => handleInputChange('payment_method', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value="">Select method</option>
                  {paymentMethods.map(method => (
                    <option key={method.value} value={method.value}>{method.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                Description *
              </label>
              <textarea
                rows={3}
                value={expenseData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                placeholder="Brief description of the expense"
              />
            </div>
          </div>

          {/* Recurring Expense Options */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Repeat size={20} />
              Recurring Options
            </h2>

            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={expenseData.is_recurring}
                  onChange={(e) => handleInputChange('is_recurring', e.target.checked)}
                  className="rounded border-artdeco-accent text-artdeco-accent focus:ring-artdeco-accent"
                />
                <span className="text-sm text-artdeco-secondary">This is a recurring expense</span>
              </label>

              {expenseData.is_recurring && (
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    Recurrence Period
                  </label>
                  <select
                    value={expenseData.recurrence_period}
                    onChange={(e) => handleInputChange('recurrence_period', e.target.value)}
                    className="w-full max-w-xs border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  >
                    {recurrenceOptions.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4">
              Additional Notes
            </h2>

            <textarea
              rows={4}
              value={expenseData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
              placeholder="Additional notes or comments about this expense"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-end">
            <button
              onClick={onBack}
              className="art-deco-button-secondary px-8"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading || !isFormValid}
              className="art-deco-button px-8 flex items-center gap-2"
            >
              <Save size={20} />
              {loading ? 'Saving...' : 'Save Expense'}
            </button>
          </div>

          {!isFormValid && (
            <div className="text-center text-sm text-red-500">
              Please fill in all required fields (*)
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};