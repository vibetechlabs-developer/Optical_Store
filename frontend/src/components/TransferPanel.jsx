import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, Plus, Truck } from "lucide-react";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const input = "form-input";
const selectInput = "form-select";

function statusVariant(status) {
  if (status === "completed") return "success";
  if (status === "approved") return "default";
  if (status === "pending") return "warning";
  return "secondary";
}

const STATUS_COLUMNS = [
  { id: "pending", title: "Pending Approval" },
  { id: "approved", title: "Approved" },
  { id: "completed", title: "Completed" },
];

export default function TransferPanel({ stores, products, transfers = [], onCreateTransfer, onApproveTransfer, onCompleteTransfer }) {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState({
    from_store: "",
    to_store: "",
    product: "",
    quantity: 1,
  });

  const sortedTransfers = useMemo(() => [...transfers].sort((a, b) => b.id - a.id), [transfers]);
  const transferGroups = useMemo(
    () =>
      STATUS_COLUMNS.map((column) => ({
        ...column,
        items: sortedTransfers.filter((transfer) => transfer.status === column.id),
      })),
    [sortedTransfers]
  );
  const kpis = useMemo(
    () => ({
      pending: sortedTransfers.filter((t) => t.status === "pending").length,
      approved: sortedTransfers.filter((t) => t.status === "approved").length,
      completed: sortedTransfers.filter((t) => t.status === "completed").length,
    }),
    [sortedTransfers]
  );

  const storeName = (id) => stores.find((s) => s.id === id)?.name ?? `#${id}`;
  const productById = (id) => products.find((p) => p.id === id);
  const productName = (id) => productById(id)?.name ?? `#${id}`;

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setActionError("");
    try {
      await onCreateTransfer({ ...form, quantity: Number(form.quantity), status: "pending" });
      setForm({ from_store: "", to_store: "", product: "", quantity: 1 });
      setShowRequestModal(false);
    } catch (error) {
      const detail = error?.response?.data?.detail;
      setActionError(detail || "Unable to create transfer request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (transferId) => {
    setActionLoadingId(transferId);
    setActionError("");
    try {
      await onApproveTransfer(transferId);
    } catch (error) {
      const detail = error?.response?.data?.detail;
      setActionError(detail || "Unable to approve transfer.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleComplete = async (transferId) => {
    setActionLoadingId(transferId);
    setActionError("");
    try {
      await onCompleteTransfer(transferId);
    } catch (error) {
      const detail = error?.response?.data?.detail;
      setActionError(detail || "Unable to mark transfer as completed.");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--c-text)]">Stock Transfers</h2>
          <p className="text-sm text-[var(--c-text-muted)]">Request, approve, and complete branch transfers with clear status tracking.</p>
        </div>
        <Button type="button" onClick={() => setShowRequestModal(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Transfer Request
        </Button>
      </div>
      {actionError && (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {actionError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-amber-500/15 p-2 text-amber-500"><Clock3 className="h-4 w-4" /></div>
            <div>
              <p className="text-xs text-[var(--c-text-muted)]">Pending</p>
              <p className="text-lg font-semibold">{kpis.pending}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-blue-500/15 p-2 text-blue-500"><Truck className="h-4 w-4" /></div>
            <div>
              <p className="text-xs text-[var(--c-text-muted)]">Approved</p>
              <p className="text-lg font-semibold">{kpis.approved}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-500"><CheckCircle2 className="h-4 w-4" /></div>
            <div>
              <p className="text-xs text-[var(--c-text-muted)]">Completed</p>
              <p className="text-lg font-semibold">{kpis.completed}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {transferGroups.map((group) => (
          <Card key={group.id}>
            <CardHeader>
              <CardTitle className="text-base">{group.title}</CardTitle>
              <CardDescription>{group.items.length} transfer(s)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {group.items.map((t) => {
                const product = productById(t.product);
                return (
                  <div key={t.id} className="rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold text-[var(--c-text-muted)]">Transfer #{t.id}</p>
                      <Badge variant={statusVariant(t.status)} className="capitalize">{t.status}</Badge>
                    </div>
                    <p className="mb-1 text-sm font-medium text-[var(--c-text)]">{productName(t.product)}</p>
                    <p className="mb-2 flex items-center text-xs text-[var(--c-text-muted)]">
                      {storeName(t.from_store)} <ArrowRight className="mx-1 h-3 w-3" /> {storeName(t.to_store)}
                    </p>
                    <p className="text-xs text-[var(--c-text-muted)]">
                      Qty: <span className="font-semibold text-[var(--c-text)]">{t.quantity}</span>
                      {product?.sku ? <> · SKU: <span className="font-mono">{product.sku}</span></> : null}
                    </p>
                    {t.status === "pending" && (
                      <Button
                        type="button"
                        className="mt-3 w-full"
                        variant="secondary"
                        disabled={actionLoadingId === t.id}
                        onClick={() => handleApprove(t.id)}
                      >
                        {actionLoadingId === t.id ? "Approving..." : "Approve"}
                      </Button>
                    )}
                    {t.status === "approved" && (
                      <Button
                        type="button"
                        className="mt-3 w-full"
                        variant="default"
                        disabled={actionLoadingId === t.id}
                        onClick={() => handleComplete(t.id)}
                      >
                        {actionLoadingId === t.id ? "Completing..." : "Mark as Completed"}
                      </Button>
                    )}
                  </div>
                );
              })}
              {!group.items.length && (
                <div className="rounded-xl border border-dashed border-[var(--c-border)] p-5 text-center text-sm text-[var(--c-text-muted)]">
                  No transfers in this stage.
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {showRequestModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="text-base">New Transfer Request</CardTitle>
              <CardDescription>Create transfer request between branches.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--c-text-muted)]">From Store *</label>
                  <select className={selectInput} value={form.from_store} onChange={(e) => setForm({ ...form, from_store: e.target.value })} required>
                    <option value="">Select source store</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--c-text-muted)]">To Store *</label>
                  <select className={selectInput} value={form.to_store} onChange={(e) => setForm({ ...form, to_store: e.target.value })} required>
                    <option value="">Select destination store</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium text-[var(--c-text-muted)]">Product *</label>
                  <select className={selectInput} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} required>
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium text-[var(--c-text-muted)]">Quantity *</label>
                  <input className={input} type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <Button type="button" className="w-full" variant="secondary" onClick={() => setShowRequestModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="w-full" variant="default" disabled={submitting}>
                    {submitting ? "Creating..." : "Create Request"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
