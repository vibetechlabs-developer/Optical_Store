import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";
import { Input } from "./ui/Input";

const formatCurrency = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const formatDate = (value) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function BillHistoryPanel({ bills = [], stores = [] }) {
  const [query, setQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const paymentOptions = useMemo(() => {
    const methods = [...new Set(bills.map((bill) => bill.paymentMethod).filter(Boolean))];
    return ["all", ...methods];
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bills.filter((bill) => {
      const matchQuery =
        !q ||
        bill.invoiceNumber?.toLowerCase().includes(q) ||
        bill.customerName?.toLowerCase().includes(q) ||
        String(bill.storeId || "").includes(q);
      const matchPayment = paymentFilter === "all" || bill.paymentMethod === paymentFilter;
      return matchQuery && matchPayment;
    });
  }, [bills, query, paymentFilter]);

  const totalRevenue = filteredBills.reduce((sum, bill) => sum + Number(bill.grandTotal || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[var(--c-text)]">Bill History</h2>
        <p className="text-sm text-[var(--c-text-muted)]">Track generated invoices with quick filters and totals.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Bills</p><p className="text-2xl font-semibold">{filteredBills.length}</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Revenue</p><p className="text-2xl font-semibold">{formatCurrency(totalRevenue)}</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Avg Bill</p><p className="text-2xl font-semibold">{formatCurrency(filteredBills.length ? totalRevenue / filteredBills.length : 0)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoice Log</CardTitle>
          <CardDescription>Search by invoice, customer, or store.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            <Input placeholder="Search invoice/customer/store..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="form-select md:col-span-1" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              {paymentOptions.map((option) => (
                <option key={option} value={option}>
                  {option === "all" ? "All payment methods" : option}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-md border border-[var(--c-border)]">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[var(--c-card-inner)]">
                <tr className="border-b border-[var(--c-border)] text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill) => (
                  <tr key={bill.id} className="border-b border-[var(--c-border)]">
                    <td className="px-4 py-3 font-medium">{bill.invoiceNumber}</td>
                    <td className="px-4 py-3">{formatDate(bill.issuedAt)}</td>
                    <td className="px-4 py-3">{bill.customerName || "Walk-in Customer"}</td>
                    <td className="px-4 py-3">{stores.find((s) => Number(s.id) === Number(bill.storeId))?.name || `Store #${bill.storeId}`}</td>
                    <td className="px-4 py-3">{bill.itemsCount || 0}</td>
                    <td className="px-4 py-3">{bill.paymentMethod || "-"}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(bill.grandTotal)}</td>
                  </tr>
                ))}
                {!filteredBills.length && (
                  <tr>
                    <td className="px-4 py-10 text-center text-[var(--c-text-muted)]" colSpan={7}>
                      No bill history found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
