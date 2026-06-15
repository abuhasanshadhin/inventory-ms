import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || (window.location.port === '3001' ? '/api' : 'http://localhost:3001/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Inventory Items
export const getInventoryItems = (params) => api.get('/inventory', { params });
export const getInventoryItemsPaginated = (params) => api.get('/inventory', { params: { ...params } });
export const getInventoryItem = (id) => api.get(`/inventory/${id}`);
export const getInventoryBatches = (id) => api.get(`/inventory/${id}/batches`);
export const createInventoryItem = (data) => api.post('/inventory', data);
export const updateInventoryItem = (id, data) => api.put(`/inventory/${id}`, data);
export const deleteInventoryItem = (id) => api.delete(`/inventory/${id}`);
export const getInventoryStats = () => api.get('/inventory/stats');
export const getLowStockItems = () => api.get('/inventory/low-stock');

// Item Variations
export const getItemVariations = (itemId) => api.get(`/inventory/${itemId}/variations`);
export const createItemVariation = (itemId, data) => api.post(`/inventory/${itemId}/variations`, data);
export const updateItemVariation = (variationId, data) => api.put(`/inventory/variations/${variationId}`, data);
export const deleteItemVariation = (variationId) => api.delete(`/inventory/variations/${variationId}`);

// Categories
export const getCategories = (params) => api.get('/categories', { params });
export const getCategoriesFlat = (params) => api.get('/categories', { params: { ...params, flat: 'true' } });
export const getCategory = (id) => api.get(`/categories/${id}`);
export const getCategoryChildren = (parentId) => api.get(`/categories/${parentId}/children`);
export const createCategory = (data) => api.post('/categories', data);
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// Suppliers
export const getSuppliers = (params) => api.get('/suppliers', { params });
export const getSupplier = (id) => api.get(`/suppliers/${id}`);
export const createSupplier = (data) => api.post('/suppliers', data);
export const updateSupplier = (id, data) => api.put(`/suppliers/${id}`, data);
export const deleteSupplier = (id) => api.delete(`/suppliers/${id}`);

// Customers
export const getCustomers = (params) => api.get('/customers', { params });
export const getCustomer = (id) => api.get(`/customers/${id}`);
export const createCustomer = (data) => api.post('/customers', data);
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Purchases (Stock IN)
export const getPurchases = (params) => api.get('/purchases', { params });
export const getPurchase = (id) => api.get(`/purchases/${id}`);
export const createPurchase = (data) => api.post('/purchases', data);
export const updatePurchaseStatus = (id, status) => api.put(`/purchases/${id}/status`, { status });
export const getPurchaseStats = () => api.get('/purchases/stats');

// Sales (Stock OUT)
export const getSales = (params) => api.get('/sales', { params });
export const getSale = (id) => api.get(`/sales/${id}`);
export const createSale = (data) => api.post('/sales', data);
export const updateSaleStatus = (id, status) => api.put(`/sales/${id}/status`, { status });
export const getSaleStats = () => api.get('/sales/stats');

// Stock Adjustments
export const getStockAdjustments = (params) => api.get('/stock-adjustments', { params });
export const createStockAdjustment = (data) => api.post('/stock-adjustments', data);
export const getAdjustmentReasons = () => api.get('/stock-adjustments/reasons');

// Organizations (SaaS)
export const getOrganizations = (params) => api.get('/organizations', { params });
export const getOrganization = (id) => api.get(`/organizations/${id}`);
export const getOrganizationDetail = (id) => api.get(`/organizations/${id}/detail`);
export const createOrganization = (data) => api.post('/organizations', data);
export const onboardOrganization = (data) => api.post('/organizations/onboard', data);
export const updateOrganization = (id, data) => api.put(`/organizations/${id}`, data);
export const deleteOrganization = (id) => api.delete(`/organizations/${id}`);
export const getOrganizationStats = () => api.get('/organizations/stats');
export const getSubscriptionPlans = () => api.get('/organizations/plans');
export const updateOrgPlan = (id, planSlug) => api.put(`/organizations/${id}/plan`, { planSlug });
export const toggleOrgActive = (id) => api.put(`/organizations/${id}/toggle-active`);
export const getTeamMembers = (orgId) => api.get(`/organizations/${orgId}/team`);
export const inviteTeamMember = (orgId, data) => api.post(`/organizations/${orgId}/team/invite`, data);
export const updateMemberRole = (orgId, userId, role) => api.put(`/organizations/${orgId}/team/${userId}/role`, { role });
export const removeMember = (orgId, userId) => api.delete(`/organizations/${orgId}/team/${userId}`);

// Auth extras
export const checkOrganization = () => api.get('/auth/check-organization');

// Payments & Gateways
export const getPaymentGateways = () => api.get('/payments/gateways');
export const getEnabledGateways = () => api.get('/payments/gateways/enabled');
export const togglePaymentGateway = (slug, isEnabled) => api.put(`/payments/gateways/${slug}/toggle`, { isEnabled });
export const updatePaymentGateway = (slug, data) => api.put(`/payments/gateways/${slug}`, data);
export const createCheckout = (data) => api.post('/payments/checkout', data);
export const simulatePayment = (data) => api.post('/payments/demo-checkout', data);
export const getOrgSubscriptions = () => api.get('/payments/subscriptions');
export const getActiveSubscription = () => api.get('/payments/subscriptions/active');

// Warehouses
export const getWarehouses = (params) => api.get('/warehouses', { params });
export const getActiveWarehouses = () => api.get('/warehouses/active');
export const getWarehouse = (id) => api.get(`/warehouses/${id}`);
export const createWarehouse = (data) => api.post('/warehouses', data);
export const updateWarehouse = (id, data) => api.put(`/warehouses/${id}`, data);
export const deleteWarehouse = (id) => api.delete(`/warehouses/${id}`);
export const getWarehouseStats = () => api.get('/warehouses/stats');

// Reports
export const getReportsSummary = () => api.get('/reports/summary');
export const getProfitLossReport = (params) => api.get('/reports/profit-loss', { params });
export const getSalesReport = (params) => api.get('/reports/sales', { params });
export const getPurchasesReport = (params) => api.get('/reports/purchases', { params });
export const getLedgerReport = (params) => api.get('/reports/ledger', { params });
export const getCustomerLedgerReport = (params) => api.get('/reports/customer-ledger', { params });
export const getItemLedgerReport = (params) => api.get('/reports/item-ledger', { params });

export default api;
