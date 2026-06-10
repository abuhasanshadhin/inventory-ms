import React, { useState, useEffect } from 'react';
import { getTeamMembers, inviteTeamMember, updateMemberRole, updateOrganization, getOrganization, getSubscriptionPlans, removeMember } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { FaUsers, FaEdit, FaSave, FaUserPlus, FaUserShield, FaUser, FaTrash, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';

function TeamManagement() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [org, setOrg] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOrg, setEditOrg] = useState(null);
  const [activeTab, setActiveTab] = useState('members');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', fullName: '', role: 'staff' });
  const [inviting, setInviting] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      if (user?.organizationId) {
        const [membersRes, orgRes, plansRes] = await Promise.all([
          getTeamMembers(user.organizationId),
          getOrganization(user.organizationId),
          getSubscriptionPlans(),
        ]);
        setMembers(membersRes.data);
        setOrg(orgRes.data);
        setPlans(plansRes.data);
        setEditOrg(orgRes.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOrg = async () => {
    try {
      await updateOrganization(user.organizationId, editOrg);
      setOrg(editOrg);
      toast.success('Organization updated');
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteForm.email.trim()) {
      toast.error('Email is required');
      return;
    }
    try {
      setInviting(true);
      const res = await inviteTeamMember(user.organizationId, inviteForm);
      toast.success(res.data.message);
      setShowInviteModal(false);
      setInviteForm({ email: '', fullName: '', role: 'staff' });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to invite member');
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await updateMemberRole(user.organizationId, memberId, newRole);
      setMembers(members.map(m => m.id === memberId ? { ...m, role: newRole } : m));
      toast.success('Role updated');
    } catch (error) {
      toast.error('Failed to update role');
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from the team?`)) return;
    try {
      await removeMember(user.organizationId, memberId);
      toast.success('Member removed');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove member');
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      org_admin: { label: 'Admin', color: 'bg-red-100 text-red-700', icon: <FaUserShield className="text-xs" /> },
      manager: { label: 'Manager', color: 'bg-blue-100 text-blue-700', icon: <FaUserShield className="text-xs" /> },
      staff: { label: 'Staff', color: 'bg-gray-100 text-gray-600', icon: <FaUser className="text-xs" /> },
    };
    return labels[role] || { label: role, color: 'bg-gray-100 text-gray-600', icon: <FaUser className="text-xs" /> };
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-teal-500 border-t-transparent"></div>
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl mb-6 max-w-md">
        {[
          { key: 'members', label: 'Team', icon: <FaUsers className="w-4 h-4" /> },
          { key: 'org', label: 'Organization', icon: <FaEdit className="w-4 h-4" /> },
          { key: 'plan', label: 'Subscription', icon: <FaUserShield className="w-4 h-4" /> },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 font-medium text-sm rounded-lg transition-all ${
              activeTab === tab.key
                ? 'bg-white text-teal-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}>
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* ─── Team Members Tab ─── */}
      {activeTab === 'members' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Team Members ({members.length})</h2>
            <button onClick={() => setShowInviteModal(true)} className="btn-primary flex items-center gap-2">
              <FaUserPlus /> Invite Member
            </button>
          </div>
          <div className="space-y-3">
            {members.map(m => {
              const roleInfo = getRoleLabel(m.role);
              return (
                <div key={m.id} className="flex items-center justify-between p-4 card">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-xl flex items-center justify-center text-white font-semibold text-sm">
                      {(m.fullName || m.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{m.fullName || 'No name'}</p>
                      <p className="text-sm text-gray-500">{m.email}</p>
                      {m.lastLoginAt && <p className="text-xs text-gray-400">Last login: {new Date(m.lastLoginAt).toLocaleDateString()}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {m.id !== user?.id && user?.role === 'org_admin' ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="org_admin">Admin</option>
                        <option value="manager">Manager</option>
                        <option value="staff">Staff</option>
                      </select>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${roleInfo.color}`}>
                        {roleInfo.icon}
                        {roleInfo.label}
                      </span>
                    )}
                    {m.id !== user?.id && user?.role === 'org_admin' && (
                      <button onClick={() => handleRemoveMember(m.id, m.fullName || m.email)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                        <FaTrash className="text-sm" />
                      </button>
                    )}
                    {m.id === user?.id && (
                      <span className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-100 text-teal-700">You</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Organization Tab ─── */}
      {activeTab === 'org' && editOrg && (
        <div className="card max-w-2xl">
          <h2 className="text-lg font-semibold mb-4">Organization Settings</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Name</label>
                <input type="text" value={editOrg.name} onChange={(e) => setEditOrg({ ...editOrg, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={editOrg.email || ''} onChange={(e) => setEditOrg({ ...editOrg, email: e.target.value })} className="input-field" />
              </div>
            </div>
            <div>
              <label className="label">Address</label>
              <input type="text" value={editOrg.address || ''} onChange={(e) => setEditOrg({ ...editOrg, address: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Phone</label>
                <input type="text" value={editOrg.phone || ''} onChange={(e) => setEditOrg({ ...editOrg, phone: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label">Currency</label>
                <select value={editOrg.currency || 'USD'} onChange={(e) => setEditOrg({ ...editOrg, currency: e.target.value })} className="input-field">
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button onClick={handleSaveOrg} className="btn-primary flex items-center gap-2"><FaSave className="text-sm" /> Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Subscription Tab ─── */}
      {activeTab === 'plan' && (
        <div className="card max-w-2xl">
          <h2 className="text-lg font-semibold mb-2">Current Plan: <span className="text-teal-600 capitalize">{org?.planSlug || 'Free'}</span></h2>
          <p className="text-sm text-gray-500 mb-4">{members.length}/{org?.maxUsers || 2} users • {org?.maxProducts || 100} products</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map(plan => (
              <div key={plan.id} className={`p-4 rounded-xl border-2 transition-all ${
                org?.planSlug === plan.slug ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'
              }`}>
                <h3 className="font-bold text-gray-900">{plan.name}</h3>
                <p className="text-2xl font-bold text-teal-600 mt-1">${plan.priceMonthly}<span className="text-sm font-normal text-gray-500">/mo</span></p>
                <p className="text-sm text-gray-500 mt-1">{plan.maxUsers} users • {plan.maxProducts} products</p>
                {org?.planSlug === plan.slug && (
                  <span className="mt-3 inline-block px-3 py-1 bg-teal-600 text-white text-xs font-medium rounded-full">Current Plan</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Invite Modal ─── */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowInviteModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Invite Team Member</h2>
              <button onClick={() => setShowInviteModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="label">Email Address *</label>
                <input
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  required
                  className="input-field"
                  placeholder="colleague@company.com"
                />
              </div>
              <div>
                <label className="label">Full Name</label>
                <input
                  type="text"
                  value={inviteForm.fullName}
                  onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })}
                  className="input-field"
                  placeholder="John Smith (optional)"
                />
              </div>
              <div>
                <label className="label">Role</label>
                <select
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                  className="input-field"
                >
                  <option value="staff">Staff - Basic access</option>
                  <option value="manager">Manager - Full access</option>
                  <option value="org_admin">Admin - Manage team & settings</option>
                </select>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">
                The invited user will receive a temporary password: <strong>welcome123</strong>. They should change it after first login.
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowInviteModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={inviting} className="btn-primary flex items-center gap-2">
                  {inviting ? 'Inviting...' : <><FaUserPlus className="text-sm" /> Send Invite</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamManagement;
