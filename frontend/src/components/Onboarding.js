import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getSubscriptionPlans, createOrganization } from '../services/api';
import { FaBuilding, FaCheck } from 'react-icons/fa';
import { toast } from 'react-toastify';

function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [orgData, setOrgData] = useState({ name: '', slug: '', address: '', phone: '', currency: 'USD' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.organizationId) {
      navigate('/', { replace: true });
      return;
    }
    loadPlans();
  }, [user, navigate]);

  const loadPlans = async () => {
    try {
      const res = await getSubscriptionPlans();
      setPlans(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const generateSlug = (name) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  };

  const handleOrgChange = (e) => {
    const { name, value } = e.target;
    const updates = { [name]: value };
    if (name === 'name' && step === 1) {
      updates.slug = generateSlug(value);
    }
    setOrgData(updates);
  };

  const handleCreateOrg = async () => {
    if (!orgData.name || !orgData.slug) {
      toast.error('Organization name is required');
      return;
    }
    try {
      setLoading(true);
      await createOrganization({
        createDto: orgData,
        adminEmail: user.email,
        adminPassword: 'current',
        adminName: user.fullName,
      });
      toast.success('Organization created! You can now manage your inventory.');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create organization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 p-4">
      <div className="max-w-4xl mx-auto pt-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Welcome to InventoryMS</h1>
          <p className="text-blue-100 mt-2">Let's set up your organization</p>
        </div>

        {/* Step Indicator */}
        <div className="flex justify-center mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                step >= s ? 'bg-white text-blue-600' : 'bg-blue-400 text-white'
              }`}>{s}</div>
              {s < 3 && <div className={`w-16 h-1 ${step > s ? 'bg-white' : 'bg-blue-400'}`}></div>}
            </div>
          ))}
        </div>

        {/* Step 1: Organization Details */}
        {step === 1 && (
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <FaBuilding className="mr-2 text-blue-600" /> Organization Details
            </h2>
            <div className="space-y-4 max-w-lg">
              <div>
                <label className="label">Organization Name *</label>
                <input type="text" name="name" value={orgData.name} onChange={handleOrgChange} required className="input-field" placeholder="e.g., Acme Corp" />
              </div>
              <div>
                <label className="label">Slug (URL-friendly)</label>
                <input type="text" name="slug" value={orgData.slug} onChange={handleOrgChange} className="input-field" placeholder="auto-generated" />
              </div>
              <div>
                <label className="label">Address</label>
                <input type="text" name="address" value={orgData.address} onChange={handleOrgChange} className="input-field" placeholder="Business address" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Phone</label>
                  <input type="text" name="phone" value={orgData.phone} onChange={handleOrgChange} className="input-field" placeholder="+1-555-0100" />
                </div>
                <div>
                  <label className="label">Currency</label>
                  <select name="currency" value={orgData.currency} onChange={handleOrgChange} className="input-field">
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button onClick={() => orgData.name && setStep(2)} className="btn-primary">Continue</button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Plan Selection */}
        {step === 2 && (
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h2 className="text-xl font-semibold mb-6">Choose Your Plan</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((plan) => (
                <div key={plan.id}
                  onClick={() => setSelectedPlan(plan.slug)}
                  className={`border-2 rounded-xl p-4 cursor-pointer transition hover:shadow-lg ${
                    selectedPlan === plan.slug ? 'border-blue-600 bg-blue-50' : 'border-gray-200'
                  }`}>
                  <h3 className="font-bold text-lg">{plan.name}</h3>
                  <p className="text-2xl font-bold text-blue-600 mt-2">
                    ${plan.priceMonthly}
                    <span className="text-sm text-gray-500 font-normal">/mo</span>
                  </p>
                  <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                  <div className="mt-4 space-y-2">
                    <p className="text-sm flex items-center"><FaCheck className="text-green-500 mr-2" /> {plan.maxUsers} users</p>
                    <p className="text-sm flex items-center"><FaCheck className="text-green-500 mr-2" /> {plan.maxProducts} products</p>
                    {plan.hasAdvancedReports && <p className="text-sm flex items-center"><FaCheck className="text-green-500 mr-2" /> Advanced reports</p>}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between pt-6">
              <button onClick={() => setStep(1)} className="btn-secondary">Back</button>
              <button onClick={() => { setSelectedPlan(selectedPlan || 'free'); setStep(3); }} className="btn-primary">Continue with Free</button>
            </div>
          </div>
        )}

        {/* Step 3: Review & Create */}
        {step === 3 && (
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h2 className="text-xl font-semibold mb-6">Review & Create</h2>
            <div className="space-y-4 mb-8">
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Organization</span>
                <span className="font-medium">{orgData.name}</span>
              </div>
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Plan</span>
                <span className="font-medium capitalize">{selectedPlan || 'Free'}</span>
              </div>
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Admin Email</span>
                <span className="font-medium">{user?.email}</span>
              </div>
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Currency</span>
                <span className="font-medium">{orgData.currency}</span>
              </div>
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="btn-secondary">Back</button>
              <button onClick={handleCreateOrg} disabled={loading} className="btn-primary">
                {loading ? 'Creating...' : 'Create Organization'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Onboarding;
