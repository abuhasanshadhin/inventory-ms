import React, { useState, useEffect } from 'react';
import { getOrganizations, getOrganizationStats } from '../services/api';
import { FaBuilding, FaUsers, FaCheckCircle, FaDollarSign, FaSync, FaEye, FaToggleOn, FaToggleOff } from 'react-icons/fa';
import { toast } from 'react-toastify';

function SuperAdminDashboard() {
    const [orgs, setOrgs] = useState([]);
    const [stats, setStats] = useState({ totalOrgs: 0, activeOrgs: 0, newThisMonth: 0, totalUsers: 0, revenue: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [orgsRes, statsRes] = await Promise.all([
                getOrganizations({ page: 1, limit: 5 }),
                getOrganizationStats(),
            ]);
            setOrgs(orgsRes.data.data);
            setStats(statsRes.data);
        } catch (error) {
            toast.error('Failed to load dashboard data');
        } finally {
            setLoading(false);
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

            {/* Recent Organizations */}
            <div className="card">
                <h2 className="text-xl font-semibold mb-4">Recent Organizations</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {orgs.map((org, i) => (
                                <tr key={org.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm text-gray-500">{i + 1}</td>
                                    <td className="px-4 py-3 font-medium text-gray-900">{org.name}</td>
                                    <td className="px-4 py-3"><span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize font-medium">{org.planSlug}</span></td>
                                    <td className="px-4 py-3"><span className={`px-2 py-1 text-xs rounded-full font-medium ${org.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{org.isActive ? 'Active' : 'Inactive'}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default SuperAdminDashboard;
