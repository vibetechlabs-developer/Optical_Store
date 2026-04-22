import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { Clock, CheckCircle2, Factory, Truck } from "lucide-react";

const STAGES = [
  { id: "placed", title: "Placed", icon: Clock },
  { id: "lab", title: "Sent to Lab", icon: Factory },
  { id: "wip", title: "WIP", icon: Factory },
  { id: "ready", title: "Ready for Pickup", icon: CheckCircle2 },
];

const MOCK_ORDERS = [
  { id: "WO-1052", customer: "John Doe", stage: "placed", type: "Progressive Lenses" },
  { id: "WO-1053", customer: "Alice Smith", stage: "lab", type: "Single Vision" },
  { id: "WO-1054", customer: "Bob Miller", stage: "wip", type: "Bifocals" },
  { id: "WO-1055", customer: "Emma Wilson", stage: "ready", type: "Progressive Lenses" },
];

export default function LabKanbanPanel() {
  return (
    <div className="space-y-6 animate-fade-in flex flex-col h-full min-h-[500px]">
      <div>
         <h2 className="text-2xl font-semibold tracking-tight">Lab Operations Kanban</h2>
         <p className="text-[var(--c-text-muted)] text-sm mt-1">Track work orders in real-time across the production pipeline.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
        {STAGES.map((stage) => {
          const stageOrders = MOCK_ORDERS.filter(o => o.stage === stage.id);
          return (
            <div key={stage.id} className="bg-[var(--c-card-inner)] rounded-xl border border-[var(--c-border)] p-3 flex flex-col h-full opacity-90">
               <div className="flex items-center gap-2 mb-4 px-1 border-b border-[var(--c-border)] pb-2">
                 <stage.icon className="h-4 w-4 text-blue-400" />
                 <h3 className="font-semibold text-sm">{stage.title}</h3>
                 <Badge variant="default" className="ml-auto">{stageOrders.length}</Badge>
               </div>
               
               <div className="space-y-3 px-1 h-full flex-1">
                 {stageOrders.map((order, idx) => (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileHover={{ scale: 1.02 }}
                      transition={{ delay: idx * 0.1 }}
                      className="bg-[var(--c-card)] border border-[var(--c-border)] rounded-lg p-3 shadow-sm cursor-pointer hover:border-blue-500/45"
                    >
                       <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-blue-400">{order.id}</span>
                          {order.stage === "ready" && <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>}
                       </div>
                       <p className="text-sm font-medium">{order.customer}</p>
                       <p className="text-xs text-[var(--c-text-muted)] mt-1">{order.type}</p>
                    </motion.div>
                 ))}
                 
                 {stageOrders.length === 0 && (
                    <div className="flex h-24 items-center justify-center border-2 border-dashed border-[var(--c-border)] rounded-lg">
                       <span className="text-xs text-[var(--c-text-muted)]">No orders in queue</span>
                    </div>
                 )}
               </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
