import { useMemo, useState } from "react";
import { FolderTree, Shapes, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

function firstApiError(data) {
  if (!data || typeof data !== "object") return "Request failed.";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) return String(data.detail[0]);
  const key = Object.keys(data)[0];
  const val = data[key];
  if (Array.isArray(val)) return String(val[0]);
  if (typeof val === "string") return val;
  return "Request failed.";
}

export default function CategoryTypePanel({ categories, productTypes, onCreateCategory, onCreateProductType }) {
  const [categoryName, setCategoryName] = useState("");
  const [typeName, setTypeName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [typeError, setTypeError] = useState("");
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [submittingType, setSubmittingType] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [typeQuery, setTypeQuery] = useState("");

  const safeCategories = useMemo(
    () => (Array.isArray(categories) ? [...categories].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [categories]
  );
  const safeTypes = useMemo(
    () => (Array.isArray(productTypes) ? [...productTypes].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [productTypes]
  );
  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return safeCategories;
    return safeCategories.filter((item) => item.name?.toLowerCase().includes(q));
  }, [safeCategories, categoryQuery]);
  const filteredTypes = useMemo(() => {
    const q = typeQuery.trim().toLowerCase();
    if (!q) return safeTypes;
    return safeTypes.filter((item) => item.name?.toLowerCase().includes(q));
  }, [safeTypes, typeQuery]);

  const submitCategory = async (e) => {
    e.preventDefault();
    const name = categoryName.trim();
    if (!name || submittingCategory) return;
    const lower = name.toLowerCase();
    if (safeCategories.some((c) => (c.name || "").toLowerCase() === lower)) {
      setCategoryError("A category with this name already exists.");
      return;
    }
    setSubmittingCategory(true);
    setCategoryError("");
    try {
      await onCreateCategory({ name });
      setCategoryName("");
    } catch (submitError) {
      setCategoryError(firstApiError(submitError?.response?.data));
    } finally {
      setSubmittingCategory(false);
    }
  };

  const submitType = async (e) => {
    e.preventDefault();
    const name = typeName.trim();
    if (!name || submittingType) return;
    const lower = name.toLowerCase();
    if (safeTypes.some((t) => (t.name || "").toLowerCase() === lower)) {
      setTypeError("A product type with this name already exists.");
      return;
    }
    setSubmittingType(true);
    setTypeError("");
    try {
      await onCreateProductType({ name });
      setTypeName("");
    } catch (submitError) {
      setTypeError(firstApiError(submitError?.response?.data));
    } finally {
      setSubmittingType(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--c-text)]">Categories & Types</h2>
          <p className="text-sm text-[var(--c-text-muted)]">Keep catalog metadata clean for faster product entry and reporting.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-2 text-xs text-[var(--c-text-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--c-accent)]" />
          Auto-sorted; duplicates blocked (case-insensitive)
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="border border-[var(--c-border-subtle)]">
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Total Categories</p>
            <p className="mt-1 text-2xl font-semibold">{safeCategories.length}</p>
          </CardContent>
        </Card>
        <Card className="border border-[var(--c-border-subtle)]">
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Total Types</p>
            <p className="mt-1 text-2xl font-semibold">{safeTypes.length}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 hidden border border-[var(--c-border-subtle)] md:block">
          <CardContent className="py-4">
            <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">Catalog Health</p>
            <p className="mt-1 text-sm text-[var(--c-text)]">
              Balanced taxonomy helps with filtering, dashboard insights, and stock analysis.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden border border-[var(--c-border-subtle)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FolderTree className="h-4 w-4 text-[var(--c-accent)]" />
              Add Category
            </CardTitle>
            <CardDescription>Examples: Men, Women, Unisex, Children</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <form onSubmit={submitCategory} className="flex gap-2">
              <Input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Enter category name" />
              <Button type="submit" disabled={submittingCategory || !categoryName.trim()}>
                {submittingCategory ? "Adding..." : "Add"}
              </Button>
            </form>
            {categoryError && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{categoryError}</p>}
            <Input value={categoryQuery} onChange={(e) => setCategoryQuery(e.target.value)} placeholder="Search categories..." />
            {!filteredCategories.length ? (
              <p className="rounded-lg border border-dashed border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-6 text-center text-sm text-[var(--c-text-muted)]">
                No categories found.
              </p>
            ) : (
              <div className="max-h-52 overflow-auto rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card-inner)]">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--c-card)]">
                    <tr className="border-b border-[var(--c-border)] text-xs uppercase tracking-wide text-[var(--c-text-muted)]">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Category Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCategories.map((item, index) => (
                      <tr key={item.id} className="border-b border-[var(--c-border-subtle)]">
                        <td className="px-3 py-2 text-[var(--c-text-muted)]">{index + 1}</td>
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border border-[var(--c-border-subtle)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shapes className="h-4 w-4 text-[var(--c-accent-2)]" />
              Add Type
            </CardTitle>
            <CardDescription>Examples: Lenses, Glasses, Sunglasses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <form onSubmit={submitType} className="flex gap-2">
              <Input value={typeName} onChange={(e) => setTypeName(e.target.value)} placeholder="Enter type name" />
              <Button type="submit" disabled={submittingType || !typeName.trim()}>
                {submittingType ? "Adding..." : "Add"}
              </Button>
            </form>
            {typeError && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{typeError}</p>}
            <Input value={typeQuery} onChange={(e) => setTypeQuery(e.target.value)} placeholder="Search types..." />
            {!filteredTypes.length ? (
              <p className="rounded-lg border border-dashed border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-6 text-center text-sm text-[var(--c-text-muted)]">
                No product types found.
              </p>
            ) : (
              <div className="max-h-52 overflow-auto rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card-inner)]">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--c-card)]">
                    <tr className="border-b border-[var(--c-border)] text-xs uppercase tracking-wide text-[var(--c-text-muted)]">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Type Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTypes.map((item, index) => (
                      <tr key={item.id} className="border-b border-[var(--c-border-subtle)]">
                        <td className="px-3 py-2 text-[var(--c-text-muted)]">{index + 1}</td>
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
