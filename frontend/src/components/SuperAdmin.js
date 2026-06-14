import React, { useState, useEffect } from 'react';
import { getOrganizations, getOrganizationStats, getOrganizationDetail, getSubscriptionPlans, updateOrgPlan, toggleOrgActive, getPaymentGateways, togglePaymentGateway } from '../services/api';
import { FaBuilding, FaUsers, FaCheckCircle, FaCalendarAlt, FaDollarSign, FaToggleOn, FaToggleOff, FaCrown, FaEye, FaTimes, FaSync, FaCreditCard, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import Pagination from './Pagination';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function SuperAdmin() {
  const [orgs, setOrgs] = useState([]);
  const [stats, setStats] = useState({ totalOrgs: 0, activeOrgs: 0, newThisMonth: 0, totalUsers: 0, revenue: 0 });
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [orgDetail, setOrgDetail] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [changingPlan, setChangingPlan] = useState(false);
  const [activeTab, setActiveTab] = useState('organizations');
  const [gateways, setGateways] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => { loadData(); }, [page, pageSize]);

  const loadData = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const [orgsRes, statsRes, plansRes, gatewaysRes] = await Promise.all([getOrganizations({ page: p, limit }), getOrganizationStats(), getSubscriptionPlans(), getPaymentGateways()]);
      setOrgs(orgsRes.data.data);
      setTotalPages(orgsRes.data.totalPages);
      setTotalItems(orgsRes.data.total);
      setStats(statsRes.data);
      setPlans(plansRes.data);
      setGateways(gatewaysRes.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (org) => {
    try {
      setSelectedOrg(org);
      setShowDetail(true);
      const res = await getOrganizationDetail(org.id);
      setOrgDetail(res.data);
    } catch (error) {
      toast.error('Failed to load organization details');
    }
  };

  const handleToggleActive = async (orgId) => {
    try {
      await toggleOrgActive(orgId);
      toast.success('Organization status updated');
      loadData();
      if (selectedOrg?.id === orgId) {
        setSelectedOrg(prev => ({ ...prev, isActive: !prev.isActive }));
        setOrgDetail(prev => ({ ...prev, isActive: !prev.isActive }));
      }
    } catch (error) {
      toast.error('Failed to toggle status');
    }
  };

  const handleChangePlan = async (orgId, planSlug) => {
    try {
      setChangingPlan(true);
      await updateOrgPlan(orgId, planSlug);
      toast.success(`Plan updated to ${planSlug}`);
      loadData();
      if (selectedOrg?.id === orgId) {
        setSelectedOrg(prev => ({ ...prev, planSlug }));
        const res = await getOrganizationDetail(orgId);
        setOrgDetail(res.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change plan');
    } finally {
      setChangingPlan(false);
    }
  };

  const handleToggleGateway = async (slug, currentState) => {
    try {
      await togglePaymentGateway(slug, !currentState);
      toast.success(`${slug} ${!currentState ? 'enabled' : 'disabled'}`);
      loadData();
    } catch (error) {
      toast.error('Failed to update gateway');
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition text-sm font-medium">
          <FaSync className="text-xs" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Organizations</p>
              <p className="text-3xl font-bold">{stats.totalOrgs}</p>
            </div>
            <FaBuilding className="text-4xl text-blue-200" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Active Organizations</p>
              <p className="text-3xl font-bold">{stats.activeOrgs}</p>
            </div>
            <FaCheckCircle className="text-4xl text-green-200" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Total Users</p>
              <p className="text-3xl font-bold">{stats.totalUsers}</p>
            </div>
            <FaUsers className="text-4xl text-purple-200" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-amber-500 to-amber-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-100 text-sm">Monthly Revenue</p>
              <p className="text-3xl font-bold">${stats.revenue?.toFixed(2) || '0.00'}</p>
            </div>
            <FaDollarSign className="text-4xl text-amber-200" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl mb-6 max-w-md">
        {[
          { key: 'organizations', label: 'Organizations', icon: <FaBuilding className="w-4 h-4" /> },
          { key: 'gateways', label: 'Payment Gateways', icon: <FaCreditCard className="w-4 h-4" /> },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 font-medium text-sm rounded-lg transition-all ${activeTab === tab.key
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* ─── Organizations Tab ─── */}
      {activeTab === 'organizations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Organizations List */}
          <div className="lg:col-span-2 card">
            <h2 className="text-xl font-semibold mb-4">Organizations ({totalItems})</h2>
            <div className="flex items-center gap-2 mb-4">
              <label className="text-sm text-gray-500">Rows per page:</label>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input-field w-auto text-sm py-1">
                {PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {orgs.map((org, index) => (
                    <tr key={org.id} className={`hover:bg-gray-50 ${selectedOrg?.id === org.id ? 'bg-blue-50' : ''}`}>
                      <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{org.name}</div>
                        <div className="text-xs text-gray-500">{org.slug}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize font-medium">{org.planSlug}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${org.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {org.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{new Date(org.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleViewDetail(org)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="View Details">
                            <FaEye className="text-sm" />
                          </button>
                          <button onClick={() => handleToggleActive(org.id)} className={`p-1.5 rounded-lg transition ${org.isActive ? 'text-amber-600 hover:bg-amber-50' : 'text-green-600 hover:bg-green-50'}`} title={org.isActive ? 'Deactivate' : 'Activate'}>
                            {org.isActive ? <FaToggleOn className="text-sm" /> : <FaToggleOff className="text-sm" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />

          {/* Detail Panel */}
          <div>
            {showDetail && orgDetail ? (
              <div className="card sticky top-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">{orgDetail.name}</h2>
                  <button onClick={() => { setShowDetail(false); setSelectedOrg(null); setOrgDetail(null); }} className="p-1 text-gray-400 hover:text-gray-600">
                    <FaTimes />
                  </button>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span className="text-gray-500 text-sm">Slug</span>
                    <span className="text-sm font-medium">{orgDetail.slug}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span className="text-gray-500 text-sm">Members</span>
                    <span className="text-sm font-medium">{orgDetail.memberCount} / {orgDetail.maxUsers}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span className="text-gray-500 text-sm">Max Products</span>
                    <span className="text-sm font-medium">{orgDetail.maxProducts}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span className="text-gray-500 text-sm">Currency</span>
                    <span className="text-sm font-medium">{orgDetail.currency}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span className="text-gray-500 text-sm">Email</span>
                    <span className="text-sm font-medium">{orgDetail.email || '-'}</span>
                  </div>
                  {orgDetail.trialEndsAt && (
                    <div className="flex justify-between p-2 bg-amber-50 rounded">
                      <span className="text-amber-600 text-sm">Trial Ends</span>
                      <span className="text-sm font-medium text-amber-700">{new Date(orgDetail.trialEndsAt).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                {/* Plan Management */}
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                    <FaCrown className="text-amber-500" /> Change Plan
                  </h3>
                  <div className="space-y-2">
                    {plans.map(plan => (
                      <button
                        key={plan.slug}
                        onClick={() => handleChangePlan(orgDetail.id, plan.slug)}
                        disabled={changingPlan || orgDetail.planSlug === plan.slug}
                        className={`w-full flex items-center justify-between p-3 rounded-lg border transition text-left ${orgDetail.planSlug === plan.slug
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                          } disabled:opacity-50`}
                      >
                        <div>
                          <div className="font-medium text-sm">{plan.name}</div>
                          <div className="text-xs text-gray-500">${plan.priceMonthly}/mo · {plan.maxUsers} users</div>
                        </div>
                        {orgDetail.planSlug === plan.slug && (
                          <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">Current</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="card text-center py-12">
                <FaBuilding className="text-5xl text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Select an organization to view details</p>
                <p className="text-xs text-gray-400 mt-1">Click the eye icon on any row</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Payment Gateways Tab ─── */}
      {activeTab === 'gateways' && (
        <div className="max-w-3xl">
          <div className="card mb-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Payment Gateways</h2>
                <p className="text-sm text-gray-500">Enable or disable payment providers for subscriptions</p>
              </div>
            </div>
            <div className="space-y-3">
              {gateways.map(gw => (
                <div key={gw.slug} className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold ${gw.isEnabled ? 'bg-brand-50 text-brand-600' : 'bg-gray-100 text-gray-400'
                      }`}>
                      <FaCreditCard />
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{gw.name}</div>
                      <div className="text-sm text-gray-500">{gw.description}</div>
                      {!gw.isActive && (
                        <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded mt-1 inline-block">Coming soon</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleGateway(gw.slug, gw.isEnabled)}
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 ${gw.isEnabled ? 'bg-brand-600' : 'bg-gray-200'
                      }`}
                    title={gw.isEnabled ? 'Disable' : 'Enable'}
                  >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${gw.isEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="card bg-amber-50 border-amber-200">
            <div className="flex items-start gap-3">
              <FaExclamationTriangle className="text-amber-500 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-800 text-sm">Configuration Required</h3>
                <p className="text-sm text-amber-700 mt-1">
                  To accept real payments, configure the gateway credentials via environment variables.
                  When credentials are not set, the system runs in <strong>demo mode</strong> — payments are simulated for testing.
                </p>
                <div className="mt-3 text-xs text-amber-600 space-y-1 font-mono">
                  <p>STRIPE_SECRET_KEY=sk_...</p>
                  <p>STRIPE_WEBHOOK_SECRET=whsec_...</p>
                  <p>PAYPAL_CLIENT_ID=...</p>
                  <p>PAYPAL_CLIENT_SECRET=...</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdmin;
