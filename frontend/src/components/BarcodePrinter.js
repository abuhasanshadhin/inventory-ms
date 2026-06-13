import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaPrint, FaPlus, FaTrash, FaBarcode, FaSearch, FaTag, FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { getInventoryItems } from '../services/api';
import { toast } from 'react-toastify';
import Barcode from 'react-barcode';
import JsBarcode from 'jsbarcode';

const LABEL_SIZES = [
  { key: 'small', label: 'Small (50×30mm)', desc: '3 columns, compact', cols: 3, barcodeH: 40, barcodeW: 1.2, fontSize: 9, nameSize: 9, priceSize: 11, skuSize: 7 },
  { key: 'medium', label: 'Medium (60×40mm)', desc: '3 columns, standard', cols: 3, barcodeH: 50, barcodeW: 1.5, fontSize: 11, nameSize: 11, priceSize: 13, skuSize: 9 },
  { key: 'large', label: 'Large (80×50mm)', desc: '2 columns, spacious', cols: 2, barcodeH: 60, barcodeW: 1.8, fontSize: 13, nameSize: 13, priceSize: 15, skuSize: 10 },
];

export default function BarcodePrinter() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [labelSize, setLabelSize] = useState('medium');
  const [showPrice, setShowPrice] = useState(true);
  const [showSku, setShowSku] = useState(true);
  const [copies, setCopies] = useState(1);
  const [loading, setLoading] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const res = await getInventoryItems({ limit: 999 });
      const result = res.data;
      setItems(Array.isArray(result) ? result : result.data || []);
    } catch (error) {
      toast.error('Failed to load items');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.barcode && item.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const addItem = (item) => {
    if (selectedItems.find((s) => s.id === item.id)) return;
    setSelectedItems((prev) => [...prev, { ...item, qty: 1 }]);
    setSearchTerm('');
  };

  const removeItem = (id) => {
    setSelectedItems((prev) => prev.filter((s) => s.id !== id));
  };

  const updateItemQty = (id, qty) => {
    setSelectedItems((prev) => prev.map((s) => (s.id === id ? { ...s, qty: Math.max(1, parseInt(qty) || 1) } : s)));
  };

  const addAllVisible = () => {
    const toAdd = filteredItems.filter((item) => !selectedItems.find((s) => s.id === item.id));
    if (toAdd.length === 0) {
      toast.info('All visible items already added');
      return;
    }
    setSelectedItems((prev) => [...prev, ...toAdd.map((item) => ({ ...item, qty: 1 }))]);
    toast.success(`Added ${toAdd.length} items`);
  };

  const handlePrint = () => {
    try {
      const gridCols = size.cols;

      // Pre-render each barcode as an inline SVG string, scaled to label size
      const barcodeSvgs = labelList.map((item) => {
        const value = item.barcode || item.sku;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        try {
          JsBarcode(svg, value, {
            format: 'CODE128',
            width: size.barcodeW,
            height: size.barcodeH,
            fontSize: size.fontSize,
            margin: 3,
            displayValue: false,
            background: 'transparent',
          });
        } catch (e) {
          svg.innerHTML = `<text x="10" y="30" font-size="${size.fontSize}" font-family="monospace">${value}</text>`;
        }
        return new XMLSerializer().serializeToString(svg);
      });

      // Build label HTML with inline SVGs, scaled to label size
      const labelsHtml = labelList.map((item, i) => `
        <div class="label">
          <div class="name" style="font-size:${size.nameSize}px">${item.name}</div>
          <div class="barcode-wrap">${barcodeSvgs[i]}</div>
          ${showSku ? `<div class="sku" style="font-size:${size.skuSize}px">${item.sku}</div>` : ''}
          ${showPrice ? `<div class="price" style="font-size:${size.priceSize}px">$${parseFloat(item.price).toFixed(2)}</div>` : ''}
        </div>
      `).join('');

      // Create a full-page overlay with print content
      const overlay = document.createElement('div');
      overlay.id = 'print-overlay';
      overlay.innerHTML = `
        <style>
          @media print {
            body > *:not(#print-overlay) { display: none !important; }
            #print-overlay { display: block !important; position: static !important; width: 100% !important; height: auto !important; background: white !important; z-index: auto !important; overflow: visible !important; }
            #print-overlay .grid { overflow: visible !important; }
            #print-overlay .label { break-inside: avoid; page-break-inside: avoid; }
          }
          #print-overlay { display: none; }
          #print-overlay .grid { display: grid; grid-template-columns: repeat(${gridCols}, 1fr); gap: 8px; padding: 8px; }
          #print-overlay .label { border: 1px solid #ccc; border-radius: 4px; padding: 4px; text-align: center; page-break-inside: avoid; overflow: hidden; max-width: 100%; }
          #print-overlay .name { font-weight: 700; margin-bottom: 2px; font-family: Arial, sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          #print-overlay .barcode-wrap { display: flex; justify-content: center; margin: 2px 0; overflow: hidden; }
          #print-overlay .barcode-wrap svg { max-width: 100%; height: auto; }
          #print-overlay .sku { color: #666; font-family: monospace; margin-top: 1px; }
          #print-overlay .price { font-weight: 700; margin-top: 1px; font-family: Arial, sans-serif; }
        </style>
        <div class="grid">${labelsHtml}</div>
      `;
      document.body.appendChild(overlay);

      // Trigger print
      window.print();

      // Remove overlay after print dialog closes
      const removeOverlay = () => {
        const el = document.getElementById('print-overlay');
        if (el) el.remove();
      };
      window.addEventListener('focus', () => setTimeout(removeOverlay, 500), { once: true });
      setTimeout(removeOverlay, 30000);
    } catch (err) {
      toast.error('Print failed: ' + err.message);
      const el = document.getElementById('print-overlay');
      if (el) el.remove();
    }
  };

  const size = LABEL_SIZES.find((s) => s.key === labelSize);

  // Build the flat list of labels (respecting qty per item and copies)
  const labelList = [];
  selectedItems.forEach((item) => {
    for (let i = 0; i < item.qty * copies; i++) {
      labelList.push(item);
    }
  });

  return (
    <div>
      {/* ─── Screen UI ─── */}
      <div>
        <div className="flex items-center mb-6">
          <button onClick={() => navigate(-1)} className="mr-4 text-gray-600 hover:text-gray-900">
            <FaArrowLeft className="text-xl" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <FaBarcode className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Barcode Printer</h1>
              <p className="text-sm text-gray-500">Generate and print product barcode labels</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ─── Left: Product Search + Selected ─── */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search bar */}
            <div className="card-flat">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input-field pl-10"
                    placeholder="Search by name, SKU, or barcode..."
                  />
                </div>
                <button onClick={addAllVisible} className="btn-secondary whitespace-nowrap flex items-center gap-2">
                  <FaPlus className="text-sm" /> Add All Visible
                </button>
              </div>

              {/* Search results dropdown */}
              {searchTerm && (
                <div className="mt-2 max-h-60 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
                  {filteredItems.length === 0 ? (
                    <div className="p-4 text-center text-gray-500 text-sm">No items found</div>
                  ) : (
                    filteredItems.slice(0, 20).map((item) => {
                      const isSelected = selectedItems.find((s) => s.id === item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => addItem(item)}
                          disabled={!!isSelected}
                          className={`w-full flex items-center justify-between px-4 py-3 text-left transition hover:bg-gray-50 ${isSelected ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                            <p className="text-xs text-gray-500">
                              SKU: {item.sku}
                              {item.barcode && ` • Barcode: ${item.barcode}`}
                            </p>
                          </div>
                          <span className="text-xs text-teal-600 font-medium">
                            ${parseFloat(item.price).toFixed(2)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Selected items table */}
            <div className="card-flat">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">
                  Selected Items ({selectedItems.length})
                </h3>
                {selectedItems.length > 0 && (
                  <button
                    onClick={() => setSelectedItems([])}
                    className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1"
                  >
                    <FaTrash className="text-xs" /> Clear All
                  </button>
                )}
              </div>

              {selectedItems.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <FaBarcode className="text-4xl mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Search and add products above to print barcode labels</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500 uppercase border-b border-gray-100">
                        <th className="pb-2 font-medium">Product</th>
                        <th className="pb-2 font-medium">SKU</th>
                        <th className="pb-2 font-medium">Price</th>
                        <th className="pb-2 font-medium text-center">Labels</th>
                        <th className="pb-2 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {selectedItems.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50/50">
                          <td className="py-2.5 font-medium text-gray-900">{item.name}</td>
                          <td className="py-2.5 text-gray-500 font-mono text-xs">{item.sku}</td>
                          <td className="py-2.5 text-gray-700">${parseFloat(item.price).toFixed(2)}</td>
                          <td className="py-2.5 text-center">
                            <input
                              type="number"
                              min="1"
                              max="99"
                              value={item.qty}
                              onChange={(e) => updateItemQty(item.id, e.target.value)}
                              className="w-16 text-center input-field py-1 px-2 text-sm"
                            />
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              onClick={() => removeItem(item.id)}
                              className="text-gray-400 hover:text-red-500 transition"
                            >
                              <FaTrash className="text-sm" />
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

          {/* ─── Right: Settings + Preview ─── */}
          <div className="space-y-4 relative z-10">
            {/* Print button — at the top so nothing overlaps it */}
            <button
              onClick={handlePrint}
              disabled={selectedItems.length === 0}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${selectedItems.length > 0
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
            >
              <FaPrint /> Print Labels ({labelList.length})
            </button>

            {/* Print settings — accordion */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden transition-all duration-200">
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50/50 transition"
              >
                <span className="flex items-center gap-2 font-semibold text-gray-900">
                  <FaTag className="text-teal-500" /> Label Settings
                </span>
                <span className="text-gray-400 transition-transform duration-200" style={{ transform: settingsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  <FaChevronDown className="text-sm" />
                </span>
              </button>

              <div className="overflow-hidden transition-all duration-300" style={{ maxHeight: settingsOpen ? '600px' : '0', opacity: settingsOpen ? 1 : 0 }}>
                <div className="px-6 pb-6 pt-2 space-y-4 border-t border-gray-100">
                  <div>
                    <label className="label">Label Size</label>
                    <div className="space-y-2">
                      {LABEL_SIZES.map((s) => (
                        <label
                          key={s.key}
                          className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${labelSize === s.key
                              ? 'border-teal-500 bg-teal-50'
                              : 'border-gray-200 hover:border-gray-300'
                            }`}
                        >
                          <input
                            type="radio"
                            name="labelSize"
                            value={s.key}
                            checked={labelSize === s.key}
                            onChange={() => setLabelSize(s.key)}
                            className="text-teal-500 focus:ring-teal-500"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{s.label}</p>
                            <p className="text-xs text-gray-500">{s.desc}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">Copies of Each Label</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={copies}
                      onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value) || 1))}
                      className="input-field"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="label">Display Options</label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPrice}
                        onChange={(e) => setShowPrice(e.target.checked)}
                        className="rounded text-teal-500 focus:ring-teal-500"
                      />
                      <span className="text-sm text-gray-700">Show Price</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showSku}
                        onChange={(e) => setShowSku(e.target.checked)}
                        className="rounded text-teal-500 focus:ring-teal-500"
                      />
                      <span className="text-sm text-gray-700">Show SKU</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Live preview */}
            <div className="card-flat overflow-hidden">
              <h3 className="font-semibold text-gray-900 mb-3">Preview</h3>
              {selectedItems.length === 0 ? (
                <div className="text-center py-6 text-gray-400 text-sm">Add items to see preview</div>
              ) : (
                <div className="border border-dashed border-gray-300 rounded-xl p-3 bg-gray-50/50 max-h-80 overflow-y-auto">
                  <div
                    className="barcode-grid"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${size.cols}, 1fr)`,
                      gap: '8px',
                    }}
                  >
                    {selectedItems.slice(0, 4).map((item) => (
                      <LabelCard key={item.id} item={item} size={size} showPrice={showPrice} showSku={showSku} />
                    ))}
                  </div>
                  {selectedItems.length > 4 && (
                    <p className="text-xs text-gray-500 text-center mt-2">
                      + {selectedItems.length - 4} more items
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Screen preview label card ─── */
function LabelCard({ item, size, showPrice, showSku }) {
  const barcodeValue = item.barcode || item.sku;
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-2 text-center" style={{ minWidth: 0 }}>
      <p className="text-[10px] font-semibold text-gray-900 truncate leading-tight mb-1">{item.name}</p>
      <div className="flex justify-center">
        <Barcode
          value={barcodeValue}
          width={1}
          height={30}
          fontSize={8}
          margin={0}
          background="transparent"
          displayValue={false}
        />
      </div>
      {showSku && <p className="text-[8px] text-gray-500 font-mono leading-tight">{item.sku}</p>}
      {showPrice && (
        <p className="text-[10px] font-bold text-gray-900 leading-tight">${parseFloat(item.price).toFixed(2)}</p>
      )}
    </div>
  );
}


