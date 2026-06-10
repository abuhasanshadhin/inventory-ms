import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSales, updateSaleStatus } from '../services/api';
import { FaPlus, FaEye, FaMoneyBillWave, FaCheckCircle, FaClock, FaTimesCircle, FaUndo } from 'react-icons/fa';
import { toast } from 'react-toastify';

function SalesList() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);

  useEffect(() => {
    loadSales();
  }, []);

  const loadSales = async () => {
    try {
      setLoading(true);
      const res = await getSales();
      setSales(res.data);
    } catch (error) {
      toast.error('Failed to load sales');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    if (status === 'refunded') {
      if (!window.confirm('This will return items to stock. Continue?')) return;
    }
    try {
      await updateSaleStatus(id, status);
      toast.success(`Sale ${status}`);
      loadSales();
      if (selectedSale?.id === id) {
        setSelectedSale({ ...selectedSale, status });
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      completed: { color: 'bg-green-100 text-green-800', icon: <FaCheckCircle />, label: 'Completed' },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <FaClock />, label: 'Pending' },
      refunded: { color: 'bg-orange-100 text-orange-800', icon: <FaUndo />, label: 'Refunded' },
      cancelled: { color: 'bg-red-100 text-red-800', icon: <FaTimesCircle />, label: 'Cancelled' },
    };
    return config[status] || config.pending;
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
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-500">Product sales to customers</p>
        </div>
        <Link to="/sales/new" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition">
          <FaPlus className="mr-2" /> New Sale
        </Link>
      </div>

      {sales.length === 0 ? (
        <div className="card text-center py-12">
          <FaMoneyBillWave className="text-5xl text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-600 mb-2">No Sales Yet</h2>
          <p className="text-gray-500 mb-4">Start selling products from your inventory</p>
          <Link to="/sales/new" className="inline-flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition">
            <FaPlus className="mr-2" /> Make a Sale
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales List */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profit</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {sales.map(sale => {
                      const statusBadge = getStatusBadge(sale.status);
                      return (
                        <tr
                          key={sale.id}
                          className={`hover:bg-gray-50 cursor-pointer ${selectedSale?.id === sale.id ? 'bg-blue-50' : ''}`}
                          onClick={() => setSelectedSale(sale)}
                        >
                          <td className="px-4 py-3 font-medium text-blue-600">{sale.invoiceNumber}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">
                            {new Date(sale.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm">{sale.customer?.name || 'Walk-in'}</td>
                          <td className="px-4 py-3 text-sm">{sale.items?.length || 0} items</td>
                          <td className="px-4 py-3 font-medium">${Number(sale.totalAmount).toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <span className={Number(sale.profit) >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              ${Number(sale.profit || 0).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}>
                              {statusBadge.icon}
                              <span className="ml-1">{statusBadge.label}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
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

          {/* Sale Details */}
          <div>
            {selectedSale ? (
              <div className="card sticky top-6">
                <h2 className="text-xl font-semibold mb-4">Sale Details</h2>

                <div className="space-y-3 mb-4">
                  <div>
                    <p className="text-sm text-gray-500">Invoice</p>
                    <p className="font-medium">{selectedSale.invoiceNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Date</p>
                    <p className="font-medium">{new Date(selectedSale.createdAt).toLocaleString()}</p>
                  </div>
                  {selectedSale.customer && (
                    <div>
                      <p className="text-sm text-gray-500">Customer</p>
                      <p className="font-medium">{selectedSale.customer.name}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <select
                      value={selectedSale.status}
                      onChange={(e) => handleStatusUpdate(selectedSale.id, e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="completed">Completed</option>
                      <option value="pending">Pending</option>
                      <option value="refunded">Refunded</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="border-t pt-4 mb-4">
                  <h3 className="font-medium mb-2">Items Sold</h3>
                  <div className="space-y-2">
                    {selectedSale.items?.map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <div>
                          <p className="font-medium">{item.inventoryItem?.name}</p>
                          <p className="text-gray-500">{item.quantity} x ${Number(item.unitPrice).toFixed(2)}</p>
                          <p className="text-xs text-gray-400">Cost: ${Number(item.costPrice || 0).toFixed(2)}/unit</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">${Number(item.totalPrice).toFixed(2)}</p>
                          <p className={`text-xs ${Number(item.profit || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            Profit: ${Number(item.profit || 0).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>${Number(selectedSale.subtotal).toFixed(2)}</span>
                  </div>
                  {Number(selectedSale.discount) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-${Number(selectedSale.discount).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(selectedSale.tax) > 0 && (
                    <div className="flex justify-between">
                      <span>Tax</span>
                      <span>${Number(selectedSale.tax).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total</span>
                    <span>${Number(selectedSale.totalAmount).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-green-600 font-bold">
                    <span>Total Profit</span>
                    <span>${Number(selectedSale.profit || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Paid ({selectedSale.paymentMethod})</span>
                    <span>${Number(selectedSale.amountPaid).toFixed(2)}</span>
                  </div>
                  {Number(selectedSale.changeAmount) > 0 && (
                    <div className="flex justify-between text-green-600 font-bold">
                      <span>Change Given</span>
                      <span>${Number(selectedSale.changeAmount).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="card text-center py-8">
                <FaEye className="text-4xl text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">Select a sale to view details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesList;
