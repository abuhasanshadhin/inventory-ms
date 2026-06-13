import React from 'react';
import { FaPrint, FaTimes, FaExternalLinkAlt } from 'react-icons/fa';

function InvoicePrint({ sale, organization, onClose }) {
    const html = getInvoiceHTML(sale, organization);

    const handlePrint = () => {
        const printWin = window.open('', '_blank', 'width=900,height=700');
        if (!printWin) {
            alert('Please allow popups to print invoices');
            return;
        }
        printWin.document.write(html);
        printWin.document.close();
        printWin.onload = function () {
            printWin.focus();
            printWin.print();
        };
    };

    const handleOpen = () => {
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    };

    // Extract body content for preview (keep styles in body)
    const bodyMatch = html.match(/<body>([\s\S]*)<\/body>/);
    const previewHTML = bodyMatch ? bodyMatch[1] : html;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-900">Invoice {sale.invoiceNumber}</h2>
                    <div className="flex items-center gap-2">
                        <button onClick={handlePrint} className="btn-primary !py-2 !px-4"><FaPrint className="text-xs" /> Print</button>
                        <button onClick={handleOpen} className="btn-secondary !py-2 !px-4"><FaExternalLinkAlt className="text-xs" /> Open</button>
                        <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"><FaTimes /></button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                    <style>{invoiceScopedCSS}</style>
                    <div className="inv-root" dangerouslySetInnerHTML={{ __html: previewHTML }} />
                </div>
            </div>
        </div>
    );
}

// Scoped CSS for invoice preview (prefixed with .inv-root to avoid conflicts)
const invoiceScopedCSS = `
.inv-root { font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif; color:#333; line-height:1.6; }
.inv-root .invoice { max-width:800px; margin:0 auto; background:white; padding:48px; border-radius:12px; }
.inv-root .header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:40px; padding-bottom:20px; border-bottom:3px solid #4f46e5; }
.inv-root .company h1 { font-size:28px; color:#4f46e5; font-weight:700; margin:0; }
.inv-root .company p { font-size:13px; color:#666; margin:2px 0; }
.inv-root .inv-title { text-align:right; }
.inv-root .inv-title h2 { font-size:36px; color:#4f46e5; font-weight:300; text-transform:uppercase; letter-spacing:4px; margin:0; }
.inv-root .inv-title .num { font-size:14px; color:#666; margin-top:4px; }
.inv-root .inv-title .date { font-size:13px; color:#999; }
.inv-root .details { display:flex; justify-content:space-between; margin-bottom:30px; }
.inv-root .col { width:48%; }
.inv-root .col h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; margin-top:0; }
.inv-root .col .name { font-weight:600; font-size:16px; color:#333; }
.inv-root .col p { font-size:14px; margin-bottom:4px; color:#555; }
.inv-root table { width:100%; border-collapse:collapse; margin-bottom:30px; }
.inv-root thead { background:#f8fafc; }
.inv-root th { padding:12px 16px; text-align:left; font-size:12px; text-transform:uppercase; color:#666; letter-spacing:1px; border-bottom:2px solid #e2e8f0; }
.inv-root th:last-child, .inv-root td:last-child { text-align:right; }
.inv-root td { padding:12px 16px; font-size:14px; border-bottom:1px solid #f1f5f9; }
.inv-root .item-name { font-weight:500; }
.inv-root .item-sku { font-size:12px; color:#999; margin-top:2px; }
.inv-root .totals { display:flex; justify-content:flex-end; }
.inv-root .totals-table { width:300px; }
.inv-root .t-row { display:flex; justify-content:space-between; padding:8px 16px; font-size:14px; }
.inv-root .t-row.total { background:#4f46e5; color:white; font-weight:700; font-size:18px; padding:16px; margin-top:8px; border-radius:8px; }
.inv-root .payment { display:flex; justify-content:space-between; margin-top:30px; padding-top:20px; border-top:1px solid #e2e8f0; }
.inv-root .payment h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; margin-top:0; }
.inv-root .payment p { font-size:14px; margin:0; }
.inv-root .notes { margin-top:20px; padding:16px; background:#f8fafc; border-radius:8px; }
.inv-root .notes h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; margin-top:0; }
.inv-root .notes p { font-size:13px; color:#666; margin:0; }
.inv-root .footer { margin-top:40px; padding-top:20px; border-top:1px solid #e2e8f0; text-align:center; }
.inv-root .footer p { font-size:12px; color:#999; margin:0; }
`;

function getInvoiceHTML(sale, organization) {
    const orgName = organization?.name || 'InventoryMS';
    const orgAddress = organization?.address || '';
    const orgPhone = organization?.phone || '';
    const orgEmail = organization?.email || '';

    const itemsHTML = (sale.items || []).map((item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>
        <div class="item-name">${item.inventoryItem?.name || 'Item'}</div>
        ${item.variation ? `<div class="item-sku">Variant: ${item.variation.name}</div>` : ''}
        ${item.inventoryItem?.sku ? `<div class="item-sku">SKU: ${item.inventoryItem.sku}</div>` : ''}
      </td>
      <td>${item.quantity}</td>
      <td>$${Number(item.unitPrice).toFixed(2)}</td>
      <td>$${Number(item.totalPrice).toFixed(2)}</td>
    </tr>
  `).join('');

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Invoice ${sale.invoiceNumber}</title>
</head>
<body>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif; color:#333; line-height:1.6; padding:40px; background:#f8fafc; }
.invoice { max-width:800px; margin:0 auto; background:white; padding:48px; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,.1); }
.header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:40px; padding-bottom:20px; border-bottom:3px solid #4f46e5; }
.company h1 { font-size:28px; color:#4f46e5; font-weight:700; }
.company p { font-size:13px; color:#666; margin:2px 0; }
.inv-title { text-align:right; }
.inv-title h2 { font-size:36px; color:#4f46e5; font-weight:300; text-transform:uppercase; letter-spacing:4px; }
.inv-title .num { font-size:14px; color:#666; margin-top:4px; }
.inv-title .date { font-size:13px; color:#999; }
.details { display:flex; justify-content:space-between; margin-bottom:30px; }
.col { width:48%; }
.col h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; }
.col .name { font-weight:600; font-size:16px; color:#333; }
.col p { font-size:14px; margin-bottom:4px; color:#555; }
table { width:100%; border-collapse:collapse; margin-bottom:30px; }
thead { background:#f8fafc; }
th { padding:12px 16px; text-align:left; font-size:12px; text-transform:uppercase; color:#666; letter-spacing:1px; border-bottom:2px solid #e2e8f0; }
th:last-child, td:last-child { text-align:right; }
td { padding:12px 16px; font-size:14px; border-bottom:1px solid #f1f5f9; }
.item-name { font-weight:500; }
.item-sku { font-size:12px; color:#999; margin-top:2px; }
.totals { display:flex; justify-content:flex-end; }
.totals-table { width:300px; }
.t-row { display:flex; justify-content:space-between; padding:8px 16px; font-size:14px; }
.t-row.total { background:#4f46e5; color:white; font-weight:700; font-size:18px; padding:16px; margin-top:8px; border-radius:8px; }
.payment { display:flex; justify-content:space-between; margin-top:30px; padding-top:20px; border-top:1px solid #e2e8f0; }
.payment h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; }
.payment p { font-size:14px; }
.notes { margin-top:20px; padding:16px; background:#f8fafc; border-radius:8px; }
.notes h3 { font-size:12px; text-transform:uppercase; color:#999; letter-spacing:2px; margin-bottom:8px; }
.notes p { font-size:13px; color:#666; }
.footer { margin-top:40px; padding-top:20px; border-top:1px solid #e2e8f0; text-align:center; }
.footer p { font-size:12px; color:#999; }
@media print { body{padding:0;background:white;} .invoice{box-shadow:none;padding:20px;} }
</style>
<div class="invoice">
  <div class="header">
    <div class="company">
      <h1>${orgName}</h1>
      ${orgAddress ? `<p>${orgAddress}</p>` : ''}
      ${orgPhone ? `<p>📞 ${orgPhone}</p>` : ''}
      ${orgEmail ? `<p>✉ ${orgEmail}</p>` : ''}
    </div>
    <div class="inv-title">
      <h2>Invoice</h2>
      <div class="num">${sale.invoiceNumber}</div>
      <div class="date">${new Date(sale.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
    </div>
  </div>
  <div class="details">
    <div class="col">
      <h3>Bill To</h3>
      <p class="name">${sale.customer?.name || 'Walk-in Customer'}</p>
      ${sale.customer?.email ? `<p>${sale.customer.email}</p>` : ''}
      ${sale.customer?.phone ? `<p>${sale.customer.phone}</p>` : ''}
    </div>
    <div class="col">
      <h3>Invoice Details</h3>
      <p><strong>Invoice #:</strong> ${sale.invoiceNumber}</p>
      <p><strong>Date:</strong> ${new Date(sale.createdAt).toLocaleDateString()}</p>
      <p><strong>Status:</strong> ${(sale.status || 'completed').charAt(0).toUpperCase() + (sale.status || 'completed').slice(1)}</p>
      <p><strong>Served by:</strong> ${sale.user?.fullName || 'Staff'}</p>
    </div>
  </div>
  <table>
    <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
    <tbody>${itemsHTML}</tbody>
  </table>
  <div class="totals">
    <div class="totals-table">
      <div class="t-row"><span>Subtotal</span><span>$${Number(sale.subtotal || 0).toFixed(2)}</span></div>
      ${Number(sale.discount) > 0 ? `<div class="t-row" style="color:#16a34a"><span>Discount</span><span>-$${Number(sale.discount).toFixed(2)}</span></div>` : ''}
      ${Number(sale.tax) > 0 ? `<div class="t-row"><span>Tax</span><span>$${Number(sale.tax).toFixed(2)}</span></div>` : ''}
      <div class="t-row total"><span>Total</span><span>$${Number(sale.totalAmount).toFixed(2)}</span></div>
    </div>
  </div>
  <div class="payment">
    <div><h3>Payment Method</h3><p>${(sale.paymentMethod || 'Cash').charAt(0).toUpperCase() + (sale.paymentMethod || 'cash').slice(1)}</p></div>
    <div style="text-align:right"><h3>Amount Paid</h3><p>$${Number(sale.amountPaid || sale.totalAmount).toFixed(2)}</p>
    ${Number(sale.changeAmount) > 0 ? `<p><strong>Change:</strong> $${Number(sale.changeAmount).toFixed(2)}</p>` : ''}</div>
  </div>
  ${sale.notes ? `<div class="notes"><h3>Notes</h3><p>${sale.notes}</p></div>` : ''}
  <div class="footer"><p>Thank you for your business!</p><p style="margin-top:8px;color:#bbb;">Generated by ${orgName} — ${new Date().toLocaleDateString()}</p></div>
</div>
</body>
</html>`;
}

export default InvoicePrint;
