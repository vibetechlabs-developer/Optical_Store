import { useState } from "react";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const input = "form-input";

export default function StoreManagementPanel({ stores, onCreateStore }) {
  const [form, setForm] = useState({ name: "", code: "", city: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onCreateStore({
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        city: form.city.trim(),
      });
      setForm({ name: "", code: "", city: "" });
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail && typeof detail === "object") {
        const firstKey = Object.keys(detail)[0];
        const message = Array.isArray(detail[firstKey]) ? detail[firstKey][0] : String(detail[firstKey]);
        setError(message);
      } else {
        setError("Failed to create store. Try a unique name/code and retry.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[var(--c-text)]">Store management</h2>
        <p className="text-sm text-[var(--c-text-muted)]">Provision branches before assigning inventory and POS context.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add new store</CardTitle>
          <CardDescription>Short codes are used on transfers and reports.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <p className="mb-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input className={input} placeholder="Store name (e.g. Marina)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className={input} placeholder="Store code (e.g. MRN)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
            <input className={input} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Button type="submit" className="md:col-span-3 w-full" variant="default" disabled={submitting}>
              {submitting ? "Adding..." : "Add store"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Branches</CardTitle>
          <CardDescription>Active storefronts in the network.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {stores.map((store) => (
            <div key={store.id} className="flex items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-4 py-3">
              <div>
                <p className="font-medium text-[var(--c-text)]">{store.name}</p>
                <p className="text-xs text-[var(--c-text-muted)]">Code: {store.code}</p>
              </div>
              <p className="text-sm text-[var(--c-text-muted)]">{store.city || "N/A"}</p>
            </div>
          ))}
          {!stores.length && <p className="text-sm text-[var(--c-text-muted)]">No stores yet. Add your first branch above.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
