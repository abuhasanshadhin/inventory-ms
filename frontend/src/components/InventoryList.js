import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getInventoryItems, deleteInventoryItem, getCategories } from '../services/api';
import { FaEdit, FaTrash, FaSearch, FaPlus, FaFilter } from 'react-icons/fa';
import { toast } from 'react-toastify';
import SearchableDropdown from './SearchableDropdown';

function InventoryList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const itemsRes = await getInventoryItems();
      setItems(itemsRes.data);
    } catch (error) {
      toast.error('Failed to load inventory data');
      console.error(error);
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
        toast.error('Failed to delete item');
        console.error(error);
      }
    }
  };

  const handleSearch = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (categoryFilter) params.categoryId = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await getInventoryItems(params);
      setItems(res.data);
    } catch (error) {
      toast.error('Search failed');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      discontinued: 'bg-red-100 text-red-800',
    };
    return statusColors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStockStatus = (quantity, reorderLevel) => {
    if (quantity <= 0) return { text: 'Out of Stock', color: 'text-red-600 font-bold' };
    if (quantity <= reorderLevel) return { text: 'Low Stock', color: 'text-yellow-600 font-bold' };
    return { text: 'In Stock', color: 'text-green-600' };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Inventory Items</h1>
        <Link to="/inventory/new" className="btn-primary flex items-center">
          <FaPlus className="mr-2" /> Add Item
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <FaSearch className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="input-field pl-10"
            />
          </div>
          <div className="flex-1">
            <SearchableDropdown
              fetchFn={(search) => getCategories(search ? { search } : undefined)}
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                // Auto-search when category changes
                setTimeout(() => {
                  const params = {};
                  if (search) params.search = search;
                  if (val) params.categoryId = val;
                  if (statusFilter) params.status = statusFilter;
                  getInventoryItems(params).then(res => setItems(res.data)).catch(console.error);
                }, 50);
              }}
              placeholder="Filter by category..."
              getOptionLabel={(item) => item.name}
              getOptionValue={(item) => item.id}
            />
          </div>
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
          <button onClick={handleSearch} className="btn-primary flex items-center justify-center">
            <FaFilter className="mr-2" /> Filter
          </button>
        </div>
      </div>

      {/* Items Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sell Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Margin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    No inventory items found
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const stockStatus = getStockStatus(item.quantity, item.reorderLevel);
                  return (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">{item.name}</p>
                          {item.hasVariations && item.variations && item.variations.length > 0 && (
                            <div className="mt-1 space-y-0.5">
                              {item.variations.map(v => (
                                <p key={v.id} className="text-xs text-blue-600">
                                  └ {v.name} ({v.sku}) — {v.quantity} in stock
                                  {v.price ? ` — $${Number(v.price).toFixed(2)}` : ''}
                                </p>
                              ))}
                            </div>
                          )}
                          {item.description && !item.hasVariations && (
                            <p className="text-sm text-gray-500 truncate max-w-xs">{item.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{item.sku}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{item.category?.name || '-'}</td>
                      <td className="px-6 py-4 text-sm">
                        {item.batchInfo?.batchCount > 0 ? (
                          <div>
                            <p className="font-medium text-gray-900">${Number(item.batchInfo.oldestCost).toFixed(2)}</p>
                            {item.batchInfo.batchCount > 1 && (
                              <p className="text-xs text-gray-500">{item.batchInfo.batchCount} batches</p>
                            )}
                            {item.batchInfo.oldestCost !== item.batchInfo.newestCost && item.batchInfo.batchCount > 1 && (
                              <p className="text-xs text-blue-500">${Number(item.batchInfo.newestCost).toFixed(2)} newest</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">${Number(item.costPrice || 0).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">${Number(item.price).toFixed(2)}</td>
                      <td className="px-6 py-4 text-sm">
                        {item.costPrice > 0 ? (
                          <span className={Number(item.price) > Number(item.costPrice) ? 'text-green-600' : 'text-red-600'}>
                            {((Number(item.price) - Number(item.costPrice)) / Number(item.costPrice) * 100).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{item.quantity}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className={`px-6 py-4 text-sm ${stockStatus.color}`}>{stockStatus.text}</td>
                      <td className="px-6 py-4 text-right text-sm font-medium">
                        <Link
                          to={`/inventory/edit/${item.id}`}
                          className="text-blue-600 hover:text-blue-900 mr-4"
                        >
                          <FaEdit className="inline" />
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <FaTrash className="inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default InventoryList;
