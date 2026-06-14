import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInventoryItems, getCustomers, createSale } from '../services/api';
import { FaShoppingCart, FaTrash, FaPlus, FaMinus, FaArrowLeft, FaMoneyBillWave, FaUser } from 'react-icons/fa';
import { toast } from 'react-toastify';
import SearchableDropdown from './SearchableDropdown';

function SalesForm() {
  const navigate = useNavigate();
  const [inventoryItems, setInventoryItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedVariationId, setSelectedVariationId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const customerRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (customerRef.current && !customerRef.current.contains(e.target)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [itemsRes, customersRes] = await Promise.all([
        getInventoryItems(),
        getCustomers(),
      ]);
      const inventoryResult = itemsRes.data;
      const inventoryList = Array.isArray(inventoryResult) ? inventoryResult : inventoryResult.data || [];
      setInventoryItems(inventoryList.filter(item => item.quantity > 0));
      setCustomers(customersRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerSearch = async (value) => {
    setCustomerSearch(value);
    if (value.length >= 1) {
      try {
        const res = await getCustomers(value);
        setCustomers(res.data);
        setShowCustomerDropdown(true);
      } catch (error) {
        console.error(error);
      }
    } else {
      setShowCustomerDropdown(false);
    }
  };

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(customer.name);
    setNewCustomerName('');
    setNewCustomerPhone('');
    setShowCustomerDropdown(false);
  };

  const selectWalkIn = () => {
    setSelectedCustomer({ id: null, name: 'Walk-in Customer' });
    setCustomerSearch('Walk-in Customer');
    setNewCustomerName('');
    setNewCustomerPhone('');
    setShowCustomerDropdown(false);
  };

  // Get selected item and variations
  const selItem = selectedItemId ? inventoryItems.find(i => i.id === selectedItemId) : null;
  const hasVariations = selItem?.hasVariations && selItem?.variations?.length > 0;
  const selVariation = selectedVariationId && selItem ? selItem.variations?.find(v => v.id === parseInt(selectedVariationId)) : null;

  const getCartKey = (itemId, variationId) => variationId ? `${itemId}-v${variationId}` : `${itemId}`;

  const addToCart = () => {
    if (!selectedItemId) {
      toast.warning('Please select a product');
      return;
    }

    if (hasVariations && !selectedVariationId) {
      toast.warning('Please select a variation');
      return;
    }

    const item = selItem;
    if (!item) return;

    const variation = selVariation;
    const availableQty = variation ? variation.quantity : item.quantity;
    const sellPrice = variation && variation.price ? Number(variation.price) : Number(item.price);

    if (quantity > availableQty) {
      toast.error(`Only ${availableQty} units in stock`);
      return;
    }

    const cartKey = getCartKey(item.id, variation?.id);
    const displayName = variation ? `${item.name} - ${variation.name}` : item.name;
    const displaySku = variation ? variation.sku : item.sku;

    const existingItem = cart.find(c => c.cartKey === cartKey);
    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (newQty > availableQty) {
        toast.error(`Only ${availableQty} units in stock`);
        return;
      }
      setCart(cart.map(c =>
        c.cartKey === cartKey
          ? { ...c, quantity: newQty, totalPrice: newQty * c.unitPrice }
          : c
      ));
    } else {
      setCart([...cart, {
        cartKey,
        inventoryItemId: item.id,
        variationId: variation?.id || null,
        name: displayName,
        sku: displaySku,
        stock: availableQty,
        unitPrice: sellPrice,
        quantity,
        totalPrice: quantity * sellPrice,
      }]);
    }

    setSelectedItemId('');
    setSelectedVariationId('');
    setQuantity(1);
    toast.success(`${displayName} added`);
  };

  const updateCartQuantity = (cartKey, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartKey);
      return;
    }

    const item = cart.find(c => c.cartKey === cartKey);
    if (newQuantity > item.stock) {
      toast.error(`Only ${item.stock} units in stock`);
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

  const getSubtotal = () => cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const getDiscountAmount = () => Number(discount) || 0;
  const getTaxAmount = () => (getSubtotal() - getDiscountAmount()) * (Number(taxRate) / 100);
  const getTotal = () => getSubtotal() - getDiscountAmount() + getTaxAmount();
  const getChange = () => Math.max(0, (Number(amountPaid) || 0) - getTotal());

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      toast.error('Add products to cart first');
      return;
    }

    const paid = Number(amountPaid) || getTotal();
    if (paid < getTotal()) {
      toast.error('Amount paid is less than total');
      return;
    }

    try {
      setSubmitting(true);
      const result = await createSale({
        items: cart.map(item => ({
          inventoryItemId: item.inventoryItemId,
          variationId: item.variationId || undefined,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        customerName: selectedCustomer?.name || newCustomerName || 'Walk-in Customer',
        customerPhone: newCustomerPhone || selectedCustomer?.phone || undefined,
        discount: Number(discount) || 0,
        tax: getTaxAmount(),
        amountPaid: paid,
        paymentMethod,
        notes: notes || undefined,
      });

      setLastSale(result.data);
      toast.success('Sale completed!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete sale');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCart([]);
    setCustomerSearch('');
    setSelectedCustomer(null);
    setNewCustomerName('');
    setNewCustomerPhone('');
    setSelectedItemId('');
    setSelectedVariationId('');
    setDiscount(0);
    setTaxRate(0);
    setAmountPaid('');
    setPaymentMethod('cash');
    setNotes('');
    setLastSale(null);
    loadData();
  };

  // Show receipt after sale
  if (lastSale) {
    return (
      <div className="max-w-md mx-auto">
        <div className="card">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <FaMoneyBillWave className="text-3xl text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Sale Completed!</h2>
            <p className="text-gray-500">{lastSale.invoiceNumber}</p>
          </div>

          <div className="border-t border-b py-4 space-y-2 mb-4">
            {lastSale.items?.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <div>
                  <span className="font-medium">{item.inventoryItem?.name}</span>
                  <span className="text-gray-500 ml-2">x{item.quantity}</span>
                </div>
                <div className="text-right">
                  <span className="font-medium">${Number(item.totalPrice).toFixed(2)}</span>
                  <p className="text-xs text-green-600">+${Number(item.profit || 0).toFixed(2)} profit</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1 mb-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>${Number(lastSale.subtotal).toFixed(2)}</span>
            </div>
            {Number(lastSale.discount) > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-${Number(lastSale.discount).toFixed(2)}</span>
              </div>
            )}
            {Number(lastSale.tax) > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>${Number(lastSale.tax).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg border-t pt-2">
              <span>Total</span>
              <span>${Number(lastSale.totalAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-green-600 font-bold">
              <span>Total Profit</span>
              <span>${Number(lastSale.profit || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Paid</span>
              <span>${Number(lastSale.amountPaid).toFixed(2)}</span>
            </div>
            {Number(lastSale.changeAmount) > 0 && (
              <div className="flex justify-between text-green-600 font-bold">
                <span>Change</span>
                <span>${Number(lastSale.changeAmount).toFixed(2)}</span>
              </div>
            )}
          </div>

          <div className="flex space-x-3">
            <button onClick={resetForm} className="flex-1 btn-primary py-3">
              New Sale
            </button>
            <button onClick={() => navigate('/sales')} className="flex-1 btn-secondary py-3">
              View Sales
            </button>
          </div>
        </div>
      </div>
    );
  }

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
        <button onClick={() => navigate('/')} className="mr-4 text-gray-600 hover:text-gray-900">
          <FaArrowLeft className="text-xl" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Point of Sale</h1>
          <p className="text-gray-500">Sell products from inventory</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Selection */}
        <div className="lg:col-span-2">
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-4">Add Product</h2>

            {/* Customer Selection */}
            <div className="mb-4" ref={customerRef}>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
              <div className="relative">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FaUser className="absolute left-3 top-3 text-gray-400" />
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => handleCustomerSearch(e.target.value)}
                      onFocus={() => customerSearch && setShowCustomerDropdown(true)}
                      placeholder="Search customer or type new name..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={selectWalkIn}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm transition"
                  >
                    Walk-in
                  </button>
                </div>

                {/* Customer Dropdown */}
                {showCustomerDropdown && customers.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {customers.map(c => (
                      <div
                        key={c.id}
                        onClick={() => selectCustomer(c)}
                        className="px-4 py-2 hover:bg-blue-50 cursor-pointer border-b last:border-0"
                      >
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-gray-500">{c.phone || c.email || 'No contact info'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* New Customer Fields (if typing new name) */}
              {!selectedCustomer && customerSearch && !showCustomerDropdown && (
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="New customer name"
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                  <input
                    type="text"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
              )}

              {/* Selected Customer Badge */}
              {selectedCustomer && (
                <div className="mt-2 inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                  <FaUser className="text-xs" />
                  <span>{selectedCustomer.name}</span>
                  <button onClick={() => { setSelectedCustomer(null); setCustomerSearch(''); }} className="text-blue-600 hover:text-blue-900">×</button>
                </div>
              )}
            </div>

            {/* Product Selection */}
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                <SearchableDropdown
                  fetchFn={(search) => getInventoryItems(search ? { search } : undefined)}
                  value={selectedItemId}
                  onChange={(val) => { setSelectedItemId(val); setSelectedVariationId(''); }}
                  placeholder="Search product..."
                  getOptionLabel={(item) => `${item.name} - $${Number(item.price).toFixed(2)} (${item.quantity} in stock)${item.hasVariations && item.variations?.length > 0 ? ` [${item.variations.length} variations]` : ''}`}
                  getOptionValue={(item) => item.id}
                />
              </div>

              {/* Variation selector */}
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
                    {selItem.variations.filter(v => v.quantity > 0).map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} - ${v.price ? Number(v.price).toFixed(2) : Number(selItem.price).toFixed(2)} ({v.quantity} in stock)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="w-28">
                <label className="block text-sm font-medium text-gray-700 mb-1">Qty</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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

          {/* Cart */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">
              <FaShoppingCart className="inline mr-2" />
              Cart ({cart.length})
            </h2>
            {cart.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No products added yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {cart.map(item => (
                      <tr key={item.cartKey}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-gray-500 inline-block whitespace-nowrap">{item.sku} | {item.stock} in stock</p>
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
                              className="w-20 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-1">
                            <button onClick={() => updateCartQuantity(item.cartKey, item.quantity - 1)} className="p-1 rounded hover:bg-gray-100">
                              <FaMinus className="text-xs" />
                            </button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <button onClick={() => updateCartQuantity(item.cartKey, item.quantity + 1)} className="p-1 rounded hover:bg-gray-100">
                              <FaPlus className="text-xs" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">${item.totalPrice.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => removeFromCart(item.cartKey)} className="text-red-600 hover:text-red-900">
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

        {/* Checkout */}
        <div>
          <div className="card sticky top-6">
            <h2 className="text-xl font-semibold mb-4">Checkout</h2>

            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span>${getSubtotal().toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Discount ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-24 px-2 py-1 border border-gray-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Tax (%)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-24 px-2 py-1 border border-gray-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {getDiscountAmount() > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-${getDiscountAmount().toFixed(2)}</span>
                </div>
              )}
              {getTaxAmount() > 0 && (
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span>${getTaxAmount().toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between font-bold text-xl border-t pt-3 mt-3">
                <span>Total</span>
                <span>${getTotal().toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount Paid ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={getTotal().toFixed(2)}
                />
              </div>

              {Number(amountPaid) > 0 && (
                <div className="flex justify-between text-sm bg-green-50 p-2 rounded">
                  <span className="text-green-700">Change</span>
                  <span className="font-bold text-green-700">${getChange().toFixed(2)}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Optional"
                />
              </div>

              <button
                type="submit"
                disabled={cart.length === 0 || submitting}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaMoneyBillWave className="mr-2" />
                {submitting ? 'Processing...' : `Complete Sale - $${getTotal().toFixed(2)}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SalesForm;
