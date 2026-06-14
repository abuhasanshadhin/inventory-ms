import React, { useState, useEffect } from 'react';
import { getInventoryItems, deleteInventoryItem, getCategories } from '../services/api';
import { FaEdit, FaTrash, FaSearch, FaPlus, FaFilter, FaBoxes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useSocket } from '../contexts/SocketContext';
import SearchableDropdown from './SearchableDropdown';
import Pagination from './Pagination';
import { TableSkeleton } from './Skeleton';
import InventoryForm from './InventoryForm';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function InventoryList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const { on } = useSocket();

  useEffect(() => { loadData(); }, [page, pageSize]);

  // Real-time updates
  useEffect(() => {
    if (!on) return;
    const u1 = on('inventory:created', () => loadData());
    const u2 = on('inventory:updated', () => loadData());
    const u3 = on('inventory:deleted', () => loadData());
    return () => { u1?.(); u2?.(); u3?.(); };
  }, [on]);

  const loadData = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const params = { page: p, limit };
      if (search) params.search = search;
      if (categoryFilter) params.categoryId = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await getInventoryItems(params);
      const result = res.data;
      setItems(Array.isArray(result) ? result : result.data || []);
      setTotalPages(Array.isArray(result) ? 1 : result.totalPages || 1);
      setTotalItems(Array.isArray(result) ? result.length : result.total || 0);
    } catch (error) {
      toast.error('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await deleteInventoryItem(id);
        toast.success('Item deleted successfully');
        loadData();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete item');
      }
    }
  };

  const handleSearch = async () => {
    setPage(1);
    loadData(1);
  };

  const getStatusBadge = (status) => {
    const map = {
      active: 'badge-success',
      inactive: 'badge-neutral',
      discontinued: 'badge-danger',
    };
    return map[status] || 'badge-neutral';
  };

  const getStockStatus = (qty, reorder) => {
    if (qty <= 0) return { text: 'Out of Stock', class: 'text-red-600 font-semibold' };
    if (qty <= reorder) return { text: 'Low Stock', class: 'text-amber-600 font-semibold' };
    return { text: 'In Stock', class: 'text-emerald-600' };
  };

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-8 w-40 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-4 w-48 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="card mb-4">
          <div className="h-10 w-full bg-gray-100 rounded-lg animate-pulse" />
        </div>
        <TableSkeleton rows={10} cols={10} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">{totalItems} items in your inventory</p>
        </div>
        <button onClick={() => { setEditingItemId(null); setShowForm(true); }} className="btn-primary">
          <FaPlus className="text-xs" /> Add Item
        </button>
      </div>

      {/* Search and Filters */}
      <div className="card mb-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="input-field !pl-10"
            />
          </div>
          <SearchableDropdown
            fetchFn={(s) => getCategories(s ? { search: s } : undefined)}
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
              setTimeout(() => {
                const params = { page: 1, limit: pageSize };
                if (search) params.search = search;
                if (val) params.categoryId = val;
                if (statusFilter) params.status = statusFilter;
                getInventoryItems(params).then(res => {
                  const result = res.data;
                  setItems(Array.isArray(result) ? result : result.data || []);
                  setTotalPages(Array.isArray(result) ? 1 : result.totalPages || 1);
                  setTotalItems(Array.isArray(result) ? result.length : result.total || 0);
                }).catch(console.error);
              }, 50);
            }}
            placeholder="Filter by category..."
            getOptionLabel={(item) => item.name}
            getOptionValue={(item) => item.id}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="discontinued">Discontinued</option>
          </select>
          <button onClick={handleSearch} className="btn-primary">
            <FaFilter className="text-xs" /> Filter
          </button>
        </div>
      </div>

      {/* Page Size Selector */}
      <div className="flex items-center gap-2 mb-4">
        <label className="text-sm text-gray-500">Rows per page:</label>
        <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field w-auto text-sm py-1">
          {PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      </div>

      {/* Items Table */}
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="table-header">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">#</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Item</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">SKU</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Subcategory</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Cost</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Margin</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Qty</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan="12" className="px-5 py-16 text-center">
                    <FaBoxes className="text-4xl text-gray-200 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-400">No inventory items found</p>
                    <button onClick={() => { setEditingItemId(null); setShowForm(true); }} className="text-brand-600 hover:text-brand-700 text-sm font-medium mt-1 inline-block">
                      Add your first item
                    </button>
                  </td>
                </tr>
              ) : (
                items.map((item, index) => {
                  const stock = getStockStatus(item.quantity, item.reorderLevel);
                  const margin = item.costPrice > 0
                    ? ((Number(item.price) - Number(item.costPrice)) / Number(item.costPrice) * 100).toFixed(1)
                    : null;
                  return (
                    <tr key={item.id} className="table-row">
                      <td className="px-5 py-3.5 text-sm text-gray-500">{(page - 1) * pageSize + index + 1}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-brand-50 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FaBoxes className="text-brand-500 text-xs" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                            {item.hasVariations && item.variations?.length > 0 && (
                              <div className="mt-0.5 space-y-0.5">
                                {item.variations.map(v => (
                                  <p key={v.id} className="text-[11px] text-brand-600">
                                    └ {v.name} ({v.sku}) — {v.quantity} stock
                                    {v.price ? ` — $${Number(v.price).toFixed(2)}` : ''}
                                  </p>
                                ))}
                              </div>
                            )}
                            {item.description && !item.hasVariations && (
                              <p className="text-xs text-gray-400 truncate max-w-[200px]">{item.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded inline-block whitespace-nowrap">{item.sku}</span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-500">{item.category?.name || '—'}</td>
                      <td className="px-5 py-3.5 text-sm text-gray-500">{item.subcategory?.name || '—'}</td>
                      <td className="px-5 py-3.5">
                        {item.batchInfo?.batchCount > 0 ? (
                          <div>
                            <p className="text-sm font-medium text-gray-900">${Number(item.batchInfo.oldestCost).toFixed(2)}</p>
                            {item.batchInfo.batchCount > 1 && (
                              <p className="text-[11px] text-gray-400">{item.batchInfo.batchCount} batches</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">${Number(item.costPrice || 0).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-semibold text-gray-900">${Number(item.price).toFixed(2)}</td>
                      <td className="px-5 py-3.5 text-sm">
                        {margin !== null ? (
                          <span className={Number(item.price) > Number(item.costPrice) ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                            {margin}%
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium text-gray-700">{item.quantity}</td>
                      <td className="px-5 py-3.5">
                        <span className={`badge ${getStatusBadge(item.status)}`}>{item.status}</span>
                      </td>
                      <td className={`px-5 py-3.5 text-sm ${stock.class}`}>{stock.text}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => { setEditingItemId(item.id); setShowForm(true); }}
                            className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="Edit"
                          >
                            <FaEdit className="text-sm" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.name)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete"
                          >
                            <FaTrash className="text-sm" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Inventory Form Modal */}
      <InventoryForm
        isOpen={showForm}
        onClose={(saved) => {
          setShowForm(false);
          setEditingItemId(null);
          if (saved) loadData();
        }}
        itemId={editingItemId}
      />
    </div>
  );
}

export default InventoryList;
