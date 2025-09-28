import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, User, Building, Phone, Mail, MapPin, CreditCard, Truck, FileText } from 'lucide-react';
import { NotificationContainer, useNotifications } from '../ui/Notification';

interface CreateCustomerProps {
  onBack: () => void;
  editCustomerId?: string;
}

export const CreateCustomer: React.FC<CreateCustomerProps> = ({ onBack, editCustomerId }) => {
  const [customerData, setCustomerData] = useState({
    customer_code: '',
    business_name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    credit_limit: '',
    payment_terms: 30,
    requires_delivery: false,
    preferred_delivery_time: '',
    notes: ''
  });

  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(false);
  const { notifications, addNotification, removeNotification } = useNotifications();
  const isEditMode = !!editCustomerId;

  // Load existing customer data when in edit mode
  useEffect(() => {
    if (editCustomerId && !initialLoad) {
      const loadCustomerData = async () => {
        try {
          const { customerApi } = await import('../../services/api');
          const customers = await customerApi.getCustomers();
          const customer = customers.find(c => c.customer_id.toString() === editCustomerId.toString());

          if (customer) {
            setCustomerData({
              customer_code: customer.customer_code || '',
              business_name: customer.business_name || '',
              contact_person: customer.contact_person || '',
              phone: customer.phone || '',
              email: customer.email || '',
              address: customer.address || '',
              city: customer.city || '',
              state: customer.state || '',
              zip_code: customer.zip_code || '',
              credit_limit: customer.credit_limit?.toString() || '',
              payment_terms: customer.payment_terms || 30,
              requires_delivery: customer.requires_delivery || false,
              preferred_delivery_time: customer.preferred_delivery_time || '',
              notes: customer.notes || ''
            });
            setInitialLoad(true);
          }
        } catch (error) {
          console.error('Error loading customer data:', error);
          addNotification({
            type: 'error',
            title: 'Load Failed',
            message: 'Unable to load customer data. Please try again.'
          });
        }
      };

      loadCustomerData();
    }
  }, [editCustomerId, initialLoad, addNotification]);

  // Auto-generate customer code based on business name (only for new customers)
  useEffect(() => {
    if (customerData.business_name && !isEditMode) {
      const generateCustomerCode = () => {
        // Take first 2-3 letters of each word, max 6 chars
        const words = customerData.business_name.split(' ').filter(word => word.length > 0);
        let code = '';

        for (let i = 0; i < words.length && code.length < 6; i++) {
          const word = words[i].replace(/[^A-Za-z]/g, '');
          if (word.length > 0) {
            code += word.substring(0, i === 0 ? 3 : 2).toUpperCase();
          }
        }

        // Add timestamp and random numbers to ensure uniqueness
        const timestamp = Date.now().toString().slice(-4);
        const randomNum = Math.floor(Math.random() * 99) + 1;
        return `${code}${timestamp}${randomNum.toString().padStart(2, '0')}`.substring(0, 15);
      };

      setCustomerData(prev => ({
        ...prev,
        customer_code: generateCustomerCode()
      }));
    }
  }, [customerData.business_name, isEditMode]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { customerApi } = await import('../../services/api');

      // Prepare customer data with proper types
      const customerPayload = {
        customer_code: customerData.customer_code,
        business_name: customerData.business_name,
        contact_person: customerData.contact_person || undefined,
        phone: customerData.phone || undefined,
        email: customerData.email || undefined,
        address: customerData.address || undefined,
        city: customerData.city || undefined,
        state: customerData.state || undefined,
        zip_code: customerData.zip_code || undefined,
        credit_limit: customerData.credit_limit ? parseFloat(customerData.credit_limit) : 0,
        payment_terms: customerData.payment_terms,
        requires_delivery: customerData.requires_delivery,
        preferred_delivery_time: customerData.preferred_delivery_time || undefined,
        notes: customerData.notes || undefined,
      };

      let result;
      if (isEditMode && editCustomerId) {
        // Update existing customer
        result = await customerApi.updateCustomer(editCustomerId, customerPayload);

        if (result) {
          console.log('Customer updated successfully:', result);
          addNotification({
            type: 'success',
            title: 'Customer Updated',
            message: `${result.business_name} has been successfully updated.`
          });
          // Delay navigation to show notification
          setTimeout(() => onBack(), 1000);
        } else {
          addNotification({
            type: 'error',
            title: 'Update Failed',
            message: 'Unable to update customer. Please check your information and try again.'
          });
        }
      } else {
        // Create new customer
        result = await customerApi.createCustomer(customerPayload);

        if (result) {
          console.log('Customer created successfully:', result);
          addNotification({
            type: 'success',
            title: 'Customer Created',
            message: `${result.business_name} has been successfully added to your customer list.`
          });
          // Delay navigation to show notification
          setTimeout(() => onBack(), 1000);
        } else {
          // If creation failed, try with a new customer code
          console.log('Customer creation failed, trying with new customer code...');
          const newCode = `${customerPayload.customer_code}-${Date.now().toString().slice(-3)}`;
          const retryPayload = { ...customerPayload, customer_code: newCode };

          const retryResult = await customerApi.createCustomer(retryPayload);
          if (retryResult) {
            addNotification({
              type: 'success',
              title: 'Customer Created',
              message: `${retryResult.business_name} has been successfully added with code ${newCode}.`
            });
            setTimeout(() => onBack(), 1000);
          } else {
            addNotification({
              type: 'error',
              title: 'Creation Failed',
              message: 'Unable to create customer. The customer code might already exist. Please try again.'
            });
          }
        }
      }
    } catch (error) {
      console.error(isEditMode ? 'Error updating customer:' : 'Error creating customer:', error);

      // Check if it's a duplicate customer code error
      const errorMessage = error instanceof Error ? error.message : String(error);
      let userMessage = 'An unexpected error occurred. Please try again.';

      if (errorMessage.includes('UNIQUE constraint') || errorMessage.includes('duplicate')) {
        userMessage = isEditMode
          ? 'This customer code already exists. Please try a different code.'
          : 'This customer code already exists. Please try again with a different business name.';
      } else if (errorMessage.includes('database is locked')) {
        userMessage = 'Database is temporarily busy. Please wait a moment and try again.';
      } else if (errorMessage.includes('Customer not found')) {
        userMessage = 'Customer not found. They may have been deleted by another user.';
      }

      addNotification({
        type: 'error',
        title: isEditMode ? 'Update Failed' : 'Creation Failed',
        message: userMessage
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean | number) => {
    setCustomerData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const isFormValid = customerData.business_name && customerData.customer_code;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="pt-32 pb-12 px-6"
    >
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="text-artdeco-accent hover:text-artdeco-primary transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="section-title">{isEditMode ? 'Edit Customer' : 'Add New Customer'}</h1>
          </div>

          <button
            onClick={handleSave}
            disabled={loading || !isFormValid}
            className="art-deco-button flex items-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Saving...' : (isEditMode ? 'Update Customer' : 'Save Customer')}
          </button>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Building size={20} />
              Business Information
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Customer code is auto-generated and hidden */}
              <input type="hidden" value={customerData.customer_code} />

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Business Name *
                </label>
                <input
                  type="text"
                  value={customerData.business_name}
                  onChange={(e) => handleInputChange('business_name', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Enter business name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Contact Person
                </label>
                <div className="relative">
                  <User size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="text"
                    value={customerData.contact_person}
                    onChange={(e) => handleInputChange('contact_person', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Primary contact name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Phone
                </label>
                <div className="relative">
                  <Phone size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="tel"
                    value={customerData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Phone number"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-artdeco-secondary" />
                  <input
                    type="email"
                    value={customerData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-artdeco-accent rounded-lg bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="Email address"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Address Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <MapPin size={20} />
              Address Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Street Address
                </label>
                <input
                  type="text"
                  value={customerData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="Street address"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    value={customerData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="City"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    State
                  </label>
                  <input
                    type="text"
                    value={customerData.state}
                    onChange={(e) => handleInputChange('state', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="State"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                    ZIP Code
                  </label>
                  <input
                    type="text"
                    value={customerData.zip_code}
                    onChange={(e) => handleInputChange('zip_code', e.target.value)}
                    className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                    placeholder="ZIP Code"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment & Credit Information */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <CreditCard size={20} />
              Payment Terms
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Credit Limit ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={customerData.credit_limit}
                  onChange={(e) => handleInputChange('credit_limit', e.target.value)}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                  Payment Terms (Days)
                </label>
                <select
                  value={customerData.payment_terms}
                  onChange={(e) => handleInputChange('payment_terms', parseInt(e.target.value))}
                  className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                >
                  <option value={0}>Cash on Delivery</option>
                  <option value={15}>Net 15</option>
                  <option value={30}>Net 30</option>
                  <option value={45}>Net 45</option>
                  <option value={60}>Net 60</option>
                </select>
              </div>
            </div>
          </div>

          {/* Delivery Options */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <Truck size={20} />
              Delivery Preferences
            </h2>

            <div>
              <label className="block text-sm font-medium text-artdeco-secondary mb-2">
                Delivery Preferences & Instructions
              </label>
              <textarea
                rows={3}
                value={customerData.preferred_delivery_time}
                onChange={(e) => handleInputChange('preferred_delivery_time', e.target.value)}
                className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
                placeholder="Enter delivery preferences, times, special instructions, etc. (e.g., Delivery required Mon-Fri 8AM-12PM, back entrance, requires signature)"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="art-deco-card p-6">
            <h2 className="text-xl font-display font-semibold text-artdeco-primary mb-4 flex items-center gap-2">
              <FileText size={20} />
              Additional Notes
            </h2>

            <textarea
              rows={4}
              value={customerData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="w-full border border-artdeco-accent rounded-lg px-3 py-2 bg-artdeco-secondary bg-opacity-5 text-artdeco-primary focus:outline-none focus:ring-2 focus:ring-artdeco-accent focus:bg-opacity-10"
              placeholder="Any special notes or instructions for this customer"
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
              {loading ? 'Saving...' : (isEditMode ? 'Update Customer' : 'Save Customer')}
            </button>
          </div>

          {!isFormValid && (
            <div className="text-center text-sm text-red-500">
              Please fill in all required fields (*)
            </div>
          )}
        </div>
      </div>
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </motion.div>
  );
};