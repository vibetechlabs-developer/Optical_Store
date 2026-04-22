import { useState } from "react";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const input =
  "w-full rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 py-2 text-sm text-[var(--c-input-text)] outline-none placeholder:text-[var(--c-text-muted)] focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]";

export default function DemandPanel({ stores, products, onCreateDemand }) {
  const [form, setForm] = useState({
    customer: 1,
    product: "",
    requested_store: "",
    quantity: 1,
  });

  const submit = async (e) => {
    e.preventDefault();
    await onCreateDemand({ ...form, quantity: Number(form.quantity) });
    setForm({ ...form, product: "", requested_store: "", quantity: 1 });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">CRM demand capture</CardTitle>
        <CardDescription>When an SKU is unavailable, log intent for proactive follow-up.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-2">
          <select className={input} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} required>
            <option value="">Unavailable product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select className={input} value={form.requested_store} onChange={(e) => setForm({ ...form, requested_store: e.target.value })} required>
            <option value="">Requested store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button type="submit" className="w-full" variant="secondary">
            Save demand + notify later
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
