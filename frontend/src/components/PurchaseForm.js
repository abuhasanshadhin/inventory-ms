import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInventoryItems, getSuppliers, createPurchase } from '../services/api';
import { FaShoppingCart, FaTrash, FaPlus, FaMinus, FaArrowLeft, FaTruck } from 'react-icons/fa';
import { toast } from 'react-toastify';
import SearchableDropdown from './SearchableDropdown';

function PurchaseForm() {
  const navigate = useNavigate();
  const [inventoryItems, setInventoryItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [selectedVariationId, setSelectedVariationId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  // Get selected item and its variations
  const selectedItem = selectedItemId ? inventoryItems.find(i => i.id === selectedItemId) : null;
  const hasVariations = selectedItem?.hasVariations && selectedItem?.variations?.length > 0;
  const selectedVariation = selectedVariationId && selectedItem ? selectedItem.variations?.find(v => v.id === parseInt(selectedVariationId)) : null;

  // Update purchase price when item or variation changes
  useEffect(() => {
    if (selectedVariation) {
      setPurchasePrice(selectedVariation.costPrice != null && Number(selectedVariation.costPrice) > 0
        ? Number(selectedVariation.costPrice).toString()
        : (selectedItem?.lastPurchasePrice ? Number(selectedItem.lastPurchasePrice).toString() : ''));
    } else if (selectedItem) {
      setPurchasePrice(selectedItem.lastPurchasePrice ? Number(selectedItem.lastPurchasePrice).toString() : Number(selectedItem.price).toString());
    } else {
      setPurchasePrice('');
    }
  }, [selectedItemId, selectedVariationId, inventoryItems]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [itemsRes] = await Promise.all([
        getInventoryItems(),
      ]);
      const inventoryResult = itemsRes.data;
      setInventoryItems(Array.isArray(inventoryResult) ? inventoryResult : inventoryResult.data || []);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Generate a unique key for cart items (item+variation)
  const getCartKey = (itemId, variationId) => variationId ? `${itemId}-v${variationId}` : `${itemId}`;

  const addToCart = () => {
    if (!selectedItemId) {
      toast.warning('Please select an item');
      return;
    }

    if (hasVariations && !selectedVariationId) {
      toast.warning('Please select a variation');
      return;
    }

    const item = selectedItem;
    if (!item) return;

    const price = parseFloat(purchasePrice);
    if (isNaN(price) || price < 0) {
      toast.error('Please enter a valid purchase price');
      return;
    }

    const variation = selectedVariation;
    const cartKey = getCartKey(item.id, variation?.id);
    const displayName = variation ? `${item.name} - ${variation.name}` : item.name;
    const displaySku = variation ? variation.sku : item.sku;
    const currentStock = variation ? variation.quantity : item.quantity;

    const existingItem = cart.find(c => c.cartKey === cartKey);
    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      setCart(cart.map(c =>
        c.cartKey === cartKey
          ? { ...c, quantity: newQty, unitPrice: price, totalPrice: newQty * price }
          : c
      ));
    } else {
      setCart([...cart, {
        cartKey,
        inventoryItemId: item.id,
        variationId: variation?.id || null,
        name: displayName,
        sku: displaySku,
        currentStock,
        unitPrice: price,
        quantity,
        totalPrice: quantity * price,
      }]);
    }

    setSelectedItemId('');
    setSelectedVariationId('');
    setQuantity(1);
    setPurchasePrice('');
    toast.success(`${displayName} added to purchase order`);
  };

  const updateCartQuantity = (cartKey, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartKey);
      return;
    }

    setCart(cart.map(c =>
      c.cartKey === cartKey
        ? { ...c, quantity: newQuantity, totalPrice: newQuantity * c.unitPrice }
        : c
    ));
  };

  const updateCartPrice = (cartKey, newPrice) => {
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) return;

    setCart(cart.map(c =>
      c.cartKey === cartKey
        ? { ...c, unitPrice: price, totalPrice: c.quantity * price }
        : c
    ));
  };

  const removeFromCart = (cartKey) => {
    setCart(cart.filter(c => c.cartKey !== cartKey));
  };

  const getTotalAmount = () => {
    return cart.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      toast.error('Please add items to purchase order');
      return;
    }

    try {
      setSubmitting(true);
      await createPurchase({
        items: cart.map(item => ({
          inventoryItemId: item.inventoryItemId,
          variationId: item.variationId || undefined,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        supplierId: selectedSupplier || undefined,
        notes,
      });

      toast.success('Purchase order created! Stock has been updated.');
      navigate('/purchases');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create purchase');
    } finally {
      setSubmitting(false);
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
        <button onClick={() => navigate('/purchases')} className="mr-4 text-gray-600 hover:text-gray-900">
          <FaArrowLeft className="text-xl" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">New Purchase Order</h1>
          <p className="text-gray-500">Purchase stock from vendors/suppliers</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Items Section */}
        <div className="lg:col-span-2">
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <FaTruck className="mr-2 text-blue-600" /> Select Items to Purchase
            </h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Vendor/Supplier</label>
              <SearchableDropdown
                fetchFn={(search) => getSuppliers(search ? { search } : undefined)}
                value={selectedSupplier}
                onChange={setSelectedSupplier}
                placeholder="Search supplier..."
                getOptionLabel={(item) => item.name}
                getOptionValue={(item) => item.id}
              />
            </div>

            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                <SearchableDropdown
                  fetchFn={(search) => getInventoryItems(search ? { search } : undefined)}
                  value={selectedItemId}
                  onChange={(val) => { setSelectedItemId(val); setSelectedVariationId(''); }}
                  placeholder="Search product..."
                  getOptionLabel={(item) => `${item.name} (${item.sku}) - Stock: ${item.quantity}${item.hasVariations ? ` [${item.variations?.length || 0} variations]` : ''}`}
                  getOptionValue={(item) => item.id}
                />
              </div>

              {/* Variation selector - only shown when item has variations */}
              {hasVariations && (
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Variation <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedVariationId}
                    onChange={(e) => setSelectedVariationId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select variation...</option>
                    {selectedItem.variations.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.sku}) - Stock: {v.quantity}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="w-32">
                <label className="block text-sm font-medium text-gray-700 mb-1">Qty to Buy</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="w-40">
                <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00"
                />
              </div>
              <button
                onClick={addToCart}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition"
              >
                <FaPlus className="mr-2" /> Add
              </button>
            </div>
          </div>

          {/* Purchase Cart */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Purchase Items ({cart.length})</h2>
            {cart.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FaShoppingCart className="text-4xl mx-auto mb-2" />
                <p>No items added yet</p>
                <p className="text-sm">Select products above to add to purchase order</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Stock</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Purchase Price</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subtotal</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {cart.map(item => (
                      <tr key={item.cartKey}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-gray-500 inline-block whitespace-nowrap">{item.sku}</p>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className="bg-gray-100 px-2 py-1 rounded">{item.currentStock}</span>
                          <span className="text-green-600 ml-2">→ {item.currentStock + item.quantity}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center">
                            <span className="text-gray-500 mr-1">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(e) => updateCartPrice(item.cartKey, e.target.value)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => updateCartQuantity(item.cartKey, item.quantity - 1)}
                              className="p-1 rounded hover:bg-gray-100"
                            >
                              <FaMinus className="text-xs" />
                            </button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQuantity(item.cartKey, item.quantity + 1)}
                              className="p-1 rounded hover:bg-gray-100"
                            >
                              <FaPlus className="text-xs" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">${item.totalPrice.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => removeFromCart(item.cartKey)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <FaTrash />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card sticky top-6">
            <h2 className="text-xl font-semibold mb-4">Purchase Summary</h2>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Items</span>
                <span className="font-medium">{cart.length} products</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Total Qty</span>
                <span className="font-medium">{cart.reduce((sum, item) => sum + item.quantity, 0)} units</span>
              </div>
              <div className="flex justify-between py-2 text-lg font-bold">
                <span>Total Cost</span>
                <span>${getTotalAmount().toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Purchase order notes (optional)"
                />
              </div>

              <button
                type="submit"
                disabled={cart.length === 0 || submitting}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaTruck className="mr-2" />
                {submitting ? 'Processing...' : 'Complete Purchase (Add to Stock)'}
              </button>

              <p className="text-xs text-gray-500 text-center">
                This will increase your inventory stock
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PurchaseForm;
