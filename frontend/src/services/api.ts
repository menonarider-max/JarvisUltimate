import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000'; // FastAPI server

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface UnitConversion {
  from_unit: string;
  to_unit: string;
  conversion_factor: number;
  is_approximate: boolean;
}

export interface ProductUnitType {
  unit_type: string;
  unit_size: number;
  is_primary: boolean;
  conversion_to_base?: number;
}

export interface Product {
  sku: string;
  product_name: string;
  unit_type: string;
  unit_size: number;
  base_price: number;
  supported_units?: ProductUnitType[];
  allows_fractional?: boolean;
  category?: 'produce' | 'packaged' | 'bulk' | 'other';
  weight_per_unit?: number;
  count_per_unit?: number;
}

export interface FractionalQuantity {
  whole: number;
  numerator: number;
  denominator: number;
}

export interface InventoryItem {
  product_id: number;
  quantity: number;
  fractional_quantity?: FractionalQuantity;
  unit_type: string;
  location: string;
  alternative_units?: {
    [unit: string]: number;
  };
  last_updated: string;
  batch_info?: string;
  expiration_date?: string;
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalProducts: number;
  totalCustomers: number;
  pendingOrders: number;
  lowStockItems: number;
  monthlyGrowth: number;
}

export interface Customer {
  customer_id: string;
  customer_code: string;
  business_name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  credit_limit: number;
  payment_terms: number;
  requires_delivery: boolean;
  preferred_delivery_time?: string;
  notes?: string;
  is_active: boolean;
  last_order_date?: string;
  last_payment_date?: string;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  invoice_id: string;
  invoice_number: string;
  customer_id: string;
  invoice_date: string;
  due_date: string;
  status: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  created_via_voice: boolean;
  voice_command_text?: string;
  delivery_date?: string;
  delivery_notes?: string;
  paid_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  payment_id: string;
  invoice_id: string;
  customer_id: string;
  amount: number;
  payment_method: 'cash' | 'check' | 'credit_card' | 'ach' | 'wire_transfer';
  payment_date: string;
  reference_number?: string;
  notes?: string;
  status: 'completed' | 'pending' | 'failed' | 'voided';
  invoice_number: string;
  customer_name: string;
}

export interface PaymentCreate {
  invoice_id: string;
  amount: number;
  payment_method: 'cash' | 'check' | 'credit_card' | 'ach' | 'wire_transfer';
  payment_date?: string;
  reference_number?: string;
  notes?: string;
}

export class InventoryUtils {
  static convertFractionalToDecimal(fractional: FractionalQuantity): number {
    return fractional.whole + (fractional.numerator / fractional.denominator);
  }

  static convertDecimalToFractional(decimal: number): FractionalQuantity {
    const whole = Math.floor(decimal);
    const fraction = decimal - whole;

    if (fraction === 0) {
      return { whole, numerator: 0, denominator: 1 };
    }

    const commonFractions = [
      { decimal: 0.25, num: 1, den: 4 },
      { decimal: 0.33, num: 1, den: 3 },
      { decimal: 0.5, num: 1, den: 2 },
      { decimal: 0.67, num: 2, den: 3 },
      { decimal: 0.75, num: 3, den: 4 }
    ];

    for (const frac of commonFractions) {
      if (Math.abs(fraction - frac.decimal) < 0.02) {
        return { whole, numerator: frac.num, denominator: frac.den };
      }
    }

    const denominator = 8;
    const numerator = Math.round(fraction * denominator);
    return { whole, numerator, denominator };
  }

  static formatFractionalQuantity(fractional: FractionalQuantity): string {
    if (fractional.numerator === 0) {
      return fractional.whole.toString();
    }
    if (fractional.whole === 0) {
      return `${fractional.numerator}/${fractional.denominator}`;
    }
    return `${fractional.whole} ${fractional.numerator}/${fractional.denominator}`;
  }

  static getCommonProduceUnits(): ProductUnitType[] {
    return [
      { unit_type: 'case', unit_size: 1, is_primary: true },
      { unit_type: 'half-case', unit_size: 0.5, is_primary: false, conversion_to_base: 0.5 },
      { unit_type: 'quarter-case', unit_size: 0.25, is_primary: false, conversion_to_base: 0.25 },
      { unit_type: 'count', unit_size: 1, is_primary: false },
      { unit_type: 'lb', unit_size: 1, is_primary: false },
      { unit_type: 'kg', unit_size: 2.205, is_primary: false, conversion_to_base: 2.205 },
      { unit_type: 'dozen', unit_size: 12, is_primary: false },
      { unit_type: 'each', unit_size: 1, is_primary: false }
    ];
  }

  static convertQuantity(
    quantity: number,
    fromUnit: string,
    toUnit: string,
    conversionRates: UnitConversion[]
  ): number | null {
    if (fromUnit === toUnit) return quantity;

    const conversion = conversionRates.find(
      c => c.from_unit === fromUnit && c.to_unit === toUnit
    );

    if (conversion) {
      return quantity * conversion.conversion_factor;
    }

    const reverseConversion = conversionRates.find(
      c => c.from_unit === toUnit && c.to_unit === fromUnit
    );

    if (reverseConversion) {
      return quantity / reverseConversion.conversion_factor;
    }

    return null;
  }
}

export const inventoryApi = {
  createItem: (item: InventoryItem) => api.post('/api/inventory/', item),
  getItems: () => api.get('/api/inventory'),
  updateItem: (id: number, item: Partial<InventoryItem>) => api.put(`/api/inventory/${id}`, item),
  deleteItem: (id: number) => api.delete(`/api/inventory/${id}`),

  adjustStock: (id: number, adjustment: {
    quantity_change: number;
    fractional_change?: FractionalQuantity;
    unit_type: string;
    reason: string;
  }) => api.post(`/api/inventory/${id}/adjust`, adjustment),

  convertUnits: (id: number, conversion: {
    from_unit: string;
    to_unit: string;
    quantity: number;
  }) => api.post(`/api/inventory/${id}/convert`, conversion),
};

export const dashboardApi = {
  getMetrics: async (): Promise<DashboardMetrics> => {
    try {
      const response = await api.get('/api/dashboard/metrics');
      return {
        totalRevenue: response.data.total_revenue,
        totalProducts: response.data.total_products,
        totalCustomers: response.data.total_customers,
        pendingOrders: response.data.pending_orders,
        lowStockItems: response.data.low_stock_items,
        monthlyGrowth: response.data.monthly_growth,
      };
    } catch (error) {
      console.error('Failed to fetch metrics from API, using fallback data:', error);
      // Fallback to mock data if API fails
      return {
        totalRevenue: 247350,
        totalProducts: 1284,
        totalCustomers: 342,
        pendingOrders: 28,
        lowStockItems: 15,
        monthlyGrowth: 12.5,
      };
    }
  },
};

export const customerApi = {
  getCustomers: async (): Promise<Customer[]> => {
    try {
      const response = await api.get('/api/customers');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch customers:', error);
      return [];
    }
  },

  getCustomer: async (customerId: string): Promise<Customer | null> => {
    try {
      const response = await api.get(`/api/customers/${customerId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch customer ${customerId}:`, error);
      return null;
    }
  },

  createCustomer: async (customerData: CustomerCreate): Promise<Customer | null> => {
    try {
      const response = await api.post('/api/customers', customerData);
      return response.data;
    } catch (error: any) {
      console.error('Failed to create customer:', error);

      // Re-throw error with more specific details for the UI to handle
      if (error.response) {
        const errorMessage = error.response.data?.detail || error.response.statusText || 'Unknown error';
        throw new Error(`API Error: ${errorMessage}`);
      } else if (error.request) {
        throw new Error('Network Error: Unable to connect to server');
      } else {
        throw new Error(`Request Error: ${error.message}`);
      }
    }
  },

  updateCustomer: async (customerId: string, customerData: CustomerCreate): Promise<Customer | null> => {
    try {
      const response = await api.put(`/api/customers/${customerId}`, customerData);
      return response.data;
    } catch (error: any) {
      console.error('Failed to update customer:', error);

      // Re-throw error with more specific details for the UI to handle
      if (error.response) {
        const errorMessage = error.response.data?.detail || error.response.statusText || 'Unknown error';
        throw new Error(`API Error: ${errorMessage}`);
      } else if (error.request) {
        throw new Error('Network Error: Unable to connect to server');
      } else {
        throw new Error(`Request Error: ${error.message}`);
      }
    }
  },

  deleteCustomer: async (customerId: string): Promise<{ message: string; soft_delete: boolean } | null> => {
    try {
      const response = await api.delete(`/api/customers/${customerId}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to delete customer:', error);

      // Re-throw error with more specific details for the UI to handle
      if (error.response) {
        const errorMessage = error.response.data?.detail || error.response.statusText || 'Unknown error';
        throw new Error(`API Error: ${errorMessage}`);
      } else if (error.request) {
        throw new Error('Network Error: Unable to connect to server');
      } else {
        throw new Error(`Request Error: ${error.message}`);
      }
    }
  },
  getCustomerStats: async (customerId: string): Promise<{
    customer_id: string;
    business_name: string;
    credit_limit: number;
    total_invoices: number;
    total_invoice_amount: number;
    total_paid: number;
    total_outstanding: number;
    avg_order_value: number;
    last_order_date: string | null;
    is_over_limit: boolean;
    status_breakdown: { [key: string]: number };
    payment_count: number;
    total_payments_received: number;
  } | null> => {
    try {
      const response = await api.get(`/api/customers/${customerId}/stats`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch customer stats for ${customerId}:`, error);
      return null;
    }
  },
};

export interface InvoiceItem {
  product: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface InvoiceCreate {
  customer_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  items: InvoiceItem[];
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  notes?: string;
  delivery_date?: string;
  delivery_notes?: string;
  created_via_voice?: boolean;
  voice_command_text?: string;
}

export interface CustomerCreate {
  customer_code: string;
  business_name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  credit_limit?: number;
  payment_terms?: number;
  requires_delivery?: boolean;
  preferred_delivery_time?: string;
  notes?: string;
}

export const invoiceApi = {
  getInvoices: async (customerId?: string, limit?: number): Promise<Invoice[]> => {
    try {
      const params = new URLSearchParams();
      if (customerId) params.append('customer_id', customerId);
      if (limit) params.append('limit', limit.toString());

      const response = await api.get(`/api/invoices?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
      return [];
    }
  },

  createInvoice: async (invoiceData: InvoiceCreate): Promise<Invoice | null> => {
    try {
      const response = await api.post('/api/invoices', invoiceData);
      return response.data;
    } catch (error) {
      console.error('Failed to create invoice:', error);
      return null;
    }
  },

  getInvoice: async (invoiceId: string): Promise<Invoice | null> => {
    try {
      const response = await api.get(`/api/invoices/${invoiceId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch invoice ${invoiceId}:`, error);
      return null;
    }
  },

  getOverdueInvoices: async () => {
    try {
      const response = await api.get('/api/invoices/overdue');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch overdue invoices:', error);
      return { overdue_invoices: [], total_count: 0, total_amount_due: 0 };
    }
  },
};

export const paymentApi = {
  getPayments: async (customerId?: string, limit?: number): Promise<Payment[]> => {
    try {
      const params = new URLSearchParams();
      if (customerId) params.append('customer_id', customerId);
      if (limit) params.append('limit', limit.toString());

      const response = await api.get(`/api/payments?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      return [];
    }
  },

  getPayment: async (paymentId: string): Promise<Payment | null> => {
    try {
      const response = await api.get(`/api/payments/${paymentId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch payment ${paymentId}:`, error);
      return null;
    }
  },

  createPayment: async (paymentData: PaymentCreate): Promise<Payment | null> => {
    try {
      const response = await api.post('/api/payments', paymentData);
      return response.data;
    } catch (error) {
      console.error('Failed to create payment:', error);
      return null;
    }
  },

  getPaymentsByInvoice: async (invoiceId: string): Promise<Payment[]> => {
    try {
      const response = await api.get(`/api/payments/invoice/${invoiceId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch payments for invoice ${invoiceId}:`, error);
      return [];
    }
  },

  getPaymentStats: async () => {
    try {
      const response = await api.get('/api/payments/stats');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch payment stats:', error);
      return {
        totalCollected: 0,
        paymentsThisMonth: 0,
        pendingPayments: 0,
        averagePayment: 0
      };
    }
  },
};

export interface Expense {
  expense_id: string;
  vendor_name: string;
  amount: number;
  category: string;
  description: string;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue';
  payment_method?: string;
  reference_number?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseCreate {
  vendor_name: string;
  amount: number;
  category: string;
  description: string;
  due_date: string;
  notes?: string;
}

export const expenseApi = {
  getExpenses: async (): Promise<Expense[]> => {
    try {
      const response = await api.get('/api/expenses');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
      return [];
    }
  },

  getExpense: async (expenseId: string): Promise<Expense | null> => {
    try {
      const response = await api.get(`/api/expenses/${expenseId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch expense ${expenseId}:`, error);
      return null;
    }
  },

  createExpense: async (expenseData: ExpenseCreate): Promise<Expense | null> => {
    try {
      const response = await api.post('/api/expenses', expenseData);
      return response.data;
    } catch (error) {
      console.error('Failed to create expense:', error);
      return null;
    }
  },

  getExpenseStats: async () => {
    try {
      const response = await api.get('/api/expenses/stats');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch expense stats:', error);
      return {
        totalExpenses: 0,
        pendingBills: 0,
        overdueBills: 0,
        thisMonthExpenses: 0,
        expenseCategories: {}
      };
    }
  },

  processPayment: async (expenseId: string, paymentData: {
    payment_method: string;
    reference_number?: string;
    notes?: string;
  }) => {
    try {
      const response = await api.post(`/api/expenses/${expenseId}/pay`, {
        expense_id: expenseId,
        ...paymentData
      });
      return response.data;
    } catch (error) {
      console.error('Failed to process expense payment:', error);
      return null;
    }
  },
};

// Product API
export const productApi = {
  createProduct: async (productData: {
    sku: string;
    product_name: string;
    category?: string;
    base_unit: string;
    current_stock: number;
    price_per_unit: number;
    supplier_info?: string;
    shelf_life_days?: number;
    is_active?: boolean;
    notes?: string;
  }) => {
    try {
      const response = await api.post('/api/products', productData);
      return response.data;
    } catch (error) {
      console.error('Failed to create product:', error);
      throw error;
    }
  },

  createProductUnit: async (productId: string, unitData: {
    unit_name: string;
    unit_abbreviation: string;
    conversion_to_base: number;
    is_base_unit: boolean;
    is_purchasable: boolean;
    is_sellable: boolean;
  }) => {
    try {
      const response = await api.post(`/api/products/${productId}/units`, {
        product_id: productId,
        ...unitData
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create product unit:', error);
      throw error;
    }
  },
};

export default api;