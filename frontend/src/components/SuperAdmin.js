import React, { useState, useEffect } from 'react';
import { getOrganizations, getOrganizationStats } from '../services/api';
import { FaBuilding, FaUsers, FaCheckCircle, FaCalendarAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';

function SuperAdmin() {
  const [orgs, setOrgs] = useState([]);
  const [stats, setStats] = useState({ totalOrgs: 0, activeOrgs: 0, newThisMonth: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [orgsRes, statsRes] = await Promise.all([getOrganizations(), getOrganizationStats()]);
      setOrgs(orgsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Super Admin Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
              <p className="text-purple-100 text-sm">New This Month</p>
              <p className="text-3xl font-bold">{stats.newThisMonth}</p>
            </div>
            <FaCalendarAlt className="text-4xl text-purple-200" />
          </div>
        </div>
      </div>

      {/* Organizations List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h2 className="text-xl font-semibold mb-4">Organizations</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Slug</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orgs.map(org => (
                  <tr key={org.id} onClick={() => setSelectedOrg(org)} className={`cursor-pointer hover:bg-gray-50 ${selectedOrg?.id === org.id ? 'bg-blue-50' : ''}`}>
                    <td className="px-4 py-3 font-medium">{org.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{org.slug}</td>
                    <td className="px-4 py-3"><span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize">{org.planSlug}</span></td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 text-xs rounded-full ${org.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{org.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="px-4 py-3 text-sm text-gray-500">{new Date(org.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Org Details */}
        <div>
          {selectedOrg ? (
            <div className="card sticky top-6">
              <h2 className="text-xl font-semibold mb-4">{selectedOrg.name}</h2>
              <div className="space-y-3">
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Slug</span>
                  <span className="text-sm font-medium">{selectedOrg.slug}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Plan</span>
                  <span className="text-sm font-medium capitalize">{selectedOrg.planSlug}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Max Users</span>
                  <span className="text-sm font-medium">{selectedOrg.maxUsers}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Max Products</span>
                  <span className="text-sm font-medium">{selectedOrg.maxProducts}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Currency</span>
                  <span className="text-sm font-medium">{selectedOrg.currency}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-500 text-sm">Email</span>
                  <span className="text-sm font-medium">{selectedOrg.email || '-'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="card text-center py-8">
              <FaBuilding className="text-4xl text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">Select an organization to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SuperAdmin;
