import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPurchases, updatePurchaseStatus } from '../services/api';
import { FaPlus, FaEye, FaTruck, FaCheckCircle, FaClock, FaTimesCircle, FaArrowDown } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useSocket } from '../contexts/SocketContext';
import Pagination from './Pagination';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function PurchaseList() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const { on } = useSocket();

  useEffect(() => { loadPurchases(); }, [page, pageSize]);

  // Real-time updates
  useEffect(() => {
    if (!on) return;
    const u = on('purchase:created', () => loadPurchases());
    return () => { u?.(); };
  }, [on]);

  const loadPurchases = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const res = await getPurchases({ page: p, limit });
      setPurchases(res.data.data);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.total);
    } catch (error) {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await updatePurchaseStatus(id, status);
      toast.success(`Order status updated to ${status}`);
      loadPurchases();
      if (selectedPurchase?.id === id) {
        setSelectedPurchase({ ...selectedPurchase, status });
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <FaClock />, label: 'Pending' },
      confirmed: { color: 'bg-blue-100 text-blue-800', icon: <FaCheckCircle />, label: 'Confirmed' },
      shipped: { color: 'bg-purple-100 text-purple-800', icon: <FaTruck />, label: 'In Transit' },
      delivered: { color: 'bg-green-100 text-green-800', icon: <FaCheckCircle />, label: 'Received' },
      cancelled: { color: 'bg-red-100 text-red-800', icon: <FaTimesCircle />, label: 'Cancelled' },
    };
    return statusConfig[status] || statusConfig.pending;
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
          <table className="min-w-full">
            <thead className="table-header"><tr>{[1, 2, 3, 4, 5, 6, 7].map(i => <th key={i} className="px-5 py-3"><div className="h-3 w-16 bg-gray-200 rounded animate-pulse" /></th>)}</tr></thead>
            <tbody>{[1, 2, 3, 4, 5].map(i => <tr key={i} className="table-row">{[1, 2, 3, 4, 5, 6, 7].map(j => <td key={j} className="px-5 py-3.5"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse" /></td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-gray-500">Stock purchases from vendors/suppliers</p>
        </div>
        <Link to="/purchases/new" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition">
          <FaPlus className="mr-2" /> New Purchase
        </Link>
      </div>

      {purchases.length === 0 ? (
        <div className="card text-center py-12">
          <FaTruck className="text-5xl text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-600 mb-2">No Purchase Orders</h2>
          <p className="text-gray-500 mb-4">Start by purchasing stock from your vendors</p>
          <Link to="/purchases/new" className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">
            <FaPlus className="mr-2" /> Create Purchase Order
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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Purchase List */}
            <div className="lg:col-span-2">
              <div className="card">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase sticky-col-left">#</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Added</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Cost</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase sticky-col-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {purchases.map((purchase, index) => {
                        const statusBadge = getStatusBadge(purchase.status);
                        const totalQty = purchase.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
                        return (
                          <tr
                            key={purchase.id}
                            className={`hover:bg-gray-50 cursor-pointer ${selectedPurchase?.id === purchase.id ? 'bg-blue-50' : ''}`}
                            onClick={() => setSelectedPurchase(purchase)}
                          >
                            <td className="px-4 py-3 text-sm text-gray-500 sticky-col-left">{(page - 1) * pageSize + index + 1}</td>
                            <td className="px-4 py-3 font-medium text-blue-600">{purchase.orderNumber}</td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {new Date(purchase.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-sm">{purchase.items?.length || 0} products</td>
                            <td className="px-4 py-3">
                              <span className="flex items-center text-green-600 font-medium">
                                <FaArrowDown className="mr-1" /> +{totalQty} units
                              </span>
                            </td>
                            <td className="px-4 py-3 font-medium">${Number(purchase.totalAmount).toFixed(2)}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}>
                                {statusBadge.icon}
                                <span className="ml-1">{statusBadge.label}</span>
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center sticky-col-right">
                              <button className="text-blue-600 hover:text-blue-900">
                                <FaEye />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Order Details */}
            <div>
              {selectedPurchase ? (
                <div className="card sticky top-6">
                  <h2 className="text-xl font-semibold mb-4">Purchase Details</h2>

                  <div className="space-y-3 mb-4">
                    <div>
                      <p className="text-sm text-gray-500">Order Number</p>
                      <p className="font-medium">{selectedPurchase.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Date</p>
                      <p className="font-medium">{new Date(selectedPurchase.createdAt).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Status</p>
                      <select
                        value={selectedPurchase.status}
                        onChange={(e) => handleStatusUpdate(selectedPurchase.id, e.target.value)}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="shipped">In Transit</option>
                        <option value="delivered">Received</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div className="border-t pt-4 mb-4">
                    <h3 className="font-medium mb-2">Items Purchased</h3>
                    <div className="space-y-3">
                      {selectedPurchase.items?.map(item => (
                        <div key={item.id} className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex justify-between">
                            <p className="font-medium">{item.inventoryItem?.name}</p>
                            <p className="font-medium">${Number(item.totalPrice).toFixed(2)}</p>
                          </div>
                          <div className="flex justify-between text-sm text-gray-500 mt-1">
                            <span>{item.quantity} x ${Number(item.unitPrice).toFixed(2)}</span>
                            <span className="text-green-600">+{item.quantity} added to stock</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Cost</span>
                      <span>${Number(selectedPurchase.totalAmount).toFixed(2)}</span>
                    </div>
                  </div>

                  {selectedPurchase.notes && (
                    <div className="border-t pt-4 mt-4">
                      <p className="text-sm text-gray-500">Notes</p>
                      <p className="text-sm">{selectedPurchase.notes}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="card text-center py-8">
                  <FaEye className="text-4xl text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">Select an order to view details</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />
    </div>
  );
}

export default PurchaseList;
