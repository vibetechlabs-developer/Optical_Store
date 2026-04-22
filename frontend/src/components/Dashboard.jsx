import { Building2, ReceiptText, TrendingUp, AlertCircle, Factory, Sparkles, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/Card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from "framer-motion";

const MOCK_CHART_DATA = [
  { name: 'Mon', gmv: 4000 },
  { name: 'Tue', gmv: 3000 },
  { name: 'Wed', gmv: 5200 },
  { name: 'Thu', gmv: 4500 },
  { name: 'Fri', gmv: 6800 },
  { name: 'Sat', gmv: 8000 },
  { name: 'Sun', gmv: 7400 },
];

function TopMetric({ title, value, subtext, icon: Icon, trend = "up", trendValue = 8 }) {
  return (
    <Card className="group relative overflow-hidden border border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card)_78%,transparent)] transition-all duration-300 hover:border-[color-mix(in_srgb,var(--c-accent)_45%,var(--c-border))] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--c-accent-2)_18%,transparent),0_20px_48px_-16px_color-mix(in_srgb,var(--c-accent)_26%,transparent),0_12px_40px_-20px_color-mix(in_srgb,var(--c-accent-3)_14%,transparent)]">
       <CardContent className="flex flex-col gap-2 p-5">
          <div className="flex justify-between items-start">
             <div>
                <p className="text-sm font-medium text-[var(--c-text-muted)]">{title}</p>
                <h4 className="text-2xl font-bold tracking-tight mt-1">{value}</h4>
             </div>
             <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--c-border)] bg-[var(--c-accent-soft)] text-[var(--c-accent)] transition-shadow duration-300 group-hover:shadow-[0_0_24px_-4px_color-mix(in_srgb,var(--c-accent)_45%,transparent)]">
                <Icon className="h-5 w-5" />
             </div>
          </div>
          <div className="mt-2 flex items-center text-xs">
             <span className={`font-medium ${trend === "up" ? "text-emerald-500" : "text-rose-500"}`}>
                {trend === "up" ? "↑" : "↓"} {trendValue}%
             </span>
             <span className="text-[var(--c-text-muted)] ml-2">{subtext}</span>
          </div>
       </CardContent>
    </Card>
  );
}

export default function Dashboard({ products, transfers, reservations }) {
  const todayAmount = (reservations || []).reduce((sum, r) => sum + (Number(r?.quantity) || 0), 0) * 700;
  const lowStockProducts = (products || []).filter((p) => (p.total_stock || 0) <= (p.reorder_level || 0)).length;
  const inProgressTransfers = transfers?.filter((t) => t.status !== "completed").length || 0;
  const topTransactions = [
    { id: "INV-2041", shop: "Downtown Store", amount: 4500, time: "2m ago" },
    { id: "INV-2040", shop: "Uptown Mall", amount: 1200, time: "15m ago" },
    { id: "INV-2039", shop: "Downtown Store", amount: 8400, time: "1h ago" },
    { id: "INV-2038", shop: "Airport Kiosk", amount: 250, time: "3h ago" },
    { id: "INV-2037", shop: "Uptown Mall", amount: 3200, time: "4h ago" },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <Card className="border border-[color-mix(in_srgb,var(--c-border)_80%,transparent)] bg-[linear-gradient(128deg,#ffffff_0%,color-mix(in_srgb,var(--c-accent)_10%,#f8fafc)_34%,#eff6ff_58%,#e0f2fe_100%)] shadow-[0_22px_64px_-28px_color-mix(in_srgb,var(--c-accent)_18%,transparent),inset_0_1px_0_rgba(255,255,255,0.98)] dark:bg-[linear-gradient(125deg,color-mix(in_srgb,var(--c-accent)_26%,#020617)_0%,color-mix(in_srgb,var(--c-accent-3)_22%,#071225)_48%,color-mix(in_srgb,var(--c-accent-2)_12%,#0c1929)_100%)] dark:shadow-[0_28px_88px_-28px_color-mix(in_srgb,var(--c-accent)_32%,transparent),inset_0_0_0_1px_color-mix(in_srgb,var(--c-accent-2)_18%,transparent)]">
        <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-1 text-xs text-[var(--c-text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--c-accent)]" />
              Optical Performance Snapshot
            </p>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Welcome back, let's grow today's revenue.</h2>
            <p className="mt-2 text-sm text-[var(--c-text-muted)]">
              Live operational metrics across billing, inventory and store activity.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--c-border)] bg-[var(--c-card)] p-3">
            <div>
              <p className="text-xs text-[var(--c-text-muted)]">Today GMV</p>
              <p className="text-lg font-semibold">₹{(todayAmount || 12500).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--c-text-muted)]">Open Transfers</p>
              <p className="text-lg font-semibold">{inProgressTransfers}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TopMetric title="Today Sales" value={`₹${(todayAmount || 12500).toLocaleString()}`} subtext="vs yesterday" icon={TrendingUp} trend="up" trendValue={11} />
        <TopMetric title="Orders in Progress" value={`${inProgressTransfers || 14}`} subtext="transfer and lab flow" icon={Factory} trend="up" trendValue={5} />
        <TopMetric title="Inventory Alert" value={lowStockProducts || 5} subtext="requires action" icon={AlertCircle} trend="down" trendValue={4} />
        <TopMetric title="Active Customers" value={`${reservations?.length || 24}`} subtext="recent interactions" icon={Building2} trend="up" trendValue={9} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader>
            <CardTitle>Gross Merchandise Value (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_CHART_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGmv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="4%" stopColor="var(--c-accent)" stopOpacity={0.55} />
                    <stop offset="45%" stopColor="var(--c-accent-2)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--c-accent-3)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="strokeGmv" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--c-accent)" />
                    <stop offset="50%" stopColor="var(--c-accent-2)" />
                    <stop offset="100%" stopColor="var(--c-accent-3)" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--c-border)" />
                <XAxis dataKey="name" stroke="var(--c-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--c-text-muted)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--c-card)', borderColor: 'var(--c-border)', color: 'var(--c-text)', borderRadius: '8px' }} 
                  itemStyle={{ color: 'var(--c-accent)' }} 
                />
                <Area type="monotone" dataKey="gmv" stroke="url(#strokeGmv)" strokeWidth={2.5} fillOpacity={1} fill="url(#colorGmv)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <button type="button" className="inline-flex items-center gap-1 text-xs text-[var(--c-accent)] hover:underline">
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
             {topTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3 transition-colors hover:border-[var(--c-accent)]/40">
                   <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--c-accent-soft)]">
                         <ReceiptText className="h-4 w-4 text-[var(--c-accent)]" />
                      </div>
                      <div>
                         <p className="text-sm font-medium">{tx.id}</p>
                         <p className="text-xs text-[var(--c-text-muted)]">{tx.shop}</p>
                      </div>
                   </div>
                   <div className="text-right">
                      <p className="text-sm font-semibold">₹{tx.amount}</p>
                      <p className="text-xs text-[var(--c-text-muted)]">{tx.time}</p>
                   </div>
                </div>
             ))}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
