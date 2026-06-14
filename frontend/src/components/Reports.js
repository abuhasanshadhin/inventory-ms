import React, { useState, useEffect } from 'react';
import { getReportsSummary, getProfitLossReport, getSalesReport, getPurchasesReport, getLedgerReport, getCustomerLedgerReport, getItemLedgerReport } from '../services/api';
import { FaChartLine, FaShoppingCart, FaMoneyBillWave, FaBook, FaUsers, FaBoxes, FaFilter, FaDownload } from 'react-icons/fa';
import { toast } from 'react-toastify';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import Pagination from './Pagination';
import { TableSkeleton } from './Skeleton';

const PAGE_SIZE = 20;

const TABS = [
  { key: 'summary', label: 'Overview', icon: FaChartLine },
  { key: 'profit-loss', label: 'Profit & Loss', icon: FaMoneyBillWave },
  { key: 'sales', label: 'Sales', icon: FaShoppingCart },
  { key: 'purchases', label: 'Purchases', icon: FaBoxes },
  { key: 'ledger', label: 'Ledger', icon: FaBook },
  { key: 'customer-ledger', label: 'Customer Ledger', icon: FaUsers },
  { key: 'item-ledger', label: 'Item Ledger', icon: FaBoxes },
];

function Reports({ tab: tabProp }) {
  const [activeTab, setActiveTab] = useState(tabProp || 'summary');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(new Date());

  const fmtDate = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  useEffect(() => { if (tabProp) { setActiveTab(tabProp); setPage(1); } }, [tabProp]);
  useEffect(() => { loadReport(); }, [activeTab, page, dateFrom, dateTo]);

  const loadReport = async () => {
    try {
      setLoading(true);
      setReportData(null);
      setSummary(null);
      const params = { from: fmtDate(dateFrom), to: fmtDate(dateTo), page, limit: PAGE_SIZE };

      if (activeTab === 'summary') {
        const res = await getReportsSummary();
        setSummary(res.data);
      } else if (activeTab === 'profit-loss') {
        const res = await getProfitLossReport(params);
        setReportData(res.data);
      } else if (activeTab === 'sales') {
        const res = await getSalesReport(params);
        setReportData(res.data);
        setTotalPages(res.data.totalPages);
        setTotalItems(res.data.total);
      } else if (activeTab === 'purchases') {
        const res = await getPurchasesReport(params);
        setReportData(res.data);
        setTotalPages(res.data.totalPages);
        setTotalItems(res.data.total);
      } else if (activeTab === 'ledger') {
        const res = await getLedgerReport(params);
        setReportData(res.data);
        setTotalPages(res.data.totalPages);
        setTotalItems(res.data.total);
      } else if (activeTab === 'customer-ledger') {
        const res = await getCustomerLedgerReport(params);
        setReportData(res.data);
        setTotalPages(res.data.totalPages);
        setTotalItems(res.data.total);
      } else if (activeTab === 'item-ledger') {
        const res = await getItemLedgerReport(params);
        setReportData(res.data);
        setTotalPages(res.data.totalPages);
        setTotalItems(res.data.total);
      }
    } catch (error) {
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n) => `$${Number(n || 0).toFixed(2)}`;

  const renderSummary = () => {
    if (!summary) return null;
    const cards = [
      { label: 'Total Sales', value: fmt(summary.totalSales), color: 'text-green-600', bg: 'bg-green-50' },
      { label: 'Total Purchases', value: fmt(summary.totalPurchases), color: 'text-blue-600', bg: 'bg-blue-50' },
      { label: 'Estimated Profit', value: fmt(summary.estimatedProfit), color: summary.estimatedProfit >= 0 ? 'text-emerald-600' : 'text-red-600', bg: summary.estimatedProfit >= 0 ? 'bg-emerald-50' : 'bg-red-50' },
      { label: '30-Day Sales', value: fmt(summary.last30DaysSales), color: 'text-purple-600', bg: 'bg-purple-50' },
      { label: '30-Day Purchases', value: fmt(summary.last30DaysPurchases), color: 'text-orange-600', bg: 'bg-orange-50' },
      { label: 'Products', value: summary.totalProducts, color: 'text-gray-600', bg: 'bg-gray-50' },
    ];
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c, i) => (
          <div key={i} className={`card ${c.bg} border-0`}>
            <p className="text-sm text-gray-500 mb-1">{c.label}</p>
            <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>
    );
  };

  const renderProfitLoss = () => {
    if (!reportData?.summary) return null;
    const { summary: s, monthly } = reportData;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="card bg-green-50 border-0"><p className="text-sm text-gray-500">Total Sales</p><p className="text-xl font-bold text-green-600">{fmt(s.totalSales)}</p></div>
          <div className="card bg-blue-50 border-0"><p className="text-sm text-gray-500">Total Cost</p><p className="text-xl font-bold text-blue-600">{fmt(s.totalCost)}</p></div>
          <div className="card bg-emerald-50 border-0"><p className="text-sm text-gray-500">Gross Profit</p><p className="text-xl font-bold text-emerald-600">{fmt(s.grossProfit)}</p></div>
          <div className="card bg-purple-50 border-0"><p className="text-sm text-gray-500">Margin</p><p className="text-xl font-bold text-purple-600">{s.margin}%</p></div>
        </div>
        {monthly?.length > 0 && (
          <div className="card">
            <h3 className="font-semibold mb-3">Monthly Breakdown</h3>
            <table className="min-w-full">
              <thead><tr className="border-b">
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Month</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Sales</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Purchases</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Profit</th>
              </tr></thead>
              <tbody>{monthly.map((m) => (
                <tr key={m.month} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2 text-sm font-medium">{m.month}</td>
                  <td className="px-4 py-2 text-sm text-right text-green-600">{fmt(m.sales)}</td>
                  <td className="px-4 py-2 text-sm text-right text-blue-600">{fmt(m.purchases)}</td>
                  <td className={`px-4 py-2 text-sm text-right font-medium ${m.profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(m.profit)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  const renderTable = (columns, data) => (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="table-header"><tr>
            {columns.map((c, i) => <th key={i} className={`px-4 py-3 text-xs font-semibold text-gray-500 uppercase ${c.align === 'right' ? 'text-right' : 'text-left'}`}>{c.label}</th>)}
          </tr></thead>
          <tbody>{data?.map((row, i) => (
            <tr key={i} className="table-row">
              {columns.map((c, j) => <td key={j} className={`px-4 py-3 text-sm ${c.align === 'right' ? 'text-right' : ''} ${c.className || 'text-gray-600'}`}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />}
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Business analytics and financial reports</p>
        </div>
      </div>

      {/* Date Filters */}
      {activeTab !== 'summary' && (
        <div className="flex items-center gap-3 mb-4">
          <FaFilter className="text-gray-400 text-sm" />
          <label className="text-sm text-gray-500">From:</label>
          <DatePicker
            selected={dateFrom}
            onChange={(date) => { setDateFrom(date); setPage(1); }}
            selectsStart
            startDate={dateFrom}
            endDate={dateTo}
            dateFormat="MMM dd, yyyy"
            className="input-field w-auto text-sm py-1"
            wrapperClassName="inline-block"
          />
          <label className="text-sm text-gray-500">To:</label>
          <DatePicker
            selected={dateTo}
            onChange={(date) => { setDateTo(date); setPage(1); }}
            selectsEnd
            startDate={dateFrom}
            endDate={dateTo}
            minDate={dateFrom}
            dateFormat="MMM dd, yyyy"
            className="input-field w-auto text-sm py-1"
            wrapperClassName="inline-block"
          />
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
        <>
          {activeTab === 'summary' && renderSummary()}
          {activeTab === 'profit-loss' && renderProfitLoss()}
          {activeTab === 'sales' && reportData && renderTable([
            { key: 'invoiceNumber', label: 'Invoice', render: (r) => <span className="font-semibold text-brand-600">{r.invoiceNumber}</span> },
            { key: 'createdAt', label: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString() },
            { key: 'customer', label: 'Customer', render: (r) => r.customer?.name || 'Walk-in' },
            { key: 'totalAmount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold">{fmt(r.totalAmount)}</span> },
            { key: 'profit', label: 'Profit', align: 'right', render: (r) => <span className={`font-medium ${Number(r.profit) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(r.profit)}</span> },
            { key: 'status', label: 'Status', render: (r) => <span className="badge badge-neutral">{r.status}</span> },
          ], reportData.data)}
          {activeTab === 'purchases' && reportData && renderTable([
            { key: 'orderNumber', label: 'Order #', render: (r) => <span className="font-semibold text-blue-600">{r.orderNumber}</span> },
            { key: 'createdAt', label: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString() },
            { key: 'totalAmount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold">{fmt(r.totalAmount)}</span> },
            { key: 'status', label: 'Status', render: (r) => <span className="badge badge-neutral">{r.status}</span> },
          ], reportData.data)}
          {activeTab === 'ledger' && reportData && renderTable([
            { key: 'date', label: 'Date', render: (r) => new Date(r.date).toLocaleDateString() },
            { key: 'type', label: 'Type', render: (r) => <span className={`badge ${r.type === 'SALE' ? 'badge-success' : 'badge-info'}`}>{r.type}</span> },
            { key: 'reference', label: 'Reference' },
            { key: 'description', label: 'Description' },
            { key: 'debit', label: 'Debit', align: 'right', render: (r) => r.debit > 0 ? <span className="text-green-600">{fmt(r.debit)}</span> : '—' },
            { key: 'credit', label: 'Credit', align: 'right', render: (r) => r.credit > 0 ? <span className="text-red-600">{fmt(r.credit)}</span> : '—' },
            { key: 'balance', label: 'Balance', align: 'right', render: (r) => <span className="font-medium">{fmt(r.balance)}</span> },
          ], reportData.data)}
          {activeTab === 'customer-ledger' && reportData && renderTable([
            { key: 'invoiceNumber', label: 'Invoice', render: (r) => <span className="font-semibold text-brand-600">{r.invoiceNumber}</span> },
            { key: 'createdAt', label: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString() },
            { key: 'customer', label: 'Customer', render: (r) => r.customer?.name || 'Walk-in' },
            { key: 'totalAmount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold">{fmt(r.totalAmount)}</span> },
            { key: 'status', label: 'Status', render: (r) => <span className="badge badge-neutral">{r.status}</span> },
          ], reportData.data)}
          {activeTab === 'item-ledger' && reportData && renderTable([
            { key: 'date', label: 'Date', render: (r) => new Date(r.date).toLocaleDateString() },
            { key: 'type', label: 'Type', render: (r) => <span className={`badge ${r.type === 'SALE' ? 'badge-success' : 'badge-info'}`}>{r.type}</span> },
            { key: 'productName', label: 'Product' },
            { key: 'quantity', label: 'Qty', align: 'right' },
            { key: 'unitPrice', label: 'Unit Price', align: 'right', render: (r) => fmt(r.unitPrice) },
            { key: 'total', label: 'Total', align: 'right', render: (r) => <span className="font-semibold">{fmt(r.total)}</span> },
          ], reportData.data)}
        </>
      )}
    </div>
  );
}

export default Reports;
