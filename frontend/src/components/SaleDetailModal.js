import React, { useState } from 'react';
import { FaTimes, FaPrint, FaCheckCircle, FaClock, FaUndo, FaTimesCircle } from 'react-icons/fa';
import { useConfirm } from './ConfirmDialog';

function SaleDetailModal({ sale, onClose, onPrint, onStatusUpdate }) {
    const confirm = useConfirm();
    const [status, setStatus] = useState(sale.status);

    const getStatusBadge = (s) => {
        const config = {
            completed: { color: 'badge-success', icon: <FaCheckCircle className="text-xs" />, label: 'Completed' },
            pending: { color: 'badge-warning', icon: <FaClock className="text-xs" />, label: 'Pending' },
            refunded: { color: 'badge-neutral', icon: <FaUndo className="text-xs" />, label: 'Refunded' },
            cancelled: { color: 'badge-danger', icon: <FaTimesCircle className="text-xs" />, label: 'Cancelled' },
        };
        return config[s] || config.pending;
    };

    const handleStatusChange = async (newStatus) => {
        if (newStatus === 'refunded') {
            if (!await confirm({ message: 'This will return items to stock. Continue?', variant: 'warning', title: 'Refund Sale' })) return;
        }
        setStatus(newStatus);
        onStatusUpdate(sale.id, newStatus);
    };

    const badge = getStatusBadge(status);

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">{sale.invoiceNumber}</h2>
                        <p className="text-xs text-gray-400 mt-0.5">{new Date(sale.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => onPrint(sale)} className="btn-primary !py-1.5 !px-3 !text-xs">
                            <FaPrint /> Print Invoice
                        </button>
                        <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition">
                            <FaTimes />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                    {/* Customer & Status */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-xl p-4">
                            <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Customer</p>
                            <p className="font-semibold text-gray-900">{sale.customer?.name || 'Walk-in Customer'}</p>
                            {sale.customer?.email && <p className="text-xs text-gray-500">{sale.customer.email}</p>}
                            {sale.customer?.phone && <p className="text-xs text-gray-500">{sale.customer.phone}</p>}
                        </div>
                        <div className="bg-gray-50 rounded-xl p-4">
                            <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Status</p>
                            <select
                                value={status}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                className="input-field !py-1.5 mt-1"
                            >
                                <option value="completed">Completed</option>
                                <option value="pending">Pending</option>
                                <option value="refunded">Refunded</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">Served by: {sale.user?.fullName || 'Staff'}</p>
                        </div>
                    </div>

                    {/* Items */}
                    <div>
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Items Sold</h3>
                        <div className="bg-gray-50 rounded-xl overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200">
                                        <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Item</th>
                                        <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500">Qty</th>
                                        <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Unit Price</th>
                                        <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Total</th>
                                        <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Profit</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sale.items?.map(item => (
                                        <tr key={item.id} className="border-b border-gray-100 last:border-0">
                                            <td className="px-4 py-2.5">
                                                <p className="text-sm font-medium text-gray-900">{item.inventoryItem?.name || 'Item'}</p>
                                                <p className="text-xs text-gray-400">{item.quantity} × ${Number(item.unitPrice).toFixed(2)}</p>
                                            </td>
                                            <td className="px-4 py-2.5 text-sm text-center">{item.quantity}</td>
                                            <td className="px-4 py-2.5 text-sm text-right">${Number(item.unitPrice).toFixed(2)}</td>
                                            <td className="px-4 py-2.5 text-sm text-right font-medium">${Number(item.totalPrice).toFixed(2)}</td>
                                            <td className={`px-4 py-2.5 text-sm text-right font-medium ${Number(item.profit || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                ${Number(item.profit || 0).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end">
                        <div className="w-72 space-y-1.5">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Subtotal</span>
                                <span className="font-medium">${Number(sale.subtotal || 0).toFixed(2)}</span>
                            </div>
                            {Number(sale.discount) > 0 && (
                                <div className="flex justify-between text-sm text-emerald-600">
                                    <span>Discount</span>
                                    <span>-${Number(sale.discount).toFixed(2)}</span>
                                </div>
                            )}
                            {Number(sale.tax) > 0 && (
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>Tax</span>
                                    <span>${Number(sale.tax).toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between py-3 px-4 rounded-lg text-white font-bold text-lg bg-brand-600 mt-2">
                                <span>Total</span>
                                <span>${Number(sale.totalAmount).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm text-emerald-600 font-bold pt-1">
                                <span>Profit</span>
                                <span>${Number(sale.profit || 0).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-500 pt-1">
                                <span>Paid ({sale.paymentMethod || 'cash'})</span>
                                <span>${Number(sale.amountPaid || sale.totalAmount).toFixed(2)}</span>
                            </div>
                            {Number(sale.changeAmount) > 0 && (
                                <div className="flex justify-between text-sm text-emerald-600">
                                    <span>Change</span>
                                    <span>${Number(sale.changeAmount).toFixed(2)}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notes */}
                    {sale.notes && (
                        <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                            <p className="text-xs text-amber-600 font-semibold mb-1">Notes</p>
                            <p className="text-sm text-amber-700">{sale.notes}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SaleDetailModal;
