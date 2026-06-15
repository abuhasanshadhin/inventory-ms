import React, { useState, useEffect } from 'react';
import { getCategories, getCategoriesFlat, createCategory, updateCategory, deleteCategory } from '../services/api';
import { FaEdit, FaTrash, FaPlus, FaTag, FaBoxes, FaChevronRight, FaChevronDown, FaProjectDiagram } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { GridSkeleton } from './Skeleton';
import { useConfirm } from './ConfirmDialog';
import Modal from './Modal';

function CategoryList() {
  const confirm = useConfirm();
  const [categories, setCategories] = useState([]);
  const [flatCategories, setFlatCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [formData, setFormData] = useState({ name: '', description: '', parentId: '' });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const [treeRes, flatRes] = await Promise.all([
        getCategories(),
        getCategoriesFlat(),
      ]);
      setCategories(treeRes.data);
      setFlatCategories(flatRes.data);
      // Auto-expand all parent categories
      const ids = new Set(treeRes.data.filter(c => c.children?.length > 0).map(c => c.id));
      setExpandedIds(ids);
    } catch (error) {
      toast.error('Failed to load categories');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        description: formData.description || undefined,
        parentId: formData.parentId ? parseInt(formData.parentId) : null,
      };
      if (editingId) {
        await updateCategory(editingId, payload);
        toast.success('Category updated successfully');
      } else {
        await createCategory(payload);
        toast.success(formData.parentId ? 'Subcategory created successfully' : 'Category created successfully');
      }
      setFormData({ name: '', description: '', parentId: '' });
      setShowForm(false);
      setEditingId(null);
      loadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save category');
      console.error(error);
    }
  };

  const handleEdit = (category) => {
    setEditingId(category.id);
    setFormData({
      name: category.name,
      description: category.description || '',
      parentId: category.parentId?.toString() || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    if (await confirm({ message: `Are you sure you want to delete "${name}"?` })) {
      try {
        await deleteCategory(id);
        toast.success('Category deleted successfully');
        loadCategories();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete category');
        console.error(error);
      }
    }
  };

  const handleCancel = () => {
    setFormData({ name: '', description: '', parentId: '' });
    setShowForm(false);
    setEditingId(null);
  };

  const totalCount = categories.reduce((sum, c) => sum + 1 + (c.children?.length || 0), 0);
  const parentCategories = flatCategories.filter(c => !c.parentId);

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-8 w-40 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
        <GridSkeleton count={6} cols={3} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">{totalCount} categories ({categories.length} parent, {totalCount - categories.length} subcategories)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <FaPlus className="text-xs" /> Add Category
        </button>
      </div>

      {/* Add/Edit Form Modal */}
      <Modal isOpen={showForm} onClose={handleCancel} title={editingId ? 'Edit Category' : 'Add New Category'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Category Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="input-field"
                placeholder="Enter category name"
              />
            </div>
            {!editingId && (
              <div>
                <label className="label">Parent Category</label>
                <select
                  value={formData.parentId}
                  onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                  className="input-field"
                >
                  <option value="">None (Top-level category)</option>
                  {parentCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="2"
              className="input-field"
              placeholder="Enter description"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={handleCancel} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editingId ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* Categories Tree */}
      {categories.length === 0 ? (
        <div className="card text-center py-16">
          <FaBoxes className="text-4xl text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-400">No categories yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => {
            const isExpanded = expandedIds.has(category.id);
            const childCount = category.children?.length || 0;
            return (
              <div key={category.id} className="card-interactive group">
                {/* Parent Category Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {childCount > 0 ? (
                      <button
                        onClick={() => toggleExpand(category.id)}
                        className="p-1 text-gray-400 hover:text-brand-600 transition"
                      >
                        {isExpanded ? <FaChevronDown className="text-xs" /> : <FaChevronRight className="text-xs" />}
                      </button>
                    ) : (
                      <div className="w-5" />
                    )}
                    <div className="w-10 h-10 bg-brand-50 rounded-lg flex items-center justify-center">
                      <FaTag className="text-brand-500 text-sm" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">{category.name}</h3>
                      {category.description && (
                        <p className="text-xs text-gray-400 mt-0.5">{category.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                        <span>{category.items?.length || 0} item{(category.items?.length || 0) !== 1 ? 's' : ''}</span>
                        {childCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-brand-500">{childCount} subcategor{childCount !== 1 ? 'ies' : 'y'}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleEdit(category)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="Edit">
                      <FaEdit className="text-xs" />
                    </button>
                    <button onClick={() => handleDelete(category.id, category.name)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>

                {/* Subcategories */}
                {isExpanded && childCount > 0 && (
                  <div className="mt-3 ml-8 space-y-2 border-l-2 border-brand-100 pl-4">
                    {category.children.map((sub) => (
                      <div key={sub.id} className="flex items-center justify-between py-1.5">
                        <div className="flex items-center gap-2.5">
                          <FaProjectDiagram className="text-brand-300 text-[10px]" />
                          <div>
                            <h4 className="text-sm font-medium text-gray-700">{sub.name}</h4>
                            {sub.description && (
                              <p className="text-xs text-gray-400">{sub.description}</p>
                            )}
                            <p className="text-xs text-gray-400">
                              {sub.items?.length || 0} item{(sub.items?.length || 0) !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleEdit(sub)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition" title="Edit">
                            <FaEdit className="text-[10px]" />
                          </button>
                          <button onClick={() => handleDelete(sub.id, sub.name)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                            <FaTrash className="text-[10px]" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CategoryList;
