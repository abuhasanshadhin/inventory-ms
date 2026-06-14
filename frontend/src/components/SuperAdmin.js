import React, { useState, useEffect } from 'react';
import { getOrganizations, getOrganizationDetail, getSubscriptionPlans, updateOrgPlan, toggleOrgActive, getPaymentGateways, togglePaymentGateway, getTeamMembers } from '../services/api';
import { FaBuilding, FaUsers, FaCrown, FaEye, FaTimes, FaSync, FaCreditCard, FaExclamationTriangle, FaToggleOn, FaToggleOff, FaArrowLeft, FaUserShield, FaUser, FaEnvelope } from 'react-icons/fa';
import { toast } from 'react-toastify';
import Pagination from './Pagination';
import Modal from './Modal';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_OPTIONS = [10, 20, 50, 100];

function OrgUsersPage({ orgId }) {
  const [org, setOrg] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [orgRes, usersRes] = await Promise.all([
          getOrganizationDetail(orgId),
          getTeamMembers(orgId),
        ]);
        setOrg(orgRes.data);
        setUsers(usersRes.data);
      } catch (error) {
        toast.error('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orgId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div className="max-w-4xl">
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <a href="/super-admin/organizations" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition">
            <FaArrowLeft className="text-sm" />
          </a>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{org?.name || 'Organization'}</h2>
            <p className="text-sm text-gray-500">{org?.slug} · {users.length} user{users.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FaUsers className="text-4xl mx-auto mb-3" />
            <p>No users in this organization</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((u, i) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <FaUser className="text-blue-500 text-xs" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{u.fullName || u.username}</p>
                          <p className="text-xs text-gray-500">@{u.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-sm text-gray-600">
                        <FaEnvelope className="text-gray-400 text-xs" />
                        {u.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${u.role === 'org_admin' ? 'bg-purple-100 text-purple-800' : u.role === 'manager' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {u.role === 'org_admin' && <FaUserShield className="text-[10px]" />}
                        {u.role === 'org_admin' ? 'Admin' : u.role === 'manager' ? 'Manager' : 'Staff'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${u.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {u.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function SuperAdmin({ tab = 'organizations' }) {
  const [orgs, setOrgs] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [orgDetail, setOrgDetail] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [changingPlan, setChangingPlan] = useState(false);
  const [gateways, setGateways] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => { loadData(); }, [page, pageSize]);

  const loadData = async (p = page, limit = pageSize) => {
    try {
      setLoading(true);
      const [orgsRes, plansRes, gatewaysRes] = await Promise.all([getOrganizations({ page: p, limit }), getSubscriptionPlans(), getPaymentGateways()]);
      setOrgs(orgsRes.data.data);
      setTotalPages(orgsRes.data.totalPages);
      setTotalItems(orgsRes.data.total);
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
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {tab === 'organizations' ? 'Organizations' : tab === 'plans' ? 'Subscription Plans' : 'Organization Users'}
          </h1>
          <p className="text-gray-500 mt-1">
            {tab === 'organizations' ? 'Manage organizations and their subscriptions' : tab === 'plans' ? 'Manage subscription plans and pricing' : 'View users in this organization'}
          </p>
        </div>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition text-sm font-medium">
          <FaSync className="text-xs" /> Refresh
        </button>
      </div>

      {/* ─── Organizations Tab ─── */}
      {tab === 'organizations' && (
        <div>
          <div className="card">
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
                    <tr key={org.id} className="hover:bg-gray-50">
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
                          <a href={`/super-admin/organizations/${org.id}/users`} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="View Users">
                            <FaUsers className="text-sm" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />

          {/* Detail Modal */}
          <Modal isOpen={showDetail} onClose={() => { setShowDetail(false); setSelectedOrg(null); setOrgDetail(null); }} title={orgDetail?.name || 'Organization Details'} size="lg">
            {orgDetail && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Slug</p>
                    <p className="text-sm font-medium">{orgDetail.slug}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Plan</p>
                    <p className="text-sm font-medium capitalize">{orgDetail.planSlug}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Members</p>
                    <p className="text-sm font-medium">{orgDetail.memberCount} / {orgDetail.maxUsers}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Max Products</p>
                    <p className="text-sm font-medium">{orgDetail.maxProducts.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Currency</p>
                    <p className="text-sm font-medium">{orgDetail.currency}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Email</p>
                    <p className="text-sm font-medium">{orgDetail.email || '-'}</p>
                  </div>
                  {orgDetail.trialEndsAt && (
                    <div className="col-span-2 p-3 bg-amber-50 rounded-lg">
                      <p className="text-xs text-amber-600 mb-1">Trial Ends</p>
                      <p className="text-sm font-medium text-amber-700">{new Date(orgDetail.trialEndsAt).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>

                {/* Plan Management */}
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                    <FaCrown className="text-amber-500" /> Change Plan
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {plans.map(plan => (
                      <button
                        key={plan.slug}
                        onClick={() => handleChangePlan(orgDetail.id, plan.slug)}
                        disabled={changingPlan || orgDetail.planSlug === plan.slug}
                        className={`flex items-center justify-between p-3 rounded-lg border transition text-left ${orgDetail.planSlug === plan.slug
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
            )}
          </Modal>
        </div>
      )}

      {/* ─── Payment Gateways Tab ─── */}
      {tab === 'gateways' && (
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

      {/* ─── Subscription Plans Tab ─── */}
      {tab === 'plans' && (
        <div className="max-w-4xl">
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Subscription Plans</h2>
            <p className="text-sm text-gray-500 mb-6">Manage subscription plans and pricing for organizations.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map(plan => (
                <div key={plan.slug} className="p-4 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">{plan.name}</h3>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize font-medium">{plan.slug}</span>
                  </div>
                  <p className="text-sm text-gray-500 mb-3">{plan.description}</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-gray-900">${plan.priceMonthly}<span className="text-sm font-normal text-gray-500">/mo</span></p>
                      <p className="text-xs text-gray-500">${plan.priceYearly}/year</p>
                    </div>
                    <div className="text-right text-sm text-gray-500">
                      <p>{plan.maxUsers} users</p>
                      <p>{plan.maxProducts} products</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex flex-wrap gap-2">
                      {plan.hasPurchaseModule && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Purchases</span>}
                      {plan.hasSaleModule && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Sales</span>}
                      {plan.hasAdvancedReports && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Reports</span>}
                      {plan.hasApiAccess && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">API</span>}
                      {plan.hasWarehouseModule && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Warehouses</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Org Users Tab ─── */}
      {tab === 'org-users' && (
        <OrgUsersPage orgId={window.location.pathname.split('/')[3]} />
      )}
    </div>
  );
}

export default SuperAdmin;
