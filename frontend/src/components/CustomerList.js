import React, { useState, useEffect } from 'react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../services/api';
import { FaEdit, FaTrash, FaPlus, FaUsers, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useSocket } from '../contexts/SocketContext';
import { TableSkeleton } from './Skeleton';
import Modal from './Modal';
import Pagination from './Pagination';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', address: '' });
  const { on } = useSocket();

  useEffect(() => { loadCustomers(); }, [page, pageSize]);

  // Real-time updates
  useEffect(() => {
    if (!on) return;
    const u1 = on('customer:created', () => loadCustomers());
    const u2 = on('customer:updated', () => loadCustomers());
    const u3 = on('customer:deleted', () => loadCustomers());
    return () => { u1?.(); u2?.(); u3?.(); };
  }, [on]);

  const loadCustomers = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const res = await getCustomers({ search: search || undefined, page: p, limit });
      setCustomers(res.data.data);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.total);
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateCustomer(editingId, formData);
        toast.success('Customer updated');
      } else {
        await createCustomer(formData);
        toast.success('Customer created');
      }
      resetForm();
      loadCustomers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save customer');
    }
  };

  const handleEdit = (customer) => {
    if (customer.name === 'Walk-in Customer') {
      toast.warning('Cannot edit Walk-in Customer');
      return;
    }
    setEditingId(customer.id);
    setFormData({
      name: customer.name,
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    if (name === 'Walk-in Customer') {
      toast.warning('Cannot delete Walk-in Customer');
      return;
    }
    if (window.confirm(`Delete customer "${name}"?`)) {
      try {
        await deleteCustomer(id);
        toast.success('Customer deleted');
        loadCustomers();
      } catch (error) {
        toast.error('Failed to delete customer');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', email: '', address: '' });
    setShowForm(false);
    setEditingId(null);
  };

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-8 w-40 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
        <TableSkeleton rows={10} cols={6} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">{totalItems} customers</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <FaPlus className="text-xs" /> Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="card mb-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search by name, phone, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (setPage(1), loadCustomers(1))}
              className="input-field !pl-10"
            />
          </div>
          <button onClick={() => { setPage(1); loadCustomers(1); }} className="btn-primary">Search</button>
        </div>
      </div>

      {/* Add/Edit Form Modal */}
      <Modal isOpen={showForm} onClose={resetForm} title={editingId ? 'Edit Customer' : 'Add New Customer'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="input-field" placeholder="Customer name" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="input-field" placeholder="Phone number" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="input-field" placeholder="Email address" />
            </div>
            <div>
              <label className="label">Address</label>
              <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="input-field" placeholder="Address" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editingId ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* Page Size Selector */}
      <div className="flex items-center gap-2 mb-4">
        <label className="text-sm text-gray-500">Rows per page:</label>
        <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field w-auto text-sm py-1">
          {PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      </div>

      {/* Customer Table */}
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="table-header">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Customer</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Phone</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Email</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Orders</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total Spent</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-16 text-center">
                    <FaUsers className="text-4xl text-gray-200 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-400">No customers yet</p>
                  </td>
                </tr>
              ) : (
                customers.map((customer, index) => (
                  <tr key={customer.id} className="table-row">
                    <td className="px-5 py-3.5 text-sm text-gray-500">{(page - 1) * pageSize + index + 1}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-violet-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-violet-600 text-xs font-bold">{customer.name[0].toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{customer.name}</p>
                          {customer.address && <p className="text-xs text-gray-400 truncate max-w-[200px]">{customer.address}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{customer.phone || '—'}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{customer.email || '—'}</td>
                    <td className="px-5 py-3.5 text-sm font-medium text-gray-700">{customer.totalOrders}</td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-gray-900">${Number(customer.totalPurchases).toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleEdit(customer)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="Edit">
                          <FaEdit className="text-sm" />
                        </button>
                        <button onClick={() => handleDelete(customer.id, customer.name)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                          <FaTrash className="text-sm" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />
      </div>
    </div>
  );
}

export default CustomerList;
