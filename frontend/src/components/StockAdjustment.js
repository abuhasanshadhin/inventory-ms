import React, { useState, useEffect } from 'react';
import { getInventoryItems, getStockAdjustments, createStockAdjustment } from '../services/api';
import { FaPlus, FaMinus, FaHistory, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import SearchableDropdown from './SearchableDropdown';
import Modal from './Modal';
import Pagination from './Pagination';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function StockAdjustment() {
  const [items, setItems] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    inventoryItemId: '',
    quantityChange: '',
    reason: 'audit_correction',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const reasons = [
    { value: 'audit_correction', label: 'Audit Correction', icon: '📊' },
    { value: 'damaged', label: 'Damaged Goods', icon: '💔' },
    { value: 'expired', label: 'Expired Items', icon: '⏰' },
    { value: 'theft', label: 'Theft / Loss', icon: '🚨' },
    { value: 'return', label: 'Customer Return', icon: '↩️' },
    { value: 'sample', label: 'Sample / Display', icon: '🎁' },
    { value: 'other', label: 'Other', icon: '📝' },
  ];

  useEffect(() => { loadData(); }, [page, pageSize]);

  const loadData = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const [itemsRes, adjRes] = await Promise.all([
        getInventoryItems(),
        getStockAdjustments({ page: p, limit }),
      ]);
      const inventoryResult = itemsRes.data;
      setItems(Array.isArray(inventoryResult) ? inventoryResult : inventoryResult.data || []);
      setAdjustments(adjRes.data.data);
      setTotalPages(adjRes.data.totalPages);
      setTotalItems(adjRes.data.total);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const qtyChange = parseInt(formData.quantityChange);
    if (isNaN(qtyChange) || qtyChange === 0) {
      toast.error('Quantity change cannot be zero');
      return;
    }

    const item = items.find(i => i.id === parseInt(formData.inventoryItemId));
    if (!item) {
      toast.error('Please select a product');
      return;
    }

    if (qtyChange < 0 && Math.abs(qtyChange) > item.quantity) {
      toast.error(`Cannot reduce by ${Math.abs(qtyChange)}. Only ${item.quantity} in stock`);
      return;
    }

    try {
      setSubmitting(true);
      await createStockAdjustment({
        inventoryItemId: parseInt(formData.inventoryItemId),
        quantityChange: qtyChange,
        reason: formData.reason,
        notes: formData.notes || undefined,
      });

      const action = qtyChange > 0 ? 'added to' : 'removed from';
      toast.success(`Stock ${action} ${item.name}`);
      setShowForm(false);
      setFormData({ inventoryItemId: '', quantityChange: '', reason: 'audit_correction', notes: '' });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to adjust stock');
    } finally {
      setSubmitting(false);
    }
  };

  const getReasonLabel = (value) => {
    const r = reasons.find(r => r.value === value);
    return r ? `${r.icon} ${r.label}` : value;
  };

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-4 w-56 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="table-header"><tr>{[1, 2, 3, 4, 5, 6, 7, 8].map(i => <th key={i} className="px-5 py-3"><div className="h-3 w-16 bg-gray-200 rounded animate-pulse" /></th>)}</tr></thead>
              <tbody>{[1, 2, 3, 4, 5].map(i => <tr key={i} className="table-row">{[1, 2, 3, 4, 5, 6, 7, 8].map(j => <td key={j} className="px-5 py-3.5"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse" /></td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock Adjustments</h1>
          <p className="text-gray-500">Correct stock levels for audits, damages, losses, etc.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center">
          <FaPlus className="mr-2" /> New Adjustment
        </button>
      </div>

      {/* Adjustment Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Stock Adjustment" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Product *</label>
              <SearchableDropdown
                fetchFn={(search) => getInventoryItems(search ? { search } : undefined)}
                value={formData.inventoryItemId ? parseInt(formData.inventoryItemId) : null}
                onChange={(val) => setFormData({ ...formData, inventoryItemId: val?.toString() || '' })}
                placeholder="Search product..."
                getOptionLabel={(item) => `${item.name} (Current: ${item.quantity})`}
                getOptionValue={(item) => item.id}
              />
            </div>

            <div>
              <label className="label">Quantity Change *</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={formData.quantityChange}
                  onChange={(e) => setFormData({ ...formData, quantityChange: e.target.value })}
                  required
                  className="input-field"
                  placeholder="+10 or -5"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">Positive = Add stock, Negative = Remove stock</p>
            </div>
          </div>

          <div>
            <label className="label">Reason *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {reasons.map(r => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, reason: r.value })}
                  className={`p-2 rounded-lg border text-sm text-left transition ${formData.reason === r.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                    }`}
                >
                  <span className="mr-1">{r.icon}</span> {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="2"
              className="input-field"
              placeholder="Additional details (optional)"
            />
          </div>

          {/* Preview */}
          {formData.inventoryItemId && formData.quantityChange && (
            <div className={`p-3 rounded-lg ${parseInt(formData.quantityChange) > 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <p className="text-sm font-medium">
                {(() => {
                  const item = items.find(i => i.id === parseInt(formData.inventoryItemId));
                  const qty = parseInt(formData.quantityChange);
                  if (!item) return null;
                  return (
                    <>
                      <span className="text-gray-700">{item.name}:</span>{' '}
                      <span className="text-gray-600">{item.quantity}</span>{' '}
                      <span className={qty > 0 ? 'text-green-600' : 'text-red-600'}>
                        {qty > 0 ? '+' : ''}{qty}
                      </span>{' '}
                      <span className="text-gray-500">=</span>{' '}
                      <span className="font-bold">{item.quantity + qty}</span>
                    </>
                  );
                })()}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex items-center">
              {submitting ? 'Saving...' : 'Save Adjustment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjustment History */}
      {/* Page Size Selector */}
      <div className="flex items-center gap-2 mb-4">
        <label className="text-sm text-gray-500">Rows per page:</label>
        <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field w-auto text-sm py-1">
          {PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4 flex items-center">
          <FaHistory className="mr-2" /> Adjustment History
        </h2>
        {adjustments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FaExclamationTriangle className="text-4xl mx-auto mb-2 text-gray-300" />
            <p>No stock adjustments yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ref</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Before</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Change</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">After</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {adjustments.map((adj, index) => (
                  <tr key={adj.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{(page - 1) * pageSize + index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-blue-600">{adj.adjustmentNumber}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(adj.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{adj.inventoryItem?.name}</td>
                    <td className="px-4 py-3 text-sm">{getReasonLabel(adj.reason)}</td>
                    <td className="px-4 py-3 text-sm">{adj.previousQuantity}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${adj.quantityChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {adj.quantityChange > 0 ? '+' : ''}{adj.quantityChange}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{adj.newQuantity}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{adj.user?.fullName || adj.user?.username}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />
    </div>
  );
}

export default StockAdjustment;
