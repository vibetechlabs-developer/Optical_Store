import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

export default function AvailabilityModal({ data, onClose }) {
  if (!data) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto">
        <CardHeader>
          <CardTitle className="text-lg text-[var(--c-text)]">Other stores</CardTitle>
          <CardDescription>
            {data.product_name} in this store: <span className="font-semibold text-[var(--c-text)]">{data.requested_store_stock}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.stores.map((store) => (
            <div key={store.store_id} className="flex items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-3">
              <span className="font-medium text-[var(--c-text)]">{store.store_name}</span>
              <span className={store.stock > 0 ? "font-semibold text-emerald-600 dark:text-emerald-400" : "font-semibold text-red-600 dark:text-red-400"}>{store.stock}</span>
            </div>
          ))}
          {data.available_in_other_stores && (
            <p className="rounded-lg border border-emerald-700/40 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              Available in other stores.
            </p>
          )}
          <Button type="button" className="mt-2 w-full" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
