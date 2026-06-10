import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getInventoryItem, createInventoryItem, updateInventoryItem, getCategories, getSuppliers, createCategory, createSupplier } from '../services/api';
import { FaSave, FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-toastify';
import VariationManager from './VariationManager';
import SearchableDropdown from './SearchableDropdown';

function InventoryForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sku: '',
    barcode: '',
    price: '',
    quantity: '0',
    reorderLevel: '10',
    categoryId: '',
    supplierId: '',
    status: 'active',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadFormData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadFormData = async () => {
    try {
      setLoading(true);
      if (isEditing) {
        const itemRes = await getInventoryItem(id);
        const item = itemRes.data;
        setFormData({
          name: item.name,
          description: item.description || '',
          sku: item.sku,
          barcode: item.barcode || '',
          price: item.price.toString(),
          quantity: item.quantity.toString(),
          reorderLevel: item.reorderLevel.toString(),
          categoryId: item.categoryId?.toString() || '',
          supplierId: item.supplierId?.toString() || '',
          status: item.status,
        });
      }
    } catch (error) {
      toast.error('Failed to load form data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        reorderLevel: parseInt(formData.reorderLevel),
        categoryId: formData.categoryId ? parseInt(formData.categoryId) : null,
        supplierId: formData.supplierId ? parseInt(formData.supplierId) : null,
      };
      // Remove quantity from new items (stock starts at 0, use purchases to add)
      if (!isEditing) {
        delete data.quantity;
      }

      if (isEditing) {
        await updateInventoryItem(id, data);
        toast.success('Item updated successfully');
      } else {
        await createInventoryItem(data);
        toast.success('Item created successfully');
      }
      navigate('/inventory');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save item');
      console.error(error);
    } finally {
      setSaving(false);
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
      <div className="flex items-center mb-6">
        <button onClick={() => navigate('/inventory')} className="mr-4 text-gray-600 hover:text-gray-900">
          <FaArrowLeft className="text-xl" />
        </button>
        <h1 className="text-3xl font-bold text-gray-900">
          {isEditing ? 'Edit Inventory Item' : 'Add New Item'}
        </h1>
      </div>

      <div className="card max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="label">Item Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="input-field"
                placeholder="Enter item name"
              />
            </div>

            <div>
              <label className="label">SKU *</label>
              <input
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                required
                className="input-field"
                placeholder="Enter SKU"
              />
            </div>

            <div>
              <label className="label">Barcode</label>
              <input
                type="text"
                name="barcode"
                value={formData.barcode || ''}
                onChange={handleChange}
                className="input-field"
                placeholder="Leave empty to use SKU"
              />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
              className="input-field"
              placeholder="Enter item description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="label">Selling Price *</label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                className="input-field"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="label">Reorder Level</label>
              <input
                type="number"
                name="reorderLevel"
                value={formData.reorderLevel}
                onChange={handleChange}
                min="0"
                className="input-field"
                placeholder="10"
              />
            </div>

            <div className="flex items-end">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 w-full">
                <p className="text-sm text-blue-700 font-medium">Stock starts at 0</p>
                <p className="text-xs text-blue-600">Use Purchases to add stock</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="label">Category</label>
              <SearchableDropdown
                fetchFn={(search) => getCategories(search ? { search } : undefined)}
                value={formData.categoryId ? parseInt(formData.categoryId) : null}
                onChange={(val) => setFormData({ ...formData, categoryId: val?.toString() || '' })}
                placeholder="Search category..."
                getOptionLabel={(item) => item.name}
                getOptionValue={(item) => item.id}
                createNew
                onCreateNew={async (name) => {
                  try {
                    const res = await getCategories({ search: name });
                    if (res.data.length === 0) {
                      const newCat = await createCategory({ name });
                      setFormData({ ...formData, categoryId: newCat.data.id.toString() });
                      toast.success('Category created');
                    }
                  } catch (error) {
                    toast.error('Failed to create category');
                  }
                }}
              />
            </div>

            <div>
              <label className="label">Supplier</label>
              <SearchableDropdown
                fetchFn={(search) => getSuppliers(search ? { search } : undefined)}
                value={formData.supplierId ? parseInt(formData.supplierId) : null}
                onChange={(val) => setFormData({ ...formData, supplierId: val?.toString() || '' })}
                placeholder="Search supplier..."
                getOptionLabel={(item) => item.name}
                getOptionValue={(item) => item.id}
                createNew
                onCreateNew={async (name) => {
                  try {
                    const res = await getSuppliers({ search: name });
                    if (res.data.length === 0) {
                      const newSup = await createSupplier({ name });
                      setFormData({ ...formData, supplierId: newSup.data.id.toString() });
                      toast.success('Supplier created');
                    }
                  } catch (error) {
                    toast.error('Failed to create supplier');
                  }
                }}
              />
            </div>

            <div>
              <label className="label">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="input-field"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="discontinued">Discontinued</option>
              </select>
            </div>
          </div>

          {/* Variations (only when editing) */}
          {isEditing && id && (
            <div className="mt-4">
              <VariationManager
                itemId={parseInt(id)}
                itemSku={formData.sku}
                itemPrice={formData.price}
              />
            </div>
          )}

          <div className="flex justify-end space-x-4 mt-6">
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex items-center"
            >
              <FaSave className="mr-2" />
              {saving ? 'Saving...' : (isEditing ? 'Update Item' : 'Create Item')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InventoryForm;
