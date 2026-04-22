import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Trash2, X } from "lucide-react";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const input = "form-input";
const selectInput = "form-select";

const getDefaultProductForm = () => ({
  sku: "",
  name: "",
  brand: "",
  category: "",
  product_type: "",
  selling_price: "",
  reorder_level: 0,
  opening_stores: [],
  opening_stock_map: {},
});

const toStockMap = (product) => {
  const map = {};
  (product?.store_inventories || []).forEach((entry) => {
    const storeKey = String(entry.store ?? entry.store_id);
    map[storeKey] = Number(entry.stock ?? 0);
  });
  return map;
};

export default function ProductManagementPanel({
  stores,
  products,
  categories = [],
  productTypes = [],
  currentUser,
  selectedStoreId,
  inventoryOnly = false,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpsertInventory,
}) {
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [showViewProductModal, setShowViewProductModal] = useState(false);
  const [viewProduct, setViewProduct] = useState(null);
  const [productForm, setProductForm] = useState(getDefaultProductForm);
  const [editForm, setEditForm] = useState({ id: null, sku: "", name: "", brand: "", selling_price: "", reorder_level: 0, stock_map: {} });
  const [filters, setFilters] = useState({
    query: "",
    lowStockOnly: false,
  });
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);
  const [productError, setProductError] = useState("");
  const [editError, setEditError] = useState("");
  const [inventoryStoreFilterId, setInventoryStoreFilterId] = useState(null);

  const sortedProducts = useMemo(() => [...products].sort((a, b) => a.name.localeCompare(b.name)), [products]);
  const categoryOptions = useMemo(
    () => (Array.isArray(categories) ? [...categories].sort((a, b) => (a.name || "").localeCompare(b.name || "")) : []),
    [categories]
  );
  const typeOptions = useMemo(
    () => (Array.isArray(productTypes) ? [...productTypes].sort((a, b) => (a.name || "").localeCompare(b.name || "")) : []),
    [productTypes]
  );
  const canSaveProduct = Boolean(
    productForm.sku.trim() &&
      productForm.name.trim() &&
      Number(productForm.selling_price || 0) >= 0
  );
  const filteredProducts = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    return sortedProducts.filter((product) => {
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.brand || "").toLowerCase().includes(query);
      const isLowStock = (product.total_stock || 0) <= (product.reorder_level || 0);
      const matchesLowStock = !filters.lowStockOnly || isLowStock;
      return matchesQuery && matchesLowStock;
    });
  }, [filters, sortedProducts]);
  const inventoryBreakdown = useMemo(() => {
    const grouped = {};
    for (const product of sortedProducts) {
      const key = `${product.category || "Uncategorized"}|${product.product_type || "General"}`;
      if (!grouped[key]) {
        grouped[key] = {
          category: product.category || "Uncategorized",
          product_type: product.product_type || "General",
          skus: 0,
          stock: 0,
        };
      }
      grouped[key].skus += 1;
      const storeStock = (product.store_inventories || []).find(
        (entry) => Number(entry.store) === Number(selectedStoreId) || Number(entry.store_id) === Number(selectedStoreId)
      )?.stock;
      grouped[key].stock += Number(selectedStoreId ? storeStock || 0 : product.total_stock || 0);
    }
    return Object.values(grouped).sort((a, b) => b.stock - a.stock);
  }, [sortedProducts, selectedStoreId]);
  const breakdownTotalStock = inventoryBreakdown.reduce((sum, row) => sum + row.stock, 0);
  const selectedStoreName = stores.find((store) => Number(store.id) === Number(selectedStoreId))?.name || "All Stores";
  const selectedStore = stores.find((store) => Number(store.id) === Number(selectedStoreId)) || null;
  const isSuperAdmin = Boolean(currentUser?.is_superuser || currentUser?.role === "super_admin");
  const storeStockTotals = useMemo(
    () =>
      stores.map((store) => {
        const total = sortedProducts.reduce((sum, product) => {
          const inv = (product.store_inventories || []).find(
            (entry) => Number(entry.store) === Number(store.id) || Number(entry.store_id) === Number(store.id)
          );
          return sum + Number(inv?.stock || 0);
        }, 0);
        return { storeId: store.id, storeName: store.name, total };
      }),
    [stores, sortedProducts]
  );
  const overallStockAllStores = storeStockTotals.reduce((sum, item) => sum + item.total, 0);
  const totalLowStockSkus = sortedProducts.filter((product) => (product.total_stock || 0) <= (product.reorder_level || 0)).length;
  const activeInventoryStoreId = inventoryStoreFilterId ?? null;
  const activeInventoryStoreName =
    stores.find((store) => Number(store.id) === Number(activeInventoryStoreId))?.name || "";
  const storeInsights = useMemo(
    () =>
      stores.map((store) => {
        const productsInStore = sortedProducts.filter((product) => getStoreStock(product, store.id) > 0).length;
        const totalStock = sortedProducts.reduce((sum, product) => sum + getStoreStock(product, store.id), 0);
        const lowStockCount = sortedProducts.filter((product) => {
          const stock = getStoreStock(product, store.id);
          return stock > 0 && stock <= Number(product.reorder_level || 0);
        }).length;
        return {
          storeId: store.id,
          storeName: store.name,
          productsInStore,
          totalStock,
          lowStockCount,
        };
      }),
    [stores, sortedProducts]
  );
  const inventoryProductsByStore = useMemo(() => {
    if (!activeInventoryStoreId) return [];
    return sortedProducts
      .map((product) => {
        const stock = getStoreStock(product, activeInventoryStoreId);
        const reorderLevel = Number(product.reorder_level || 0);
        const lowLevel = stock <= reorderLevel;
        return { ...product, stockForView: stock, lowLevel };
      })
      .filter((product) => product.stockForView > 0 || product.lowLevel)
      .sort((a, b) => b.stockForView - a.stockForView);
  }, [sortedProducts, activeInventoryStoreId]);
  const inventoryCategoryTypeBreakdown = useMemo(() => {
    const grouped = {};
    for (const product of inventoryProductsByStore) {
      const key = `${product.category || "Uncategorized"}|${product.product_type || "General"}`;
      if (!grouped[key]) {
        grouped[key] = {
          category: product.category || "Uncategorized",
          product_type: product.product_type || "General",
          skus: 0,
          stock: 0,
          lowStockSkus: 0,
        };
      }
      grouped[key].skus += 1;
      grouped[key].stock += Number(product.stockForView || 0);
      if (product.lowLevel) grouped[key].lowStockSkus += 1;
    }
    return Object.values(grouped).sort((a, b) => b.stock - a.stock);
  }, [inventoryProductsByStore]);

  useEffect(() => {
    if (!showAddProductModal && !showEditProductModal && !showViewProductModal) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowAddProductModal(false);
        setShowEditProductModal(false);
        setShowViewProductModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAddProductModal, showEditProductModal, showViewProductModal]);

  const toggleOpeningStore = (storeId) => {
    const key = String(storeId);
    setProductForm((prev) => {
      const exists = prev.opening_stores.includes(key);
      const nextStores = exists ? prev.opening_stores.filter((item) => item !== key) : [...prev.opening_stores, key];
      const nextStockMap = { ...prev.opening_stock_map };
      if (!exists && nextStockMap[key] == null) nextStockMap[key] = 0;
      return { ...prev, opening_stores: nextStores, opening_stock_map: nextStockMap };
    });
  };

  const updateOpeningStock = (storeId, value) => {
    const key = String(storeId);
    setProductForm((prev) => ({
      ...prev,
      opening_stock_map: { ...prev.opening_stock_map, [key]: value === "" ? "" : Number(value) },
    }));
  };

  const submitProduct = async (e) => {
    e.preventDefault();
    if (!canSaveProduct || submittingProduct) return;
    setSubmittingProduct(true);
    setProductError("");
    try {
      const createdProduct = await onCreateProduct({
        sku: productForm.sku.trim(),
        name: productForm.name.trim(),
        brand: productForm.brand.trim(),
        category: productForm.category.trim(),
        product_type: productForm.product_type.trim(),
        selling_price: Number(productForm.selling_price || 0),
        reorder_level: Number(productForm.reorder_level || 0),
      });
      for (const storeId of productForm.opening_stores) {
        await onUpsertInventory({
          store: Number(storeId),
          product: Number(createdProduct?.id),
          stock: Number(productForm.opening_stock_map?.[storeId] || 0),
        });
      }
      setProductForm(getDefaultProductForm());
      setShowAddProductModal(false);
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail && typeof detail === "object") {
        const firstKey = Object.keys(detail)[0];
        const message = Array.isArray(detail[firstKey]) ? detail[firstKey][0] : String(detail[firstKey]);
        setProductError(message);
      } else {
        setProductError("Failed to save product. Please check values and try again.");
      }
    } finally {
      setSubmittingProduct(false);
    }
  };

  const openEditModal = (product) => {
    setEditForm({
      id: product.id,
      sku: product.sku || "",
      name: product.name || "",
      brand: product.brand || "",
      selling_price: product.selling_price ?? "",
      reorder_level: product.reorder_level ?? 0,
      stock_map: toStockMap(product),
    });
    setEditError("");
    setShowEditProductModal(true);
  };

  const openViewModal = (product) => {
    setViewProduct(product);
    setShowViewProductModal(true);
  };

  const submitEditProduct = async (e) => {
    e.preventDefault();
    if (!editForm.id || submittingEdit) return;
    setSubmittingEdit(true);
    setEditError("");
    try {
      await onUpdateProduct(editForm.id, {
        sku: editForm.sku.trim(),
        name: editForm.name.trim(),
        brand: editForm.brand.trim(),
        selling_price: Number(editForm.selling_price || 0),
        reorder_level: Number(editForm.reorder_level || 0),
      });
      for (const store of stores) {
        const key = String(store.id);
        if (editForm.stock_map[key] === "" || editForm.stock_map[key] == null) continue;
        await onUpsertInventory({
          store: Number(store.id),
          product: Number(editForm.id),
          stock: Number(editForm.stock_map[key] || 0),
        });
      }
      setShowEditProductModal(false);
    } catch (submitError) {
      const detail = submitError?.response?.data;
      if (detail && typeof detail === "object") {
        const firstKey = Object.keys(detail)[0];
        const message = Array.isArray(detail[firstKey]) ? detail[firstKey][0] : String(detail[firstKey]);
        setEditError(message);
      } else {
        setEditError("Failed to update product. Please try again.");
      }
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    const ok = window.confirm(`Delete "${product.name}" (${product.sku})? This cannot be undone.`);
    if (!ok) return;
    setDeletingProductId(product.id);
    try {
      await onDeleteProduct(product.id);
    } catch (deleteError) {
      const detail = deleteError?.response?.data?.detail || "Unable to delete this product.";
      window.alert(detail);
    } finally {
      setDeletingProductId(null);
    }
  };

  function getStoreStock(product, storeId) {
    if (!storeId) return 0;
    const inv = (product.store_inventories || []).find(
      (item) => Number(item.store) === Number(storeId) || Number(item.store_id) === Number(storeId)
    );
    return Number(inv?.stock || 0);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--c-text)]">Product Master</h2>
          <p className="text-sm text-[var(--c-text-muted)]">
            {inventoryOnly
              ? "Store and category wise stock visibility for selected branch."
              : "Create product once, then manage branch stock and monitor inventory."}
          </p>
        </div>
        {!inventoryOnly && (
          <div className="flex gap-2">
            <Button type="button" onClick={() => setShowAddProductModal(true)}>
              Add Product
            </Button>
          </div>
        )}
      </div>

      {!inventoryOnly && showAddProductModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          onClick={() => setShowAddProductModal(false)}
        >
          <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] text-[var(--c-text-muted)] transition hover:text-[var(--c-text)]"
              onClick={() => setShowAddProductModal(false)}
              aria-label="Close add product popup"
            >
              <X className="h-4 w-4" />
            </button>
            <CardHeader className="pr-14">
              <CardTitle className="text-base">Add Product</CardTitle>
              <CardDescription>Fill product details and save to catalog.</CardDescription>
            </CardHeader>
            <CardContent className="max-h-[calc(90vh-120px)] overflow-y-auto">
              <form onSubmit={submitProduct} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">SKU *</label>
                  <input className={input} placeholder="e.g. OPT-100" value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Product Name *</label>
                  <input className={input} placeholder="e.g. Classic Rectangle Frame" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Brand</label>
                  <input className={input} placeholder="e.g. VisionPro" value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Category</label>
                  <select
                    className={selectInput}
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    <option value="">Select category</option>
                    {categoryOptions.map((item) => (
                      <option key={item.id} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Type</label>
                  <select
                    className={selectInput}
                    value={productForm.product_type}
                    onChange={(e) => setProductForm({ ...productForm, product_type: e.target.value })}
                  >
                    <option value="">Select type</option>
                    {typeOptions.map((item) => (
                      <option key={item.id} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Selling Price *</label>
                  <input className={input} type="number" min="0" placeholder="0" value={productForm.selling_price} onChange={(e) => setProductForm({ ...productForm, selling_price: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Reorder Level</label>
                  <input className={input} type="number" min="0" placeholder="0" value={productForm.reorder_level} onChange={(e) => setProductForm({ ...productForm, reorder_level: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Opening Stock (Multi-Branch)</label>
                  <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-2.5">
                    {stores.map((store) => {
                      const selected = productForm.opening_stores.includes(String(store.id));
                      return (
                        <div key={store.id} className="flex items-center gap-2 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-2 py-1.5">
                          <label className="inline-flex min-w-0 flex-1 items-center gap-2 text-sm text-[var(--c-text)]">
                            <input type="checkbox" checked={selected} onChange={() => toggleOpeningStore(store.id)} />
                            <span className="truncate">{store.name}</span>
                          </label>
                          <input
                            className="h-8 w-24 rounded-md border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-2 text-sm text-[var(--c-input-text)] outline-none disabled:opacity-50"
                            type="number"
                            min="0"
                            placeholder="Stock"
                            disabled={!selected}
                            value={productForm.opening_stock_map[String(store.id)] ?? ""}
                            onChange={(e) => updateOpeningStock(store.id, e.target.value)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="md:col-span-2 mt-1 rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-2 text-xs text-[var(--c-text-muted)]">
                  Required fields: SKU, Product Name, and Selling Price. Select multiple branches and set opening stock in one go.
                </div>
                {productError && (
                  <p className="md:col-span-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                    {productError}
                  </p>
                )}
                <div className="md:col-span-2 flex gap-2">
                  <Button type="button" variant="secondary" className="w-full" onClick={() => setShowAddProductModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="w-full" variant="default" disabled={!canSaveProduct || submittingProduct}>
                    {submittingProduct ? "Saving..." : "Save Product"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {!inventoryOnly && showEditProductModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md" onClick={() => setShowEditProductModal(false)}>
          <Card className="relative w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] text-[var(--c-text-muted)] transition hover:text-[var(--c-text)]"
              onClick={() => setShowEditProductModal(false)}
              aria-label="Close edit product popup"
            >
              <X className="h-4 w-4" />
            </button>
            <CardHeader className="pr-14">
              <CardTitle className="text-base">Edit Product</CardTitle>
              <CardDescription>Update product details and branch stock from one place.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitEditProduct} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">SKU *</label>
                  <input className={input} value={editForm.sku} onChange={(e) => setEditForm((prev) => ({ ...prev, sku: e.target.value }))} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Product Name *</label>
                  <input className={input} value={editForm.name} onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Brand</label>
                  <input className={input} value={editForm.brand} onChange={(e) => setEditForm((prev) => ({ ...prev, brand: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Selling Price *</label>
                  <input className={input} type="number" min="0" value={editForm.selling_price} onChange={(e) => setEditForm((prev) => ({ ...prev, selling_price: e.target.value }))} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Reorder Level</label>
                  <input className={input} type="number" min="0" value={editForm.reorder_level} onChange={(e) => setEditForm((prev) => ({ ...prev, reorder_level: e.target.value }))} />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium tracking-wide text-[var(--c-text-muted)]">Branch Stocks</label>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-2.5">
                    {stores.map((store) => (
                      <div key={store.id} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-2 py-1.5">
                        <span className="text-sm">{store.name}</span>
                        <input
                          className="h-8 w-24 rounded-md border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-2 text-sm text-[var(--c-input-text)] outline-none"
                          type="number"
                          min="0"
                          value={editForm.stock_map[String(store.id)] ?? 0}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              stock_map: { ...prev.stock_map, [String(store.id)]: e.target.value === "" ? "" : Number(e.target.value) },
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
                {editError && (
                  <p className="md:col-span-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                    {editError}
                  </p>
                )}
                <div className="md:col-span-2 flex gap-2">
                  <Button type="button" variant="secondary" className="w-full" onClick={() => setShowEditProductModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="w-full" disabled={submittingEdit}>
                    {submittingEdit ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {!inventoryOnly && showViewProductModal && viewProduct && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md" onClick={() => setShowViewProductModal(false)}>
          <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] text-[var(--c-text-muted)] transition hover:text-[var(--c-text)]"
              onClick={() => setShowViewProductModal(false)}
              aria-label="Close view product popup"
            >
              <X className="h-4 w-4" />
            </button>
            <CardHeader className="pr-14">
              <CardTitle className="text-base">Store Stock View</CardTitle>
              <CardDescription>Selected store and current stock only.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[calc(90vh-120px)] overflow-y-auto">
              <div className="rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] p-4">
                {isSuperAdmin ? (
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">All Stores Stock</p>
                    <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--c-border)] bg-[var(--c-card)]">
                      <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 bg-[var(--c-card-inner)]">
                          <tr className="text-xs uppercase tracking-wide text-[var(--c-text-muted)]">
                            <th className="px-3 py-2">Store</th>
                            <th className="px-3 py-2">Stock</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stores.map((store) => {
                            const stock = getStoreStock(viewProduct, store.id);
                            return (
                              <tr key={`${viewProduct.id}-${store.id}`} className="border-t border-[var(--c-border)]">
                                <td className="px-3 py-2">{store.name}</td>
                                <td className={`px-3 py-2 font-semibold ${stock > 0 ? "text-emerald-300" : "text-rose-300"}`}>{stock}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                    <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2">
                      <p className="text-xs text-[var(--c-text-muted)]">Store</p>
                      <p className="font-semibold text-[var(--c-text)]">{selectedStore?.name || "-"}</p>
                    </div>
                    <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2">
                      <p className="text-xs text-[var(--c-text-muted)]">Stock</p>
                      <p
                        className={`text-lg font-semibold ${
                          getStoreStock(viewProduct, selectedStoreId) > 0 ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {getStoreStock(viewProduct, selectedStoreId)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <Button type="button" variant="secondary" className="w-full" onClick={() => setShowViewProductModal(false)}>
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {inventoryOnly && (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Shop Inventory Overview</CardTitle>
          <CardDescription>
            All stores summary with clickable drill-down by store, category, and type.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 overflow-x-auto rounded-lg border border-[var(--c-border)] p-3">
          {!activeInventoryStoreId ? (
            <>
              <div className="overflow-x-auto rounded-md border border-[var(--c-border)]">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-[var(--c-card-inner)]">
                    <tr className="border-b border-[var(--c-border)] text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">
                      <th className="px-4 py-3">Store</th>
                      <th className="px-4 py-3">Products</th>
                      <th className="px-4 py-3">Total Stock</th>
                      <th className="px-4 py-3">Low Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {storeInsights.map((row) => (
                      <tr
                        key={row.storeId}
                        className="cursor-pointer border-b border-[var(--c-border)] transition hover:bg-[var(--c-nav-hover-bg)]"
                        onClick={() => setInventoryStoreFilterId(row.storeId)}
                      >
                        <td className="px-4 py-3 font-medium">{row.storeName}</td>
                        <td className="px-4 py-3">{row.productsInStore}</td>
                        <td className="px-4 py-3 font-semibold">{row.totalStock}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${row.lowStockCount > 0 ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                            {row.lowStockCount}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {!storeInsights.length && (
                      <tr>
                        <td className="px-4 py-8 text-zinc-500" colSpan={4}>
                          No stores found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="rounded-lg border border-dashed border-[var(--c-border)] bg-[var(--c-card-inner)] px-4 py-6 text-sm text-[var(--c-text-muted)]">
                Click a store row to open dedicated details in a full-page-style view.
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-2">
                <p className="text-sm text-[var(--c-text-muted)]">
                  Inventory details: <span className="font-semibold text-[var(--c-text)]">{activeInventoryStoreName}</span>
                </p>
                <Button type="button" size="sm" variant="secondary" onClick={() => setInventoryStoreFilterId(null)}>
                  Back To Stores
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Categories</p>
              <p className="mt-1 text-xl font-semibold">{new Set(inventoryCategoryTypeBreakdown.map((row) => row.category)).size}</p>
            </div>
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Types</p>
              <p className="mt-1 text-xl font-semibold">{new Set(inventoryCategoryTypeBreakdown.map((row) => row.product_type)).size}</p>
            </div>
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Total SKUs</p>
              <p className="mt-1 text-xl font-semibold">{inventoryProductsByStore.length}</p>
            </div>
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Total Stock</p>
              <p className="mt-1 text-xl font-semibold">{inventoryProductsByStore.reduce((sum, item) => sum + item.stockForView, 0)}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">All Stores Stock</p>
              <p className="mt-1 text-xl font-semibold">{overallStockAllStores}</p>
            </div>
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Low Stock SKUs</p>
              <p className="mt-1 text-xl font-semibold">{inventoryProductsByStore.filter((product) => product.lowLevel).length}</p>
            </div>
            <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
              <p className="text-xs text-[var(--c-text-muted)]">Active Store View</p>
              <p className="mt-1 text-sm font-semibold">{activeInventoryStoreName}</p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
            <p className="text-sm font-semibold text-[var(--c-text)]">Category and Type Summary</p>
            <div className="mt-3 space-y-2">
              {inventoryCategoryTypeBreakdown.map((row) => (
                <div key={`${row.category}-${row.product_type}`} className="rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-3 py-2">
                  <p className="text-sm font-medium">{row.category}</p>
                  <p className="text-xs text-[var(--c-text-muted)]">
                    {row.product_type} | SKUs: {row.skus} | Stock: {row.stock}
                  </p>
                  {row.lowStockSkus > 0 && <p className="mt-1 text-xs font-medium text-amber-300">Low Stock Items: {row.lowStockSkus}</p>}
                </div>
              ))}
              {!inventoryCategoryTypeBreakdown.length && <p className="text-sm text-[var(--c-text-muted)]">No stock data available yet.</p>}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card-inner)] p-3">
            <p className="text-sm font-semibold text-[var(--c-text)]">Low Stock Products</p>
            <div className="mt-3 space-y-2">
              {inventoryProductsByStore.filter((product) => product.lowLevel).map((product) => {
                const stock = Number(product.stockForView || 0);
                const reorderLevel = Number(product.reorder_level || 0);
                const critical = stock <= Math.max(1, Math.floor(reorderLevel * 0.5));
                const warning = !critical && product.lowLevel;
                return (
                  <div key={`inventory-${product.id}`} className="flex flex-col gap-2 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-3 py-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm font-medium text-[var(--c-text)]">{product.name}</p>
                      <p className="text-xs text-[var(--c-text-muted)]">
                        {product.sku} | {product.category || "-"} | {product.product_type || "-"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${stock > 0 ? "text-emerald-300" : "text-rose-300"}`}>Stock: {stock}</span>
                      {critical ? (
                        <span className="inline-flex rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-semibold text-red-300">Critical</span>
                      ) : warning ? (
                        <span className="inline-flex rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">Low</span>
                      ) : (
                        <span className="inline-flex rounded-full bg-yellow-500/20 px-2 py-0.5 text-xs font-semibold text-yellow-200">Healthy</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {!inventoryProductsByStore.filter((product) => product.lowLevel).length && (
                <p className="text-sm text-emerald-300">No low stock products in this store.</p>
              )}
            </div>
          </div>
            </>
          )}
        </CardContent>
      </Card>
      )}

      {!inventoryOnly && (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catalog matrix</CardTitle>
          <CardDescription>Search products quickly and focus only on low stock items.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 overflow-x-auto rounded-lg border border-[var(--c-border)] p-3">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <input
              className={input}
              placeholder="Search name / SKU / brand"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            />
            <label className="flex items-center gap-2 rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 py-2 text-sm text-[var(--c-input-text)]">
              <input
                type="checkbox"
                checked={filters.lowStockOnly}
                onChange={(e) => setFilters({ ...filters, lowStockOnly: e.target.checked })}
              />
              Low stock only
            </label>
          </div>

          <div className="overflow-x-auto rounded-md border border-[var(--c-border)] p-0">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[var(--c-card-inner)] backdrop-blur-md">
                <tr className="border-b border-[var(--c-border)] text-xs font-semibold uppercase tracking-wide text-[var(--c-text-muted)]">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">{selectedStoreName} Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const low = (product.total_stock || 0) <= (product.reorder_level || 0);
                  return (
                    <tr className="border-b border-[var(--c-border)] hover:bg-[var(--c-nav-hover-bg)]" key={product.id}>
                      <td className="px-4 py-3 font-medium text-[var(--c-text)]">{product.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-500">{product.sku}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {product.brand && <Badge variant="secondary">{product.brand}</Badge>}
                          {low && <Badge variant="warning">Low Stock</Badge>}
                        </div>
                      </td>
                      <td className={`px-4 py-3 font-semibold ${getStoreStock(product, selectedStoreId) > 0 ? "text-emerald-300" : "text-rose-300"}`}>
                        {getStoreStock(product, selectedStoreId)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button type="button" size="sm" variant="secondary" onClick={() => openViewModal(product)}>
                            <Eye className="mr-1 h-3.5 w-3.5" />
                            View
                          </Button>
                          <Button type="button" size="sm" variant="secondary" onClick={() => openEditModal(product)}>
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                            disabled={deletingProductId === product.id}
                            onClick={() => handleDeleteProduct(product)}
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                            {deletingProductId === product.id ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!sortedProducts.length && (
                  <tr>
                    <td className="px-4 py-8 text-zinc-500" colSpan={5}>
                      No products yet. Add your first SKU above.
                    </td>
                  </tr>
                )}
                {!!sortedProducts.length && !filteredProducts.length && (
                  <tr>
                    <td className="px-4 py-8 text-zinc-500" colSpan={5}>
                      No products found for selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      )}
    </div>
  );
}
