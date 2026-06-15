import React, { useState, useEffect } from 'react';
import { getItemVariations, createItemVariation, updateItemVariation, deleteItemVariation } from '../services/api';
import { FaPlus, FaTrash, FaEdit, FaSave, FaTimes, FaLayerGroup } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useConfirm } from './ConfirmDialog';

function VariationManager({ itemId, itemSku, itemPrice }) {
  const confirm = useConfirm();
  const [variations, setVariations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    price: '',
    costPrice: '',
  });

  useEffect(() => {
    if (itemId) loadVariations();
  }, [itemId]);

  const loadVariations = async () => {
    try {
      setLoading(true);
      const res = await getItemVariations(itemId);
      setVariations(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    if (!formData.name.trim()) {
      toast.warning('Variation name is required');
      return;
    }
    try {
      const data = {
        name: formData.name,
        sku: formData.sku || `${itemSku}-${formData.name.toUpperCase().replace(/\s+/g, '')}`,
        price: formData.price ? parseFloat(formData.price) : null,
        costPrice: formData.costPrice ? parseFloat(formData.costPrice) : 0,
      };

      if (editingId) {
        await updateItemVariation(editingId, data);
        toast.success('Variation updated');
      } else {
        await createItemVariation(itemId, data);
        toast.success('Variation added');
      }
      resetForm();
      loadVariations();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save variation');
    }
  };

  const handleEdit = (v) => {
    setEditingId(v.id);
    setFormData({
      name: v.name,
      sku: v.sku,
      price: v.price?.toString() || '',
      costPrice: v.costPrice?.toString() || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    if (await confirm({ message: `Delete variation "${name}"?` })) {
      try {
        await deleteItemVariation(id);
        toast.success('Variation deleted');
        loadVariations();
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', sku: '', price: '', costPrice: '' });
    setShowForm(false);
    setEditingId(null);
  };

  if (loading) return <div className="animate-pulse bg-gray-100 h-20 rounded-lg"></div>;

  return (
    <div className="border rounded-lg p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-medium flex items-center">
          <FaLayerGroup className="mr-2 text-blue-600" /> Variations
        </h3>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
          >
            <FaPlus className="mr-1" /> Add
          </button>
        )}
      </div>

      {/* Variation List */}
      {variations.length > 0 && (
        <div className="space-y-2 mb-3">
          {variations.map(v => (
            <div key={v.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
              <div className="flex-1">
                <span className="font-medium text-sm">{v.name}</span>
                <span className="text-xs text-gray-500 ml-2 inline-block whitespace-nowrap">{v.sku}</span>
                <div className="flex gap-3 text-xs text-gray-500">
                  {v.price && <span>Price: ${Number(v.price).toFixed(2)}</span>}
                  {v.costPrice > 0 && <span>Cost: ${Number(v.costPrice).toFixed(2)}</span>}
                  <span>Stock: {v.quantity}</span>
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(v)} className="p-1 text-blue-600 hover:text-blue-800">
                  <FaEdit className="text-xs" />
                </button>
                <button onClick={() => handleDelete(v.id, v.name)} className="p-1 text-red-600 hover:text-red-800">
                  <FaTrash className="text-xs" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {variations.length === 0 && !showForm && (
        <p className="text-sm text-gray-400 text-center py-2">No variations (e.g., Size, Color)</p>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="space-y-2 mt-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="e.g., Red, Large, 16GB"
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="text"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              placeholder={`Auto: ${itemSku}-NAME`}
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              min="0"
              step="0.01"
              placeholder={`Price (default: $${itemPrice})`}
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="number"
              value={formData.costPrice}
              onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
              min="0"
              step="0.01"
              placeholder="Cost price"
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="px-2 py-1 text-sm text-gray-600 hover:text-gray-800">
              <FaTimes className="inline mr-1" /> Cancel
            </button>
            <button type="button" onClick={handleSubmit} className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
              <FaSave className="inline mr-1" /> {editingId ? 'Update' : 'Add'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default VariationManager;
