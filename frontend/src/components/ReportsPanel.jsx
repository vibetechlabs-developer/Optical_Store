import { useMemo } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const COLORS = ["#6366f1", "#06b6d4", "#ec4899", "#22c55e", "#f59e0b", "#ef4444"];
const formatCurrency = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const formatDay = (value) =>
  new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(new Date(value));

export default function ReportsPanel({ products = [], transfers = [], reservations = [], billHistory = [] }) {
  const kpis = useMemo(() => {
    const revenue = billHistory.reduce((sum, bill) => sum + Number(bill.grandTotal || 0), 0);
    const totalUnits = billHistory.reduce((sum, bill) => sum + Number(bill.itemsCount || 0), 0);
    const avgBill = billHistory.length ? revenue / billHistory.length : 0;
    const inventoryUnits = products.reduce((sum, product) => sum + Number(product.total_stock || 0), 0);
    const lowStock = products.filter((product) => (product.total_stock || 0) <= (product.reorder_level || 0)).length;
    const completedTransfers = transfers.filter((t) => t.status === "completed").length;
    return { revenue, totalUnits, avgBill, inventoryUnits, lowStock, completedTransfers };
  }, [billHistory, products, transfers]);

  const salesTrend = useMemo(() => {
    const grouped = {};
    billHistory.forEach((bill) => {
      const key = new Date(bill.issuedAt).toISOString().slice(0, 10);
      if (!grouped[key]) grouped[key] = { date: key, revenue: 0, bills: 0 };
      grouped[key].revenue += Number(bill.grandTotal || 0);
      grouped[key].bills += 1;
    });
    return Object.values(grouped)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((item) => ({ ...item, dateLabel: formatDay(item.date) }));
  }, [billHistory]);

  const paymentMix = useMemo(() => {
    const grouped = {};
    billHistory.forEach((bill) => {
      const method = bill.paymentMethod || "Unknown";
      grouped[method] = (grouped[method] || 0) + Number(bill.grandTotal || 0);
    });
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [billHistory]);

  const categoryStock = useMemo(() => {
    const grouped = {};
    products.forEach((product) => {
      const category = product.category || "Uncategorized";
      grouped[category] = (grouped[category] || 0) + Number(product.total_stock || 0);
    });
    return Object.entries(grouped)
      .map(([category, stock]) => ({ category, stock }))
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 8);
  }, [products]);

  const transferStatus = useMemo(() => {
    const grouped = { pending: 0, approved: 0, completed: 0 };
    transfers.forEach((transfer) => {
      grouped[transfer.status] = (grouped[transfer.status] || 0) + 1;
    });
    return Object.entries(grouped).map(([name, count]) => ({ name, count }));
  }, [transfers]);

  const reservationStatus = useMemo(() => {
    const grouped = {};
    reservations.forEach((reservation) => {
      const status = reservation.status || "reserved";
      grouped[status] = (grouped[status] || 0) + 1;
    });
    return Object.entries(grouped).map(([name, count]) => ({ name, count }));
  }, [reservations]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[var(--c-text)]">General Reports</h2>
        <p className="text-sm text-[var(--c-text-muted)]">Revenue, billing, inventory and transfer health at one place.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Total Revenue</p><p className="text-2xl font-semibold">{formatCurrency(kpis.revenue)}</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Bills Generated</p><p className="text-2xl font-semibold">{billHistory.length}</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Avg Bill Value</p><p className="text-2xl font-semibold">{formatCurrency(kpis.avgBill)}</p></CardContent></Card>
        <Card><CardContent className="py-4"><p className="text-xs text-[var(--c-text-muted)]">Low Stock SKUs</p><p className="text-2xl font-semibold">{kpis.lowStock}</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend (Last 10 Days)</CardTitle>
            <CardDescription>Daily billing volume and revenue.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" />
                <XAxis dataKey="dateLabel" stroke="var(--c-text-muted)" />
                <YAxis yAxisId="left" stroke="var(--c-text-muted)" tickFormatter={(v) => `₹${Number(v / 1000).toFixed(0)}k`} />
                <YAxis yAxisId="right" orientation="right" stroke="var(--c-text-muted)" />
                <Tooltip
                  contentStyle={{ backgroundColor: "var(--c-card)", borderColor: "var(--c-border)" }}
                  formatter={(value, name) =>
                    name === "revenue" ? [formatCurrency(value), "Revenue"] : [value, "Bills"]
                  }
                />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={3} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="bills" stroke="#06b6d4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Mix</CardTitle>
            <CardDescription>Revenue split by payment method.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentMix} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} label>
                  {paymentMix.map((entry, idx) => (
                    <Cell key={`${entry.name}-${idx}`} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Category-wise Stock</CardTitle>
            <CardDescription>Top inventory buckets.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStock} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" />
                <XAxis type="number" stroke="var(--c-text-muted)" />
                <YAxis type="category" dataKey="category" stroke="var(--c-text-muted)" width={120} />
                <Tooltip />
                <Bar dataKey="stock" fill="#6366f1" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Operational Status</CardTitle>
            <CardDescription>Transfers and reservations snapshot.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto rounded-md border border-[var(--c-border)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--c-card-inner)]">
                  <tr className="text-xs uppercase text-[var(--c-text-muted)]">
                    <th className="px-3 py-2">Transfer Status</th>
                    <th className="px-3 py-2">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {transferStatus.map((row) => (
                    <tr key={row.name} className="border-t border-[var(--c-border)]">
                      <td className="px-3 py-2 capitalize">{row.name}</td>
                      <td className="px-3 py-2 font-semibold">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto rounded-md border border-[var(--c-border)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--c-card-inner)]">
                  <tr className="text-xs uppercase text-[var(--c-text-muted)]">
                    <th className="px-3 py-2">Reservation Status</th>
                    <th className="px-3 py-2">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {reservationStatus.map((row) => (
                    <tr key={row.name} className="border-t border-[var(--c-border)]">
                      <td className="px-3 py-2 capitalize">{row.name}</td>
                      <td className="px-3 py-2 font-semibold">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
