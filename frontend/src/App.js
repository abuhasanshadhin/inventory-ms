import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import InventoryList from './components/InventoryList';
import InventoryForm from './components/InventoryForm';
import CategoryList from './components/CategoryList';
import SupplierList from './components/SupplierList';
import PurchaseList from './components/PurchaseList';
import PurchaseForm from './components/PurchaseForm';
import SalesList from './components/SalesList';
import SalesForm from './components/SalesForm';
import CustomerList from './components/CustomerList';
import StockAdjustment from './components/StockAdjustment';
import SuperAdmin from './components/SuperAdmin';
import TeamManagement from './components/TeamManagement';import BarcodePrinter from './components/BarcodePrinter';import { FaBoxes, FaTags, FaTruck, FaChartBar, FaSignOutAlt, FaUsers, FaShoppingCart, FaMoneyBillWave, FaSlidersH, FaCrown, FaCog, FaChevronLeft, FaChevronRight, FaBarcode } from 'react-icons/fa';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" />;
  return children;
}

function Sidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { to: '/', icon: <FaChartBar />, label: 'Dashboard' },
    { to: '/inventory', icon: <FaBoxes />, label: 'Inventory' },
    { to: '/sales', icon: <FaMoneyBillWave />, label: 'Sales' },
    { to: '/purchases', icon: <FaShoppingCart />, label: 'Purchases' },
    { to: '/barcodes', icon: <FaBarcode />, label: 'Barcodes' },
    { to: '/stock-adjustments', icon: <FaSlidersH />, label: 'Adjustments' },
    { to: '/customers', icon: <FaUsers />, label: 'Customers' },
    { to: '/categories', icon: <FaTags />, label: 'Categories' },
    { to: '/suppliers', icon: <FaTruck />, label: 'Suppliers' },
  ];

  const bottomItems = [{ to: '/team', icon: <FaCog />, label: 'Settings' }];
  if (user?.isSuperAdmin) bottomItems.unshift({ to: '/super-admin', icon: <FaCrown />, label: 'Super Admin' });

  const NavItem = ({ item }) => {
    const isActive = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
    return (
      <Link to={item.to} className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-teal-600 text-white shadow-lg shadow-teal-500/30' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
        <span className={`text-lg flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-teal-600'}`}>{item.icon}</span>
        <span className={`truncate ${collapsed ? 'hidden' : ''}`}>{item.label}</span>
        {collapsed && <span className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">{item.label}</span>}
      </Link>
    );
  };

  return (
    <aside className={`fixed left-0 top-0 h-full bg-white border-r border-gray-100 z-40 transition-all duration-300 flex flex-col ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      <div className={`flex items-center h-16 px-4 ${collapsed ? 'justify-center' : ''}`}>
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/30">
            <FaBoxes className="text-white text-sm" />
          </div>
          {!collapsed && <span className="text-lg font-bold text-gray-900">InventoryMS</span>}
        </Link>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
        {navItems.map((item) => <NavItem key={item.to} item={item} />)}
      </nav>
      <div className="px-3 py-4 space-y-1 border-t border-gray-100">
        {bottomItems.map((item) => <NavItem key={item.to} item={item} />)}
        {!collapsed && (
          <div className="mt-3 px-3 py-2.5 rounded-xl bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-full flex items-center justify-center text-white text-xs font-bold">{(user?.fullName || user?.email || 'U')[0].toUpperCase()}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{user?.fullName || 'User'}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="w-full flex items-center justify-center p-2 rounded-xl hover:bg-gray-100 transition text-gray-400 hover:text-gray-600">
          {collapsed ? <FaChevronRight /> : <FaChevronLeft />}
        </button>
      </div>
    </aside>
  );
}

function Header() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg border-b border-gray-100">
      <div className="flex items-center justify-end h-16 px-6">
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600">
            <div className="w-8 h-8 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-full flex items-center justify-center text-white text-xs font-bold">{(user?.fullName || user?.email || 'U')[0].toUpperCase()}</div>
            <span className="font-medium">{user?.fullName || user?.email}</span>
          </div>
          <button onClick={logout} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition">
            <FaSignOutAlt /><span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className={`transition-all duration-300 ${collapsed ? 'ml-[72px]' : 'ml-64'}`}>
        <Header />
        <main className="p-6 fade-in">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/inventory" element={<InventoryList />} />
            <Route path="/inventory/new" element={<InventoryForm />} />
            <Route path="/inventory/edit/:id" element={<InventoryForm />} />
            <Route path="/purchases" element={<PurchaseList />} />
            <Route path="/purchases/new" element={<PurchaseForm />} />
            <Route path="/sales" element={<SalesList />} />
            <Route path="/sales/new" element={<SalesForm />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/barcodes" element={<BarcodePrinter />} />
            <Route path="/stock-adjustments" element={<StockAdjustment />} />
            <Route path="/categories" element={<CategoryList />} />
            <Route path="/suppliers" element={<SupplierList />} />
            <Route path="/team" element={<TeamManagement />} />
            <Route path="/super-admin" element={<SuperAdmin />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
          <Route path="/*" element={<ProtectedRoute><AppLayout /></ProtectedRoute>} />
        </Routes>
        <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      </Router>
    </AuthProvider>
  );
}

export default App;
