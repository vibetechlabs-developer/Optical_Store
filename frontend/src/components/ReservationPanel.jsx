import { useState } from "react";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const input =
  "w-full rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 py-2 text-sm text-[var(--c-input-text)] outline-none placeholder:text-[var(--c-text-muted)] focus:border-[var(--c-focus)] focus:ring-1 focus:ring-[var(--c-focus)]";

export default function ReservationPanel({ stores, products, onCreateReservation }) {
  const [form, setForm] = useState({
    customer: 1,
    product: "",
    source_store: "",
    pickup_store: "",
    quantity: 1,
    status: "reserved",
  });

  const submit = async (e) => {
    e.preventDefault();
    await onCreateReservation({ ...form, quantity: Number(form.quantity) });
    setForm({ ...form, product: "", source_store: "", pickup_store: "", quantity: 1 });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Reserve from other store</CardTitle>
        <CardDescription>Omnichannel promise: hold inventory remotely for pickup.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-2">
          <select className={input} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} required>
            <option value="">Product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select className={input} value={form.source_store} onChange={(e) => setForm({ ...form, source_store: e.target.value })} required>
            <option value="">Source store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select className={input} value={form.pickup_store} onChange={(e) => setForm({ ...form, pickup_store: e.target.value })} required>
            <option value="">Pickup store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button type="submit" className="w-full" variant="default">
            Create reservation
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
