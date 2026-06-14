import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getSales, updateSaleStatus, getOrganization } from '../services/api';
import { FaPlus, FaEye, FaPrint, FaMoneyBillWave, FaCheckCircle, FaClock, FaTimesCircle, FaUndo } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import InvoicePrint from './InvoicePrint';
import SaleDetailModal from './SaleDetailModal';
import Pagination from './Pagination';
import { TableSkeleton } from './Skeleton';

const DEFAULT_PAGE_SIZE = 10;
const PAGE_OPTIONS = [10, 20, 50, 100];

function SalesList() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedSale, setSelectedSale] = useState(null);
  const [printSale, setPrintSale] = useState(null);
  const [organization, setOrganization] = useState(null);
  const { user } = useAuth();
  const { on } = useSocket();

  const loadData = useCallback(async (p = page) => {
    try {
      setLoading(true);
      const [salesRes, orgRes] = await Promise.all([
        getSales({ page: p, limit: pageSize }),
        user?.organizationId ? getOrganization(user.organizationId) : Promise.resolve(null),
      ]);
      // Backend returns { data, total, page, totalPages }
      const result = salesRes.data;
      setSales(Array.isArray(result) ? result : result.data || []);
      setTotalPages(Array.isArray(result) ? 1 : result.totalPages || 1);
      setTotalItems(Array.isArray(result) ? result.length : result.total || 0);
      if (orgRes?.data) setOrganization(orgRes.data);
    } catch (error) {
      toast.error('Failed to load sales');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, user]);

  useEffect(() => { loadData(); }, [loadData]);

  // Real-time updates
  useEffect(() => {
    if (!on) return;
    const u = on('sale:created', () => loadData());
    return () => { u?.(); };
  }, [on]);

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await updateSaleStatus(id, status);
      toast.success(`Sale ${status}`);
      loadData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      completed: { color: 'badge-success', icon: <FaCheckCircle className="text-xs" />, label: 'Completed' },
      pending: { color: 'badge-warning', icon: <FaClock className="text-xs" />, label: 'Pending' },
      refunded: { color: 'badge-neutral', icon: <FaUndo className="text-xs" />, label: 'Refunded' },
      cancelled: { color: 'badge-danger', icon: <FaTimesCircle className="text-xs" />, label: 'Cancelled' },
    };
    return config[status] || config.pending;
  };

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-8 w-32 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-4 w-40 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
        <TableSkeleton rows={10} cols={8} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Sales</h1>
          <p className="page-subtitle">{totalItems} sales transactions</p>
        </div>
        <Link to="/sales/new" className="btn-primary">
          <FaPlus className="text-xs" /> New Sale
        </Link>
      </div>

      {sales.length === 0 ? (
        <div className="card text-center py-16">
          <FaMoneyBillWave className="text-5xl text-gray-200 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-400 mb-2">No Sales Yet</h2>
          <p className="text-sm text-gray-400 mb-4">Start selling products from your inventory</p>
          <Link to="/sales/new" className="btn-primary">
            <FaPlus className="text-xs" /> Make a Sale
          </Link>
        </div>
      ) : (
        <>
          {/* Page Size Selector */}
          <div className="flex items-center gap-2 mb-4">
            <label className="text-sm text-gray-500">Rows per page:</label>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field w-auto text-sm py-1">
              {PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="table-header">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Invoice</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Customer</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Items</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Total</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Profit</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale, index) => {
                  const badge = getStatusBadge(sale.status);
                  return (
                    <tr key={sale.id} className="table-row">
                      <td className="px-5 py-3.5 text-sm text-gray-500">{(page - 1) * pageSize + index + 1}</td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-semibold text-brand-600">{sale.invoiceNumber}</span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-500">
                        {new Date(sale.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-700">{sale.customer?.name || 'Walk-in'}</td>
                      <td className="px-5 py-3.5 text-sm text-center text-gray-600">{sale.items?.length || 0}</td>
                      <td className="px-5 py-3.5 text-sm text-right font-semibold text-gray-900">${Number(sale.totalAmount).toFixed(2)}</td>
                      <td className={`px-5 py-3.5 text-sm text-right font-medium ${Number(sale.profit) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        ${Number(sale.profit || 0).toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`badge ${badge.color} inline-flex items-center gap-1`}>
                          {badge.icon} {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setSelectedSale(sale)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="View Details">
                            <FaEye className="text-sm" />
                          </button>
                          <button onClick={() => setPrintSale(sale)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="Print Invoice">
                            <FaPrint className="text-sm" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={handlePageChange}
          />
        </div>
        </>
      )}

      {/* Detail Modal */}
      {selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          onClose={() => setSelectedSale(null)}
          onPrint={(sale) => { setSelectedSale(null); setPrintSale(sale); }}
          onStatusUpdate={handleStatusUpdate}
        />
      )}

      {/* Invoice Print Modal */}
      {printSale && (
        <InvoicePrint
          sale={printSale}
          organization={organization}
          onClose={() => setPrintSale(null)}
        />
      )}
    </div>
  );
}

export default SalesList;
