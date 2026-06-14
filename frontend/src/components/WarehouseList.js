import React, { useState, useEffect } from 'react';
import { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } from '../services/api';
import { FaEdit, FaTrash, FaPlus, FaWarehouse } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useSocket } from '../contexts/SocketContext';
import { TableSkeleton } from './Skeleton';
import Modal from './Modal';
import Pagination from './Pagination';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function WarehouseList() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [formData, setFormData] = useState({ name: '', code: '', address: '', phone: '', contactPerson: '' });
  const { on } = useSocket();

  useEffect(() => { loadWarehouses(); }, [page, pageSize]);

  // Real-time updates
  useEffect(() => {
    const unsub = on?.('warehouse:created', () => loadWarehouses());
    const unsub2 = on?.('warehouse:updated', () => loadWarehouses());
    const unsub3 = on?.('warehouse:deleted', () => loadWarehouses());
    return () => { unsub?.(); unsub2?.(); unsub3?.(); };
  }, [on]);

  const loadWarehouses = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const res = await getWarehouses({ page: p, limit });
      setWarehouses(res.data.data);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.total);
    } catch (error) {
      toast.error('Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateWarehouse(editingId, formData);
        toast.success('Warehouse updated successfully');
      } else {
        await createWarehouse(formData);
        toast.success('Warehouse created successfully');
      }
      resetForm();
      loadWarehouses();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save warehouse');
    }
  };

  const handleEdit = (wh) => {
    setEditingId(wh.id);
    setFormData({ name: wh.name, code: wh.code, address: wh.address || '', phone: wh.phone || '', contactPerson: wh.contactPerson || '' });
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await deleteWarehouse(id);
        toast.success('Warehouse deleted successfully');
        loadWarehouses();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete warehouse');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', code: '', address: '', phone: '', contactPerson: '' });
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
        <TableSkeleton rows={10} cols={5} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Warehouses</h1>
          <p className="page-subtitle">{totalItems} warehouses</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <FaPlus className="text-xs" /> Add Warehouse
        </button>
      </div>

      {/* Add/Edit Form Modal */}
      <Modal isOpen={showForm} onClose={resetForm} title={editingId ? 'Edit Warehouse' : 'Add New Warehouse'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Warehouse Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="input-field" placeholder="Enter warehouse name" />
            </div>
            <div>
              <label className="label">Code *</label>
              <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })} required className="input-field font-mono" placeholder="e.g. WH-001" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Person</label>
              <input type="text" value={formData.contactPerson} onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })} className="input-field" placeholder="Enter contact person" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="input-field" placeholder="Enter phone number" />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <textarea value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} rows="2" className="input-field" placeholder="Enter address" />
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

      {/* Warehouses Table */}
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="table-header">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Warehouse</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Code</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Contact</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Phone</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {warehouses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-16 text-center">
                    <FaWarehouse className="text-4xl text-gray-200 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-400">No warehouses yet</p>
                  </td>
                </tr>
              ) : (
                warehouses.map((wh, index) => (
                  <tr key={wh.id} className="table-row">
                    <td className="px-5 py-3.5 text-sm text-gray-500">{(page - 1) * pageSize + index + 1}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FaWarehouse className="text-blue-500 text-xs" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{wh.name}</p>
                          {wh.address && <p className="text-xs text-gray-400 truncate max-w-[200px]">{wh.address}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded inline-block whitespace-nowrap">{wh.code}</span></td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{wh.contactPerson || '—'}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{wh.phone || '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${wh.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {wh.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleEdit(wh)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="Edit">
                          <FaEdit className="text-sm" />
                        </button>
                        <button onClick={() => handleDelete(wh.id, wh.name)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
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

export default WarehouseList;
