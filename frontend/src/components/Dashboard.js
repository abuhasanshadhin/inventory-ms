import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getInventoryStats, getLowStockItems, getInventoryItems, getPurchaseStats, getSaleStats } from '../services/api';
import { FaBoxes, FaDollarSign, FaExclamationTriangle, FaArrowRight, FaMoneyBillWave } from 'react-icons/fa';
import { toast } from 'react-toastify';

function Dashboard() {
  const [stats, setStats] = useState({ totalItems: 0, totalValue: 0, lowStockCount: 0 });
  const [purchaseStats, setPurchaseStats] = useState({ totalPurchases: 0, totalSpent: 0 });
  const [saleStats, setSaleStats] = useState({ totalSales: 0, totalRevenue: 0, totalProfit: 0, todaySales: 0, todayRevenue: 0, todayProfit: 0 });
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, lowStockRes, itemsRes, purchaseStatsRes, saleStatsRes] = await Promise.all([
        getInventoryStats(),
        getLowStockItems(),
        getInventoryItems(),
        getPurchaseStats(),
        getSaleStats(),
      ]);
      setStats(statsRes.data);
      setLowStockItems(lowStockRes.data);
      setRecentItems(itemsRes.data.slice(0, 5));
      setPurchaseStats(purchaseStatsRes.data);
      setSaleStats(saleStatsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error(error);
    } finally {
      setLoading(false);
    }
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
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Items</p>
              <p className="text-3xl font-bold">{stats.totalItems}</p>
            </div>
            <FaBoxes className="text-4xl text-blue-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Today's Sales</p>
              <p className="text-3xl font-bold">${saleStats.todayRevenue.toFixed(2)}</p>
              <p className="text-green-200 text-xs">{saleStats.todaySales} orders • ${saleStats.todayProfit.toFixed(2)} profit</p>
            </div>
            <FaMoneyBillWave className="text-4xl text-green-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Total Revenue</p>
              <p className="text-3xl font-bold">${saleStats.totalRevenue.toFixed(2)}</p>
              <p className="text-purple-200 text-xs">{saleStats.totalSales} sales • ${saleStats.totalProfit.toFixed(2)} profit</p>
            </div>
            <FaDollarSign className="text-4xl text-purple-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm">Low Stock Alerts</p>
              <p className="text-3xl font-bold">{stats.lowStockCount}</p>
            </div>
            <FaExclamationTriangle className="text-4xl text-yellow-200" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Items */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Low Stock Items</h2>
            <Link to="/inventory" className="text-blue-600 hover:text-blue-800 flex items-center text-sm">
              View All <FaArrowRight className="ml-1" />
            </Link>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No low stock items</p>
          ) : (
            <div className="space-y-3">
              {lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-500">SKU: {item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-red-600 font-bold">{item.quantity} units</p>
                    <p className="text-xs text-gray-500">Reorder at: {item.reorderLevel}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Items */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Recent Items</h2>
            <Link to="/inventory" className="text-blue-600 hover:text-blue-800 flex items-center text-sm">
              View All <FaArrowRight className="ml-1" />
            </Link>
          </div>
          {recentItems.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No items yet</p>
          ) : (
            <div className="space-y-3">
              {recentItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      {item.category?.name || 'No category'} • {item.supplier?.name || 'No supplier'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-800">${Number(item.price).toFixed(2)}</p>
                    <p className="text-sm text-gray-500">{item.quantity} units</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 card">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Link to="/sales/new" className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition text-center">
            New Sale
          </Link>
          <Link to="/purchases/new" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition text-center">
            New Purchase
          </Link>
          <Link to="/inventory/new" className="btn-primary text-center py-3">
            Add Item
          </Link>
          <Link to="/categories" className="btn-secondary text-center py-3">
            Categories
          </Link>
          <Link to="/suppliers" className="btn-secondary text-center py-3">
            Suppliers
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
