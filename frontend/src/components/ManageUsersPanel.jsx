import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/Table";

const ROLE_OPTIONS = [
  { value: "super_admin", label: "Super Admin" },
  { value: "manager", label: "Manager" },
  { value: "staff", label: "Staff" },
  { value: "user", label: "User" },
];

const selectClassName = "form-select";

export default function ManageUsersPanel({ currentUser, users, stores, onCreateUser }) {
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [form, setForm] = useState({
    username: "",
    password: "",
    first_name: "",
    last_name: "",
    email: "",
    role: "staff",
    store_id: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canCreateUsers = Boolean(currentUser?.is_superuser || currentUser?.role === "super_admin");
  const needsStore = form.role === "manager" || form.role === "staff";
  const visibleUsers = useMemo(() => (Array.isArray(users) ? users : []), [users]);
  const managersCount = visibleUsers.filter((user) => user.role === "manager").length;
  const staffCount = visibleUsers.filter((user) => user.role === "staff").length;

  useEffect(() => {
    if (!showAddUserModal) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showAddUserModal]);

  const updateField = (key, value) => {
    if (error) setError("");
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setForm({
      username: "",
      password: "",
      first_name: "",
      last_name: "",
      email: "",
      role: "staff",
      store_id: "",
    });
    setError("");
  };

  const closeModal = () => {
    setShowAddUserModal(false);
    resetForm();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canCreateUsers) return;

    if (needsStore && !form.store_id) {
      setError("Please select a store for Manager or Staff.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!form.username.trim()) {
      setError("Username is required.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onCreateUser({
        username: form.username.trim(),
        password: form.password,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        role: form.role,
        store_id: needsStore ? Number(form.store_id) : null,
      });
      closeModal();
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail?.detail) {
        setError(detail.detail);
      } else if (detail && typeof detail === "object") {
        const firstKey = Object.keys(detail)[0];
        const rawMessage = Array.isArray(detail[firstKey]) ? detail[firstKey][0] : String(detail[firstKey]);
        const prettyField = firstKey.replaceAll("_", " ");
        setError(`${prettyField.charAt(0).toUpperCase()}${prettyField.slice(1)}: ${rawMessage}`);
      } else {
        setError("Failed to create user.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Manage Users</h2>
          <p className="mt-1 text-sm text-[var(--c-text-muted)]">Create and manage Super Admin, Manager, Staff, and User accounts.</p>
        </div>
        <Button type="button" onClick={() => setShowAddUserModal(true)} disabled={!canCreateUsers}>
          Add User
        </Button>
      </div>

      {!canCreateUsers && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          Only Super Admin can add users.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Total users</p>
            <p className="mt-1 text-2xl font-semibold">{visibleUsers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Managers</p>
            <p className="mt-1 text-2xl font-semibold">{managersCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Staff</p>
            <p className="mt-1 text-2xl font-semibold">{staffCount}</p>
          </CardContent>
        </Card>
      </div>

      {showAddUserModal &&
        createPortal(
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-3 backdrop-blur-md md:p-6" onClick={closeModal}>
          <Card
            className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden border border-[var(--c-border)] bg-[var(--c-card)] shadow-[0_28px_70px_rgba(0,0,0,0.52)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-blue-600" />
            <button
              type="button"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] text-[var(--c-text-muted)] transition hover:text-[var(--c-text)]"
              onClick={closeModal}
              aria-label="Close add user form"
            >
              <X className="h-4 w-4" />
            </button>
            <CardHeader className="relative z-10 border-b border-[var(--c-border)] bg-[var(--c-card)] pb-4 pr-14">
              <CardTitle className="text-xl tracking-tight">Create New User</CardTitle>
              <CardDescription className="text-sm">Set credentials, choose role, and assign store access.</CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 overflow-hidden p-0">
              <form
                className="flex min-h-0 flex-1 flex-col"
                onSubmit={handleSubmit}
              >
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                  <div className="space-y-4 rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">Login Credentials</p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Username *</span>
                        <Input placeholder="e.g. john.smith" value={form.username} onChange={(e) => updateField("username", e.target.value)} required />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Password *</span>
                        <Input type="password" minLength={6} placeholder="Minimum 6 characters" value={form.password} onChange={(e) => updateField("password", e.target.value)} required />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-4 rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">Profile Information</p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">First Name</span>
                        <Input placeholder="First name" value={form.first_name} onChange={(e) => updateField("first_name", e.target.value)} />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Last Name</span>
                        <Input placeholder="Last name" value={form.last_name} onChange={(e) => updateField("last_name", e.target.value)} />
                      </label>
                      <label className="space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Email</span>
                        <Input type="email" placeholder="name@example.com" value={form.email} onChange={(e) => updateField("email", e.target.value)} />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-4 rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">Access Control</p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Role *</span>
                        <select className={selectClassName} value={form.role} onChange={(e) => updateField("role", e.target.value)}>
                          {ROLE_OPTIONS.map((roleOption) => (
                            <option key={roleOption.value} value={roleOption.value}>
                              {roleOption.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-xs font-medium text-[var(--c-text-muted)]">Store {needsStore ? "*" : "(Optional)"}</span>
                        <select
                          className={`${selectClassName} disabled:cursor-not-allowed disabled:opacity-60`}
                          value={form.store_id}
                          onChange={(e) => updateField("store_id", e.target.value)}
                          disabled={!needsStore}
                          required={needsStore}
                        >
                          <option value="">{needsStore ? "Select store" : "No store required for this role"}</option>
                          {stores.map((store) => (
                            <option key={store.id} value={store.id}>
                              {store.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                    <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2 text-xs text-[var(--c-text-muted)]">
                      Required: Username, Password, and Role. Store is required only for Manager and Staff.
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex gap-2 border-t border-[var(--c-border)] bg-[var(--c-card)] p-4">
                  <Button type="button" variant="secondary" className="w-full" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button type="submit" className="w-full" disabled={!canCreateUsers || submitting}>
                    {submitting ? "Adding..." : "Add User"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        , document.body)}

      <Card>
        <CardHeader>
          <CardTitle>Existing Users</CardTitle>
          <CardDescription>Users with role and store assignment.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Store</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{`${user.first_name || ""} ${user.last_name || ""}`.trim() || "-"}</TableCell>
                  <TableCell>{user.role_label || user.role || "-"}</TableCell>
                  <TableCell>{user.store_name || "-"}</TableCell>
                </TableRow>
              ))}
              {!visibleUsers.length && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-[var(--c-text-muted)]">
                    No users found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
