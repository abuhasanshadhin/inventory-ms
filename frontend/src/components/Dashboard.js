import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getInventoryStats, getLowStockItems, getInventoryItems, getPurchaseStats, getSaleStats } from '../services/api';
import { FaBoxes, FaDollarSign, FaExclamationTriangle, FaArrowRight, FaMoneyBillWave, FaPlus, FaShoppingCart, FaTags, FaTruck } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useSocket } from '../contexts/SocketContext';

function Dashboard() {
  const [stats, setStats] = useState({ totalItems: 0, totalValue: 0, lowStockCount: 0 });
  const [purchaseStats, setPurchaseStats] = useState({ totalPurchases: 0, totalSpent: 0 });
  const [saleStats, setSaleStats] = useState({ totalSales: 0, totalRevenue: 0, totalProfit: 0, todaySales: 0, todayRevenue: 0, todayProfit: 0 });
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { on } = useSocket();

  useEffect(() => { loadDashboardData(); }, []);

  // Real-time updates
  useEffect(() => {
    if (!on) return;
    const events = ['inventory:created', 'inventory:updated', 'inventory:deleted',
      'sale:created', 'purchase:created',
      'supplier:created', 'supplier:updated', 'supplier:deleted',
      'customer:created', 'customer:updated', 'customer:deleted'];
    const unsubs = events.map(e => on(e, () => loadDashboardData()));
    return () => { unsubs.forEach(u => u?.()); };
  }, [on]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, lowStockRes, itemsRes, purchaseStatsRes, saleStatsRes] = await Promise.all([
        getInventoryStats(), getLowStockItems(), getInventoryItems(), getPurchaseStats(), getSaleStats(),
      ]);
      setStats(statsRes.data);
      setLowStockItems(lowStockRes.data);
      setRecentItems((Array.isArray(itemsRes.data) ? itemsRes.data : itemsRes.data?.data || []).slice(0, 5));
      setPurchaseStats(purchaseStatsRes.data);
      setSaleStats(saleStatsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Items', value: stats.totalItems, icon: <FaBoxes />, color: 'bg-indigo-50 text-indigo-600', iconBg: 'bg-indigo-100' },
    { label: "Today's Sales", value: `$${saleStats.todayRevenue.toFixed(2)}`, sub: `${saleStats.todaySales} orders`, icon: <FaMoneyBillWave />, color: 'bg-emerald-50 text-emerald-600', iconBg: 'bg-emerald-100' },
    { label: 'Total Revenue', value: `$${saleStats.totalRevenue.toFixed(2)}`, sub: `${saleStats.totalSales} sales`, icon: <FaDollarSign />, color: 'bg-violet-50 text-violet-600', iconBg: 'bg-violet-100' },
    { label: 'Low Stock', value: stats.lowStockCount, icon: <FaExclamationTriangle />, color: stats.lowStockCount > 0 ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-400', iconBg: stats.lowStockCount > 0 ? 'bg-red-100' : 'bg-gray-100' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your inventory and sales</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="stat-label">{card.label}</p>
                <p className="stat-value mt-1">{card.value}</p>
                {card.sub && <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>}
              </div>
              <div className={`stat-icon ${card.iconBg} ${card.color}`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Low Stock */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Low Stock Alerts</h2>
            <Link to="/inventory" className="text-brand-600 hover:text-brand-700 text-xs font-medium flex items-center gap-1">
              View all <FaArrowRight className="text-[10px]" />
            </Link>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mx-auto mb-2">
                <FaBoxes className="text-emerald-400" />
              </div>
              <p className="text-sm text-gray-400">All stock levels are healthy</p>
            </div>
          ) : (
            <div className="space-y-2">
              {lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-red-50/50 border border-red-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center">
                      <FaBoxes className="text-red-500 text-xs" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-400 inline-block whitespace-nowrap">{item.sku}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-600">{item.quantity}</p>
                    <p className="text-[11px] text-gray-400">min {item.reorderLevel}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Items */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Recent Items</h2>
            <Link to="/inventory" className="text-brand-600 hover:text-brand-700 text-xs font-medium flex items-center gap-1">
              View all <FaArrowRight className="text-[10px]" />
            </Link>
          </div>
          {recentItems.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <FaBoxes className="text-gray-300" />
              </div>
              <p className="text-sm text-gray-400">No items yet</p>
              <Link to="/inventory/new" className="text-brand-600 hover:text-brand-700 text-xs font-medium mt-1 inline-block">
                Add your first item
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-brand-50 rounded-lg flex items-center justify-center">
                      <FaBoxes className="text-brand-500 text-xs" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.category?.name || 'No category'} · {item.supplier?.name || 'No supplier'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">${Number(item.price).toFixed(2)}</p>
                    <p className="text-xs text-gray-400">{item.quantity} units</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/inventory/new', label: 'Add Item', icon: <FaPlus />, color: 'bg-brand-600 hover:bg-brand-700 text-white' },
            { to: '/sales/new', label: 'New Sale', icon: <FaMoneyBillWave />, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
            { to: '/purchases/new', label: 'New Purchase', icon: <FaShoppingCart />, color: 'bg-violet-600 hover:bg-violet-700 text-white' },
            { to: '/categories', label: 'Categories', icon: <FaTags />, color: 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-200' },
          ].map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium text-sm transition-all duration-150 active:scale-[0.98] ${action.color}`}
            >
              {action.icon}
              {action.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
