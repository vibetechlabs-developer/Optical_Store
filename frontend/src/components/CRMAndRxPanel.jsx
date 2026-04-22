import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/Tabs";
import { FileText, Search, UserPlus, X, ChevronLeft, ChevronRight } from "lucide-react";

const CUSTOMERS_PAGE_SIZE = 12;

function formatRecordDate(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function customerMatchesQuery(customer, cleaned) {
  const name = `${customer.first_name} ${customer.last_name}`.toLowerCase();
  const phone = (customer.phone || "").toLowerCase();
  const email = (customer.email || "").toLowerCase();
  return name.includes(cleaned) || phone.includes(cleaned) || email.includes(cleaned);
}

export default function CRMAndRxPanel({
  customers = [],
  prescriptions = [],
  onCreateCustomer,
  onCreatePrescription,
  onCreateBillForCustomer,
}) {
  const [activeTab, setActiveTab] = useState("search");
  const [query, setQuery] = useState("");
  const [customerPage, setCustomerPage] = useState(1);
  /** When set, prescription history opens in a modal for this customer id */
  const [historyCustomerId, setHistoryCustomerId] = useState(null);
  const [rxCustomerQuery, setRxCustomerQuery] = useState("");
  const [customerForm, setCustomerForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
  });
  const [rxForm, setRxForm] = useState({
    customer: "",
    od_sph: "",
    od_cyl: "",
    od_axis: "",
    od_add: "",
    os_sph: "",
    os_cyl: "",
    os_axis: "",
    os_add: "",
    notes: "",
  });
  const [submittingCustomer, setSubmittingCustomer] = useState(false);
  const [submittingRx, setSubmittingRx] = useState(false);
  const [error, setError] = useState("");
  const historyCloseBtnRef = useRef(null);

  const filteredCustomers = useMemo(() => {
    const cleaned = query.trim().toLowerCase();
    if (!cleaned) return customers;
    return customers.filter((customer) => customerMatchesQuery(customer, cleaned));
  }, [customers, query]);

  useEffect(() => {
    setCustomerPage(1);
  }, [query, customers.length]);

  useEffect(() => {
    if (activeTab !== "rx") setRxCustomerQuery("");
  }, [activeTab]);

  const totalCustomerPages = Math.max(1, Math.ceil(filteredCustomers.length / CUSTOMERS_PAGE_SIZE));

  useEffect(() => {
    setCustomerPage((p) => Math.min(Math.max(1, p), totalCustomerPages));
  }, [totalCustomerPages]);

  const pagedCustomers = useMemo(() => {
    const start = (customerPage - 1) * CUSTOMERS_PAGE_SIZE;
    return filteredCustomers.slice(start, start + CUSTOMERS_PAGE_SIZE);
  }, [filteredCustomers, customerPage]);

  const historyCustomer = useMemo(
    () => customers.find((c) => c.id === Number(historyCustomerId)),
    [customers, historyCustomerId]
  );

  const historyPrescriptions = useMemo(() => {
    if (historyCustomerId == null) return [];
    return prescriptions.filter((prescription) => {
      const customerId = Number(prescription?.customer?.id ?? prescription?.customer);
      return customerId === Number(historyCustomerId);
    });
  }, [prescriptions, historyCustomerId]);

  const sortedHistoryPrescriptions = useMemo(() => {
    return [...historyPrescriptions].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (tb !== ta) return tb - ta;
      return Number(b.id) - Number(a.id);
    });
  }, [historyPrescriptions]);

  const rxFilteredCustomers = useMemo(() => {
    const q = rxCustomerQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((customer) => customerMatchesQuery(customer, q));
  }, [customers, rxCustomerQuery]);

  const closeHistoryModal = useCallback(() => setHistoryCustomerId(null), []);

  useEffect(() => {
    if (historyCustomerId == null || !historyCustomer) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeHistoryModal();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [historyCustomerId, historyCustomer, closeHistoryModal]);

  useEffect(() => {
    if (historyCustomerId == null || !historyCustomer) return undefined;
    const id = requestAnimationFrame(() => {
      historyCloseBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [historyCustomerId, historyCustomer]);

  const submitCustomer = async (e) => {
    e.preventDefault();
    if (submittingCustomer) return;
    const phone = customerForm.phone.trim();
    const norm = (p) => (p || "").replace(/\s/g, "");
    if (customers.some((c) => norm(c.phone) === norm(phone))) {
      setError("A customer with this phone number already exists.");
      return;
    }
    setSubmittingCustomer(true);
    setError("");
    try {
      await onCreateCustomer({
        first_name: customerForm.first_name.trim(),
        last_name: customerForm.last_name.trim(),
        phone,
        email: customerForm.email.trim(),
      });
      setCustomerForm({ first_name: "", last_name: "", phone: "", email: "" });
      setQuery("");
      setActiveTab("search");
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail && typeof detail === "object") {
        const key = Object.keys(detail)[0];
        setError(Array.isArray(detail[key]) ? detail[key][0] : String(detail[key]));
      } else {
        setError("Failed to create customer.");
      }
    } finally {
      setSubmittingCustomer(false);
    }
  };

  const submitPrescription = async (e) => {
    e.preventDefault();
    if (submittingRx) return;
    setSubmittingRx(true);
    setError("");
    try {
      await onCreatePrescription({
        customer: Number(rxForm.customer),
        od_sph: rxForm.od_sph || null,
        od_cyl: rxForm.od_cyl || null,
        od_axis: rxForm.od_axis || null,
        od_add: rxForm.od_add || null,
        os_sph: rxForm.os_sph || null,
        os_cyl: rxForm.os_cyl || null,
        os_axis: rxForm.os_axis || null,
        os_add: rxForm.os_add || null,
        notes: rxForm.notes.trim(),
      });
      setRxForm({
        customer: rxForm.customer,
        od_sph: "",
        od_cyl: "",
        od_axis: "",
        od_add: "",
        os_sph: "",
        os_cyl: "",
        os_axis: "",
        os_add: "",
        notes: "",
      });
      setHistoryCustomerId(Number(rxForm.customer));
      setActiveTab("search");
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail && typeof detail === "object") {
        const key = Object.keys(detail)[0];
        setError(Array.isArray(detail[key]) ? detail[key][0] : String(detail[key]));
      } else {
        setError("Failed to save prescription.");
      }
    } finally {
      setSubmittingRx(false);
    }
  };

  const historyModal =
    historyCustomerId != null &&
    historyCustomer &&
    createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        role="presentation"
        onClick={closeHistoryModal}
      >
        <div
          className="relative flex max-h-[min(88vh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-text)] shadow-[var(--c-shadow-premium)]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crm-history-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card-inner)_90%,transparent)] px-5 py-4">
            <div className="min-w-0">
              <h3 id="crm-history-title" className="text-lg font-semibold tracking-tight">
                Prescription history
              </h3>
              <p className="mt-1 truncate text-sm text-[var(--c-text-muted)]">
                {`${historyCustomer.first_name} ${historyCustomer.last_name || ""}`.trim()} · {historyCustomer.phone}
              </p>
            </div>
            <button
              ref={historyCloseBtnRef}
              type="button"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] transition-colors hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
              onClick={closeHistoryModal}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="space-y-2">
              {sortedHistoryPrescriptions.map((rx) => {
                const rxWhen = formatRecordDate(rx.created_at);
                return (
                <div key={rx.id} className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3 text-sm">
                  <p className="font-medium text-[var(--c-text)]">
                    Rx #{rx.id}
                    {rxWhen ? <span className="ml-1 font-normal text-[var(--c-text-muted)]">· {rxWhen}</span> : null}
                  </p>
                  <p className="mt-1 text-[var(--c-text-muted)]">
                    OD: {rx.od_sph ?? "-"} / {rx.od_cyl ?? "-"} x {rx.od_axis ?? "-"} · OS: {rx.os_sph ?? "-"} / {rx.os_cyl ?? "-"} x{" "}
                    {rx.os_axis ?? "-"}
                  </p>
                  {rx.notes ? <p className="mt-2 border-t border-[var(--c-border-subtle)] pt-2 text-xs text-[var(--c-text-muted)]">{rx.notes}</p> : null}
                </div>
              );
              })}
              {!sortedHistoryPrescriptions.length && (
                <p className="text-sm text-[var(--c-text-muted)]">No prescriptions yet for this patient.</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card-inner)_88%,transparent)] px-5 py-4">
            <Button type="button" variant="secondary" onClick={closeHistoryModal}>
              Close
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRxForm((prev) => ({ ...prev, customer: String(historyCustomer.id) }));
                closeHistoryModal();
                setActiveTab("rx");
              }}
            >
              Add new Rx
            </Button>
            <Button
              type="button"
              onClick={() => {
                onCreateBillForCustomer?.(historyCustomer);
                closeHistoryModal();
              }}
            >
              Make bill
            </Button>
          </div>
        </div>
      </div>,
      document.body
    );

  return (
    <div className="space-y-6 animate-fade-in">
      {historyModal}
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-semibold tracking-tight">Customer CRM & Rx</h2>
           <p className="text-[var(--c-text-muted)] text-sm mt-1">Manage global patient profiles and prescriptions.</p>
        </div>
        <Button onClick={() => setActiveTab("new")}>
           <UserPlus className="mr-2 h-4 w-4" /> New Patient
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
      <Tabs
        value={activeTab}
        onValueChange={(next) => {
          setActiveTab(next);
          setError("");
        }}
      >
        <TabsList className="mb-4">
          <TabsTrigger value="search">Search Database</TabsTrigger>
          <TabsTrigger value="new">New Profile</TabsTrigger>
          <TabsTrigger value="rx">Clinical Rx Entry</TabsTrigger>
        </TabsList>

        <TabsContent value="search">
          <Card>
            <CardHeader>
              <CardTitle>Global Customer Search</CardTitle>
              <CardDescription>Search by name, phone, or email. Pagination appears when there is more than one page.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex max-w-xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                 <div className="relative flex-1">
                   <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--c-text-muted)]" />
                   <Input placeholder="Name, phone, or email…" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
                 </div>
                 <Button type="button" variant="secondary" onClick={() => setQuery("")}>Clear</Button>
              </div>
              {filteredCustomers.length > 0 && (
                <p className="mt-3 text-xs text-[var(--c-text-muted)]">
                  Showing {(customerPage - 1) * CUSTOMERS_PAGE_SIZE + 1}–
                  {Math.min(customerPage * CUSTOMERS_PAGE_SIZE, filteredCustomers.length)} of {filteredCustomers.length} patients
                </p>
              )}
              <div className="mt-4 space-y-3">
                {pagedCustomers.map((customer) => (
                  <div key={customer.id} className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h4 className="font-medium text-[var(--c-text)]">{`${customer.first_name} ${customer.last_name || ""}`.trim()}</h4>
                        <p className="text-sm text-[var(--c-text-muted)]">
                          {customer.phone} {customer.email ? `• ${customer.email}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setHistoryCustomerId(customer.id)}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          View history
                        </Button>
                        <Button
                          type="button"
                          onClick={() => {
                            setRxForm((prev) => ({ ...prev, customer: String(customer.id) }));
                            setActiveTab("rx");
                          }}
                        >
                          Add New Rx
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onCreateBillForCustomer?.(customer)}
                        >
                          Make Bill
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {!filteredCustomers.length && <p className="text-sm text-[var(--c-text-muted)]">No customers found.</p>}
              </div>
              {totalCustomerPages > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--c-border-subtle)] pt-4">
                  <span className="text-xs text-[var(--c-text-muted)]">
                    Page {customerPage} / {totalCustomerPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={customerPage <= 1}
                      onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={customerPage >= totalCustomerPages}
                      onClick={() => setCustomerPage((p) => Math.min(totalCustomerPages, p + 1))}
                    >
                      Next <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rx">
           <Card>
             <CardHeader>
               <CardTitle>Standardized Rx Data Entry</CardTitle>
               <CardDescription>Enter refraction details with strict 0.25 increments to avoid lab ambiguity.</CardDescription>
             </CardHeader>
             <CardContent>
               <div className="mb-5 space-y-2">
                 <label className="mb-1 block text-xs font-medium text-[var(--c-text-muted)]">Find patient *</label>
                 <div className="relative">
                   <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--c-text-muted)]" />
                   <Input
                     className="pl-9"
                     placeholder="Filter by name or phone…"
                     value={rxCustomerQuery}
                     onChange={(e) => setRxCustomerQuery(e.target.value)}
                   />
                 </div>
                 <label className="mb-1 block text-xs font-medium text-[var(--c-text-muted)]">Select customer *</label>
                 <select
                   className="form-select w-full"
                   value={rxForm.customer}
                   onChange={(e) => setRxForm({ ...rxForm, customer: e.target.value })}
                   required
                 >
                   <option value="">Choose customer</option>
                   {rxFilteredCustomers.map((customer) => (
                     <option key={customer.id} value={customer.id}>
                       {customer.first_name} {customer.last_name} ({customer.phone})
                     </option>
                   ))}
                 </select>
                 {rxCustomerQuery.trim() && !rxFilteredCustomers.length && (
                   <p className="text-xs text-[var(--c-text-muted)]">No match — clear filter to see all patients.</p>
                 )}
               </div>
               <form onSubmit={submitPrescription}>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-4">
                    <h4 className="border-b border-[var(--c-border)] pb-2 font-semibold text-sky-500 dark:text-sky-400">Right Eye (OD)</h4>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">SPH</label>
                        <Input type="number" step="0.25" placeholder="-1.50" value={rxForm.od_sph} onChange={(e) => setRxForm({ ...rxForm, od_sph: e.target.value })} />
                       </div>
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">CYL</label>
                        <Input type="number" step="0.25" placeholder="-0.75" value={rxForm.od_cyl} onChange={(e) => setRxForm({ ...rxForm, od_cyl: e.target.value })} />
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">AXIS</label>
                        <Input type="number" placeholder="180" value={rxForm.od_axis} onChange={(e) => setRxForm({ ...rxForm, od_axis: e.target.value })} />
                       </div>
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">ADD</label>
                        <Input type="number" step="0.25" placeholder="+2.00" value={rxForm.od_add} onChange={(e) => setRxForm({ ...rxForm, od_add: e.target.value })} />
                       </div>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <h4 className="font-semibold text-blue-400 border-b border-[var(--c-border)] pb-2">Left Eye (OS)</h4>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">SPH</label>
                         <Input type="number" step="0.25" placeholder="-2.00" value={rxForm.os_sph} onChange={(e) => setRxForm({ ...rxForm, os_sph: e.target.value })} />
                       </div>
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">CYL</label>
                         <Input type="number" step="0.25" placeholder="-0.50" value={rxForm.os_cyl} onChange={(e) => setRxForm({ ...rxForm, os_cyl: e.target.value })} />
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">AXIS</label>
                         <Input type="number" placeholder="170" value={rxForm.os_axis} onChange={(e) => setRxForm({ ...rxForm, os_axis: e.target.value })} />
                       </div>
                       <div>
                         <label className="text-xs font-medium text-[var(--c-text-muted)] mb-1 block">ADD</label>
                         <Input type="number" step="0.25" placeholder="+2.00" value={rxForm.os_add} onChange={(e) => setRxForm({ ...rxForm, os_add: e.target.value })} />
                       </div>
                    </div>
                 </div>
               </div>

               <div className="mt-6 space-y-1">
                 <label className="text-xs font-medium text-[var(--c-text-muted)]">Notes</label>
                 <textarea
                   className="form-textarea"
                   rows={3}
                   placeholder="Any fitting remarks, lens instructions, or notes..."
                   value={rxForm.notes}
                   onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
                 />
               </div>

               <div className="mt-6 flex justify-end">
                  <Button type="submit" disabled={!rxForm.customer || submittingRx}>
                    {submittingRx ? "Saving..." : "Save Prescription"}
                  </Button>
               </div>
               </form>
             </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="new">
           <Card>
             <CardHeader>
               <CardTitle>Create Customer Profile</CardTitle>
               <CardDescription>Add customer and save for future prescriptions/orders.</CardDescription>
             </CardHeader>
             <CardContent>
                <form onSubmit={submitCustomer} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <Input placeholder="First name *" value={customerForm.first_name} onChange={(e) => setCustomerForm({ ...customerForm, first_name: e.target.value })} required />
                  <Input placeholder="Last name" value={customerForm.last_name} onChange={(e) => setCustomerForm({ ...customerForm, last_name: e.target.value })} />
                  <Input placeholder="Phone *" value={customerForm.phone} onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })} required />
                  <Input type="email" placeholder="Email" value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} />
                  <div className="md:col-span-2">
                    <Button type="submit" disabled={submittingCustomer || !customerForm.first_name || !customerForm.phone}>
                      {submittingCustomer ? "Saving..." : "Save Customer"}
                    </Button>
                  </div>
                </form>
             </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
