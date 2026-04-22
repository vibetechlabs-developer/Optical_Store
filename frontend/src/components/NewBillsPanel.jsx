import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { jsPDF } from "jspdf";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Badge } from "./ui/Badge";
import { Download, Minus, Plus, Receipt, Search, Trash2, UserPlus, X } from "lucide-react";

const GST_RATE = 0.18;

const fallbackProducts = [
  { id: 1, name: "Ray-Ban Aviator Classic", sku: "RB-3025", selling_price: 5490, category: "Frames", total_stock: 12 },
  { id: 2, name: "Zeiss Progressive Lens", sku: "ZS-PROG-1.5", selling_price: 8500, category: "Lenses", total_stock: 45 },
  { id: 3, name: "Oakley Holbrook", sku: "OK-HLB-01", selling_price: 6200, category: "Sunglasses", total_stock: 8 },
];

const formatCurrency = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const formatCurrencyPdf = (value) => `INR ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const formatDate = (date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
function billingFirstError(data) {
  if (!data || typeof data !== "object") return "Could not save customer.";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) return String(data.detail[0]);
  const key = Object.keys(data)[0];
  const val = data[key];
  if (Array.isArray(val)) return String(val[0]);
  if (typeof val === "string") return val;
  return "Could not save customer.";
}

const getStoreStock = (product, selectedStoreId) => {
  if (!selectedStoreId) return Number(product.total_stock ?? product.stock ?? 0);
  const inventory = (product.store_inventories || []).find(
    (entry) =>
      Number(entry.store_id) === Number(selectedStoreId) ||
      Number(entry.store) === Number(selectedStoreId)
  );
  return Number(inventory?.stock ?? 0);
};

export default function NewBillsPanel({
  products,
  customers = [],
  selectedStoreId,
  onCheckOtherStores,
  onBillGenerated,
  onBillSaved,
  onCheckoutBill,
  onCreateCustomer,
  prefilledCustomer,
}) {
  const [query, setQuery] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState(
    `${prefilledCustomer?.first_name || ""} ${prefilledCustomer?.last_name || ""}`.trim() || "Walk-in Customer"
  );
  const [customerPhone, setCustomerPhone] = useState(prefilledCustomer?.phone || "");
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [notes, setNotes] = useState("");
  const [lastBill, setLastBill] = useState(null);
  const [invoiceCounter, setInvoiceCounter] = useState(1);
  const [processingCheckout, setProcessingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [quickCustomerOpen, setQuickCustomerOpen] = useState(false);
  const [qcFirst, setQcFirst] = useState("");
  const [qcLast, setQcLast] = useState("");
  const [qcPhone, setQcPhone] = useState("");
  const [qcEmail, setQcEmail] = useState("");
  const [qcBusy, setQcBusy] = useState(false);
  const [qcError, setQcError] = useState("");

  const safeCustomers = useMemo(() => (Array.isArray(customers) ? customers : []), [customers]);

  const catalog = products?.length ? products : fallbackProducts;
  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.sku?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q)
    );
  }, [catalog, query]);
  const selectableProducts = filteredProducts;
  const selectedProduct = useMemo(
    () => selectableProducts.find((item) => String(item.id) === String(selectedProductId)),
    [selectableProducts, selectedProductId]
  );
  useEffect(() => {
    if (!selectedProductId) return;
    const stillAvailable = selectableProducts.some((item) => String(item.id) === String(selectedProductId));
    if (!stillAvailable) setSelectedProductId("");
  }, [selectedProductId, selectableProducts]);

  useEffect(() => {
    if (!prefilledCustomer?.id) return;
    setCustomerName(`${prefilledCustomer.first_name || ""} ${prefilledCustomer.last_name || ""}`.trim() || "Walk-in Customer");
    setCustomerPhone(prefilledCustomer.phone || "");
  }, [prefilledCustomer]);

  useEffect(() => {
    if (!quickCustomerOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setQuickCustomerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [quickCustomerOpen]);

  const closeQuickCustomerModal = useCallback(() => {
    setQuickCustomerOpen(false);
    setQcError("");
  }, []);

  const submitQuickCustomer = async (e) => {
    e.preventDefault();
    if (!onCreateCustomer || qcBusy) return;
    const first = qcFirst.trim();
    const phone = qcPhone.trim();
    if (!first || !phone) {
      setQcError("First name and phone are required.");
      return;
    }
    const norm = (p) => (p || "").replace(/\s/g, "");
    if (safeCustomers.some((c) => norm(c.phone) === norm(phone))) {
      setQcError("This phone is already registered.");
      return;
    }
    setQcBusy(true);
    setQcError("");
    try {
      const created = await onCreateCustomer({
        first_name: first,
        last_name: qcLast.trim(),
        phone,
        email: qcEmail.trim(),
      });
      const displayName = `${created?.first_name || first} ${created?.last_name || qcLast.trim()}`.trim();
      setCustomerName(displayName || first);
      setCustomerPhone(created?.phone || phone);
      setQcFirst("");
      setQcLast("");
      setQcPhone("");
      setQcEmail("");
      setQuickCustomerOpen(false);
    } catch (err) {
      setQcError(billingFirstError(err?.response?.data));
    } finally {
      setQcBusy(false);
    }
  };

  const addItem = (product) => {
    if (checkoutError) setCheckoutError("");
    const availableStock = getStoreStock(product, selectedStoreId);
    const existing = cart.find((line) => line.productId === product.id);
    if (availableStock <= 0) {
      setCheckoutError(`${product.name}: out of stock in selected store.`);
      return;
    }
    if (existing) {
      if (existing.qty >= availableStock) {
        setCheckoutError(`${product.name}: only ${availableStock} available in selected store.`);
        return;
      }
      setCart((prev) => prev.map((line) => (line.productId === product.id ? { ...line, qty: line.qty + 1 } : line)));
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        price: Number(product.selling_price || product.price || 0),
        qty: 1,
      },
    ]);
  };

  const updateQty = (productId, nextQty) => {
    if (checkoutError) setCheckoutError("");
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((line) => line.productId !== productId));
      return;
    }
    const line = cart.find((item) => item.productId === productId);
    const product = catalog.find((item) => item.id === productId);
    const availableStock = getStoreStock(product || {}, selectedStoreId);
    if (line && nextQty > availableStock) {
      setCheckoutError(`${line.name}: only ${availableStock} available in selected store.`);
      return;
    }
    setCart((prev) => prev.map((line) => (line.productId === productId ? { ...line, qty: nextQty } : line)));
  };

  const subtotal = cart.reduce((sum, line) => sum + line.price * line.qty, 0);
  const safeDiscount = Math.max(0, Math.min(Number(discount || 0), subtotal));
  const taxableAmount = Math.max(0, subtotal - safeDiscount);
  const tax = taxableAmount * GST_RATE;
  const grandTotal = taxableAmount + tax;

  const generateBillData = ({ invoiceNumber, issuedAt }) => {
    return {
      invoiceNumber,
      issuedAt,
      storeId: selectedStoreId || "-",
      customerName: customerName || "Walk-in Customer",
      customerPhone: customerPhone || "-",
      items: cart.map((line) => ({
        ...line,
        lineTotal: line.price * line.qty,
      })),
      subtotal,
      discount: safeDiscount,
      tax,
      grandTotal,
      paymentMethod,
      notes,
    };
  };

  const downloadBillPdf = (bill) => {
    const doc = new jsPDF();
    let y = 16;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("OPTICAL ERP INVOICE", 14, y);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Invoice: ${bill.invoiceNumber}`, 14, y);
    doc.text(`Date: ${formatDate(bill.issuedAt)}`, 120, y);
    y += 6;
    doc.text(`Store ID: ${bill.storeId}`, 14, y);
    doc.text(`Payment: ${bill.paymentMethod}`, 120, y);
    y += 8;

    doc.text(`Customer: ${bill.customerName}`, 14, y);
    y += 6;
    doc.text(`Phone: ${bill.customerPhone}`, 14, y);
    y += 8;

    doc.setDrawColor(210, 210, 210);
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(14, y, 182, 8, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Item", 16, y + 5.2);
    doc.text("Qty", 132, y + 5.2, { align: "center" });
    doc.text("Rate", 155, y + 5.2, { align: "right" });
    doc.text("Amount", 190, y + 5.2, { align: "right" });
    y += 13;
    doc.setFont("helvetica", "normal");

    bill.items.forEach((item, index) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      const itemLabel = `${index + 1}. ${item.name} (${item.sku})`;
      doc.text(itemLabel, 16, y);
      doc.text(String(item.qty), 132, y, { align: "center" });
      doc.text(formatCurrencyPdf(item.price), 155, y, { align: "right" });
      doc.text(formatCurrencyPdf(item.lineTotal), 190, y, { align: "right" });
      y += 7;
    });

    y += 2;
    doc.line(14, y, 196, y);
    y += 7;
    doc.text(`Subtotal: ${formatCurrencyPdf(bill.subtotal)}`, 14, y);
    y += 6;
    doc.text(`Discount: -${formatCurrencyPdf(bill.discount)}`, 14, y);
    y += 6;
    doc.text(`GST (18%): ${formatCurrencyPdf(bill.tax)}`, 14, y);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`Grand Total: ${formatCurrencyPdf(bill.grandTotal)}`, 14, y);
    doc.setFont("helvetica", "normal");

    if (bill.notes?.trim()) {
      y += 10;
      doc.setFontSize(10);
      doc.text(`Notes: ${bill.notes.trim()}`, 14, y);
    }

    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("Thank you for your purchase.", 14, 288);
    doc.text("This is a system-generated invoice.", 196, 288, { align: "right" });

    doc.save(`${bill.invoiceNumber}.pdf`);
  };

  const handleComplete = async () => {
    if (!selectedStoreId) {
      setCheckoutError("Please select a store before generating bill.");
      return;
    }
    if (!onCheckoutBill) {
      setCheckoutError("Billing service is not configured.");
      return;
    }
    setProcessingCheckout(true);
    setCheckoutError("");
    const bill = generateBillData({
      invoiceNumber: `INV-${String(invoiceCounter).padStart(6, "0")}`,
      issuedAt: new Date(),
    });
    try {
      await onCheckoutBill({
        store_id: Number(selectedStoreId),
        customer_name: customerName?.trim() || "",
        customer_phone: customerPhone?.trim() || "",
        payment_method: paymentMethod,
        notes: notes?.trim() || "",
        items: cart.map((line) => ({
          product_id: line.productId,
          quantity: line.qty,
        })),
      });
      const summary = `Bill ${bill.invoiceNumber} generated (${cart.length} item${cart.length > 1 ? "s" : ""}) — ${formatCurrency(grandTotal)}. Store stock updated.`;
      downloadBillPdf(bill);
      setLastBill(bill);
      if (onBillSaved) {
        onBillSaved({
          id: bill.invoiceNumber,
          invoiceNumber: bill.invoiceNumber,
          issuedAt: bill.issuedAt,
          storeId: Number(selectedStoreId),
          customerName: bill.customerName,
          customerPhone: bill.customerPhone,
          itemsCount: bill.items.length,
          subtotal: bill.subtotal,
          discount: bill.discount,
          tax: bill.tax,
          grandTotal: bill.grandTotal,
          paymentMethod: bill.paymentMethod,
          notes: bill.notes,
        });
      }
      setCart([]);
      setDiscount(0);
      setNotes("");
      setInvoiceCounter((prev) => prev + 1);
      if (onBillGenerated) onBillGenerated(summary);
    } catch (error) {
      const detail = error?.response?.data;
      if (detail?.items?.length) {
        const first = detail.items[0];
        setCheckoutError(`${first.product_name}: available ${first.available}, required ${first.required}.`);
      } else if (detail?.detail) {
        setCheckoutError(detail.detail);
      } else {
        setCheckoutError("Checkout failed. Please retry.");
      }
    } finally {
      setProcessingCheckout(false);
    }
  };

  const quickCustomerModal =
    quickCustomerOpen &&
    createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        role="presentation"
        onClick={closeQuickCustomerModal}
      >
        <div
          className="w-full max-w-md rounded-2xl border border-[var(--c-border)] bg-[var(--c-card)] p-5 text-[var(--c-text)] shadow-[var(--c-shadow-premium)]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-customer-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 id="quick-customer-title" className="text-lg font-semibold tracking-tight">
                New customer
              </h3>
              <p className="mt-1 text-sm text-[var(--c-text-muted)]">Save to directory and use on this bill.</p>
            </div>
            <button
              type="button"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
              onClick={closeQuickCustomerModal}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form className="space-y-3" onSubmit={submitQuickCustomer}>
            <Input placeholder="First name *" value={qcFirst} onChange={(e) => setQcFirst(e.target.value)} autoFocus />
            <Input placeholder="Last name" value={qcLast} onChange={(e) => setQcLast(e.target.value)} />
            <Input placeholder="Phone *" value={qcPhone} onChange={(e) => setQcPhone(e.target.value)} />
            <Input type="email" placeholder="Email" value={qcEmail} onChange={(e) => setQcEmail(e.target.value)} />
            {qcError && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{qcError}</p>}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={closeQuickCustomerModal}>
                Cancel
              </Button>
              <Button type="submit" disabled={qcBusy}>
                {qcBusy ? "Saving…" : "Save & use"}
              </Button>
            </div>
          </form>
        </div>
      </div>,
      document.body
    );

  return (
    <div className="grid grid-cols-1">
      {quickCustomerModal}
      <Card className="overflow-hidden border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card)_90%,transparent)] shadow-[0_20px_45px_rgba(0,0,0,0.28)] backdrop-blur-xl">
        <CardHeader className="border-b border-[var(--c-border)] bg-[linear-gradient(120deg,color-mix(in_srgb,var(--c-accent)_18%,transparent),color-mix(in_srgb,var(--c-accent-2)_12%,transparent),transparent)]">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[var(--c-accent)]" />
              New Bill
            </CardTitle>
            <Badge variant="primary">Store #{selectedStoreId || "-"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--c-text-muted)]" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" placeholder="Search by name, SKU, category..." />
          </div>
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--c-text-muted)]">Bill to</p>
              {onCreateCustomer ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5 self-start sm:self-auto"
                  onClick={() => {
                    setQcError("");
                    setQuickCustomerOpen(true);
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden />
                  New customer
                </Button>
              ) : null}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" />
              <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone number" />
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-[var(--c-border)] bg-[linear-gradient(145deg,color-mix(in_srgb,var(--c-accent)_8%,var(--c-card-inner)),var(--c-card-inner))] p-3">
            <select
              className="h-10 w-full rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 text-sm text-[var(--c-input-text)] outline-none focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
            >
              <option value="">Select product</option>
              {selectableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku}) - {formatCurrency(product.selling_price || product.price)} | Stock: {getStoreStock(product, selectedStoreId)}
                </option>
              ))}
            </select>
            <Button className="w-full" disabled={!selectedProduct} onClick={() => selectedProduct && addItem(selectedProduct)}>
              Add Product
            </Button>
            {!selectableProducts.length && (
              <p className="text-sm text-[var(--c-text-muted)]">No products found for this search/store.</p>
            )}
          </div>

          <div className="max-h-60 space-y-2 overflow-auto rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)]/40 p-2">
            {cart.length === 0 && <p className="py-6 text-center text-sm text-[var(--c-text-muted)]">No items added yet.</p>}
            {cart.map((line) => (
              <div key={line.productId} className="rounded-lg border border-[var(--c-border-subtle)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--c-accent)_6%,var(--c-card-inner)),var(--c-card-inner))] p-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{line.name}</p>
                    <p className="text-xs text-[var(--c-text-muted)]">{line.sku}</p>
                  </div>
                  <button
                    type="button"
                    className="rounded-md p-1 text-[var(--c-text-muted)] transition hover:bg-red-500/10 hover:text-red-500"
                    onClick={() => updateQty(line.productId, 0)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-sm">{formatCurrency(line.price)}</p>
                  <div className="flex items-center gap-2">
                    <button type="button" className="rounded-md border border-[var(--c-border)] bg-[var(--c-card-inner)] p-1 transition hover:border-[var(--c-accent)]/60 hover:text-[var(--c-accent)]" onClick={() => updateQty(line.productId, line.qty - 1)}>
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-6 text-center text-sm">{line.qty}</span>
                    <button type="button" className="rounded-md border border-[var(--c-border)] bg-[var(--c-card-inner)] p-1 transition hover:border-[var(--c-accent)]/60 hover:text-[var(--c-accent)]" onClick={() => updateQty(line.productId, line.qty + 1)}>
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            <Input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount amount" />
            <select
              className="h-10 rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 text-sm text-[var(--c-input-text)] outline-none focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option>UPI</option>
              <option>Card</option>
              <option>Cash</option>
              <option>Split</option>
            </select>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" />
          </div>

          <div className="space-y-1 rounded-xl border border-[var(--c-border)] bg-[linear-gradient(160deg,color-mix(in_srgb,var(--c-accent-2)_10%,var(--c-card-inner)),var(--c-card-inner))] p-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>- {formatCurrency(safeDiscount)}</span></div>
            <div className="flex justify-between"><span>GST (18%)</span><span>{formatCurrency(tax)}</span></div>
            <div className="mt-1 flex justify-between border-t border-[var(--c-border)] pt-1 text-base font-semibold">
              <span>Total</span><span>{formatCurrency(grandTotal)}</span>
            </div>
          </div>
          {checkoutError && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {checkoutError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="border-[var(--c-accent)]/40 hover:bg-[var(--c-accent)]/10"
              disabled={cart.length === 0}
              onClick={() => cart.forEach((item) => onCheckOtherStores?.(item.productId))}
            >
              Check Stock
            </Button>
            <Button disabled={cart.length === 0 || processingCheckout} onClick={handleComplete}>
              {processingCheckout ? "Processing..." : "Generate + Download PDF"}
            </Button>
          </div>
          <Button
            variant="secondary"
            className="w-full border border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-accent-3)_10%,var(--c-card-inner))]"
            disabled={!lastBill}
            onClick={() => lastBill && downloadBillPdf(lastBill)}
          >
            <Download className="mr-2 h-4 w-4" />
            Download Last Bill Again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
