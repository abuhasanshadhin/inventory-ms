import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ConfirmProvider } from './components/ConfirmDialog';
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
import SuperAdmin from './components/SuperAdmin'; import SuperAdminDashboard from './components/SuperAdminDashboard';
import TeamManagement from './components/TeamManagement'; import BarcodePrinter from './components/BarcodePrinter'; import WarehouseList from './components/WarehouseList'; import Reports from './components/Reports'; import { SocketProvider } from './contexts/SocketContext'; import { FaBoxes, FaTags, FaTruck, FaChartBar, FaSignOutAlt, FaUsers, FaShoppingCart, FaMoneyBillWave, FaSlidersH, FaCrown, FaCog, FaChevronLeft, FaChevronRight, FaBarcode, FaBuilding, FaWarehouse, FaChartLine, FaBook } from 'react-icons/fa';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" />;
  return children;
}

function Sidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const { user } = useAuth();

  // Regular org user nav items
  const orgNavItems = [
    { to: '/', icon: <FaChartBar />, label: 'Dashboard', end: true },
    { to: '/inventory', icon: <FaBoxes />, label: 'Inventory' },
    { to: '/sales', icon: <FaMoneyBillWave />, label: 'Sales' },
    { to: '/purchases', icon: <FaShoppingCart />, label: 'Purchases' },
    { to: '/barcodes', icon: <FaBarcode />, label: 'Barcodes' },
    { to: '/stock-adjustments', icon: <FaSlidersH />, label: 'Adjustments' },
    { to: '/customers', icon: <FaUsers />, label: 'Customers' },
    { to: '/categories', icon: <FaTags />, label: 'Categories' },
    { to: '/suppliers', icon: <FaTruck />, label: 'Suppliers' },
    { to: '/warehouses', icon: <FaWarehouse />, label: 'Warehouses' },
    {
      icon: <FaChartLine />, label: 'Reports', to: '/reports',
      children: [
        { to: '/reports', icon: <FaChartLine />, label: 'Overview', end: true },
        { to: '/reports/profit-loss', icon: <FaMoneyBillWave />, label: 'Profit & Loss' },
        { to: '/reports/sales', icon: <FaShoppingCart />, label: 'Sales' },
        { to: '/reports/purchases', icon: <FaBoxes />, label: 'Purchases' },
        { to: '/reports/ledger', icon: <FaBook />, label: 'Ledger' },
        { to: '/reports/customer-ledger', icon: <FaUsers />, label: 'Customer Ledger' },
        { to: '/reports/item-ledger', icon: <FaBoxes />, label: 'Item Ledger' },
      ],
    },
  ];

  // Super admin nav items — platform management only
  const superAdminNavItems = [
    { to: '/super-admin', icon: <FaChartBar />, label: 'Dashboard', end: true },
    { to: '/super-admin/organizations', icon: <FaBuilding />, label: 'Organizations' },
    { to: '/super-admin/plans', icon: <FaCrown />, label: 'Subscription Plans' },
  ];

  const navItems = user?.isSuperAdmin ? superAdminNavItems : orgNavItems;
  const bottomItems = [{ to: '/team', icon: <FaCog />, label: 'Settings' }];

  const NavItem = ({ item }) => {
    const isParentActive = item.children && item.children.some(c => location.pathname === c.to);
    const hasChildren = !!item.children;
    const isExact = location.pathname === item.to;
    const isActive = item.end ? isExact : !hasChildren && (isExact || (item.to !== '/' && location.pathname.startsWith(item.to + '/')));
    const [open, setOpen] = useState(isParentActive);

    if (item.children) {
      return (
        <div>
          <button onClick={() => setOpen(!open)} className={`group w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${isParentActive ? 'text-brand-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`}>
            <span className={`text-[15px] flex-shrink-0 w-5 text-center ${isParentActive ? 'text-brand-600' : 'text-gray-400 group-hover:text-brand-500'}`}>{item.icon}</span>
            {!collapsed && <><span className="truncate flex-1 text-left">{item.label}</span><svg className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></>}
          </button>
          {!collapsed && open && (
            <div className="ml-5 pl-3 border-l border-gray-200 space-y-0.5 mt-0.5 mb-1">
              {item.children.map(child => {
                const childActive = child.end ? location.pathname === child.to : location.pathname.startsWith(child.to);
                return (
                  <Link key={child.to} to={child.to} className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 ${childActive ? 'bg-brand-50 text-brand-600' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'}`}>
                    <span className={`text-[12px] ${childActive ? 'text-brand-500' : 'text-gray-300'}`}>{child.icon}</span>
                    <span>{child.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <Link to={item.to} className={`group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${isActive ? 'bg-brand-600 text-white shadow-glow' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`}>
        <span className={`text-[15px] flex-shrink-0 w-5 text-center ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-brand-500'}`}>{item.icon}</span>
        {!collapsed && <span className="truncate">{item.label}</span>}
        {collapsed && (
          <span className="absolute left-full ml-2 px-2.5 py-1 bg-gray-900 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none shadow-lg">
            {item.label}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside className={`fixed left-0 top-0 h-full bg-white border-r border-gray-100 z-40 transition-all duration-200 flex flex-col ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}>
      {/* Logo */}
      <div className={`flex items-center h-14 px-4 border-b border-gray-100 ${collapsed ? 'justify-center' : ''}`}>
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center shadow-glow">
            <FaBoxes className="text-white text-xs" />
          </div>
          {!collapsed && <span className="text-[15px] font-bold text-gray-900 tracking-tight">InventoryMS</span>}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {navItems.map((item) => <NavItem key={item.to} item={item} />)}
      </nav>

      {/* Bottom Section */}
      <div className="px-2.5 pb-3 space-y-0.5 border-t border-gray-100 pt-3">
        {bottomItems.map((item) => <NavItem key={item.to} item={item} />)}

        {/* User Card */}
        {!collapsed && user && (
          <div className="mt-2 px-3 py-2.5 rounded-lg bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm">
                {(user.fullName || user.email || 'U')[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-gray-900 truncate">{user.fullName || 'User'}</p>
                <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors mt-1"
        >
          {collapsed ? <FaChevronRight className="text-xs" /> : <FaChevronLeft className="text-xs" />}
        </button>
      </div>
    </aside>
  );
}

function Header() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 bg-white/70 backdrop-blur-xl border-b border-gray-100">
      <div className="flex items-center justify-between h-14 px-6">
        <div />
        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
                {(user.fullName || user.email || 'U')[0].toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 leading-tight">{user.fullName || 'User'}</p>
                <p className="text-[11px] text-gray-400">{user.role === 'org_admin' ? 'Admin' : user.role}</p>
              </div>
            </div>
          )}
          <div className="w-px h-6 bg-gray-200 hidden sm:block" />
          <button
            onClick={logout}
            className="btn-ghost text-gray-400 hover:text-red-500 hover:bg-red-50"
            title="Logout"
          >
            <FaSignOutAlt className="text-sm" />
            <span className="hidden sm:inline text-sm">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();

  // Super admin should always land on /super-admin
  if (user?.isSuperAdmin && window.location.pathname === '/') {
    window.location.href = '/super-admin';
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className={`transition-all duration-200 ${collapsed ? 'ml-[68px]' : 'ml-[240px]'}`}>
        <Header />
        <main className="p-6 fade-in">
          <Routes>
            {/* Org user routes */}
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
            <Route path="/warehouses" element={<WarehouseList />} />
            <Route path="/reports" element={<Reports tab="summary" />} />
            <Route path="/reports/profit-loss" element={<Reports tab="profit-loss" />} />
            <Route path="/reports/sales" element={<Reports tab="sales" />} />
            <Route path="/reports/purchases" element={<Reports tab="purchases" />} />
            <Route path="/reports/ledger" element={<Reports tab="ledger" />} />
            <Route path="/reports/customer-ledger" element={<Reports tab="customer-ledger" />} />
            <Route path="/reports/item-ledger" element={<Reports tab="item-ledger" />} />

            {/* Super admin routes */}
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
            <Route path="/super-admin/organizations" element={<SuperAdmin tab="organizations" />} />
            <Route path="/super-admin/plans" element={<SuperAdmin tab="plans" />} />
            <Route path="/super-admin/organizations/:orgId/users" element={<SuperAdmin tab="org-users" />} />

            <Route path="/team" element={<TeamManagement />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <SocketProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
              <Route path="/*" element={<ProtectedRoute><AppLayout /></ProtectedRoute>} />
            </Routes>
            <ToastContainer position="top-right" autoClose={3000} theme="colored" />
          </Router>
        </SocketProvider>
      </ConfirmProvider>
    </AuthProvider>
  );
}

export default App;
