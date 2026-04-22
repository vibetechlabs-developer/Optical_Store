import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Badge } from "./ui/Badge";
import { Search, ShoppingCart, User, CreditCard, Banknote, ScanBarcode, X } from "lucide-react";

const getProductPrice = (product) => Number(product?.selling_price ?? product?.price ?? 0);
const formatCurrency = (value) => Number(value || 0).toLocaleString("en-IN");

const getStoreStock = (product, selectedStoreId) => {
  if (!selectedStoreId) return Number(product?.total_stock ?? product?.stock ?? 0);
  const match = (product?.store_inventories || []).find(
    (entry) =>
      Number(entry.store_id) === Number(selectedStoreId) || Number(entry.store) === Number(selectedStoreId)
  );
  return Number(match?.stock ?? 0);
};

export default function POSPanel({ products, selectedStoreId, onCheckoutBill, flashActionMessage }) {
  const [cart, setCart] = useState([]);
  const [nextCartId, setNextCartId] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const cartQtyByProductId = () => {
    const map = {};
    cart.forEach((item) => {
      map[item.id] = (map[item.id] || 0) + item.qty;
    });
    return map;
  };

  const addToCart = (product) => {
    setCheckoutError("");
    const already = cartQtyByProductId()[product.id] || 0;
    const available = getStoreStock(product, selectedStoreId);
    if (available <= 0) {
      setCheckoutError(`${product.name}: out of stock at this store.`);
      return;
    }
    if (already >= available) {
      setCheckoutError(`${product.name}: only ${available} available at this store.`);
      return;
    }
    setCart((prev) => [...prev, { ...product, cartId: nextCartId, qty: 1 }]);
    setNextCartId((id) => id + 1);
  };

  const removeFromCart = (cartId) => {
    setCheckoutError("");
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const handleCompleteCheckout = async () => {
    if (!selectedStoreId) {
      setCheckoutError("Select a store in the header before checkout.");
      return;
    }
    if (!onCheckoutBill) {
      setCheckoutError("Billing is not connected. Use New Bills or contact admin.");
      return;
    }
    const quantities = {};
    cart.forEach((item) => {
      quantities[item.id] = (quantities[item.id] || 0) + item.qty;
    });
    const items = Object.entries(quantities).map(([product_id, quantity]) => ({
      product_id: Number(product_id),
      quantity,
    }));
    setCheckoutBusy(true);
    setCheckoutError("");
    try {
      await onCheckoutBill({
        store_id: Number(selectedStoreId),
        customer_name: "Walk-in Customer",
        customer_phone: "",
        payment_method: "POS",
        notes: "",
        items,
      });
      setCart([]);
      flashActionMessage?.("Sale completed — store stock updated.");
    } catch (error) {
      const detail = error?.response?.data;
      if (detail?.items?.length) {
        const first = detail.items[0];
        setCheckoutError(`${first.product_name}: available ${first.available}, required ${first.required}.`);
      } else if (detail?.detail) {
        setCheckoutError(typeof detail.detail === "string" ? detail.detail : JSON.stringify(detail.detail));
      } else {
        setCheckoutError("Checkout failed. Please retry.");
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  const total = cart.reduce((sum, item) => sum + getProductPrice(item) * item.qty, 0);
  const tax = total * 0.18;
  const grandTotal = total + tax;

  // Mock catalog since products might be empty on startup
  const displayProducts = products?.length ? products : [
    { id: 1, name: "Ray-Ban Aviator Classic", sku: "RB-3025", price: 5490, category: "Frames", stock: 12 },
    { id: 2, name: "Zeiss Progressive Lens", sku: "ZS-PROG-1.5", price: 8500, category: "Lenses", stock: 45 },
    { id: 3, name: "Oakley Holbrook", sku: "OK-HLB-01", price: 6200, category: "Sunglasses", stock: 8 },
    { id: 4, name: "Crizal Blue Control", sku: "CR-BLU-1.6", price: 3200, category: "Lenses", stock: 100 },
  ];

  const filteredProducts = displayProducts.filter((product) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      product.name?.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query)
    );
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full min-h-[600px]"
    >
      {/* Left: Product Catalog */}
      <Card className="lg:col-span-2 flex flex-col h-full">
        <CardHeader className="border-b border-[var(--c-border)] pb-4 space-y-4">
          <div className="flex justify-between items-center">
            <CardTitle>Catalog & Search</CardTitle>
            <Button variant="outline" size="sm">
              <ScanBarcode className="mr-2 h-4 w-4" /> Scan Tag
            </Button>
          </div>
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--c-text-muted)]" />
             <Input 
                placeholder="Search by name, SKU, or type..." 
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
             />
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto bg-[var(--c-bg)] p-4">
           {checkoutError && (
             <p className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{checkoutError}</p>
           )}
           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map(product => (
                 <div
                   key={product.id}
                   className="bg-[var(--c-card)] rounded-xl border border-[var(--c-border)] p-4 flex flex-col transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:scale-[1.01] hover:border-[var(--c-accent)]/70 hover:shadow-[0_16px_30px_rgba(0,229,255,0.12)]"
                   onClick={() => addToCart(product)}
                 >
                    <div className="flex justify-between items-start mb-2">
                       <Badge variant="primary">{product.category}</Badge>
                       <span className="text-xs font-mono text-[var(--c-text-muted)]">{product.sku}</span>
                    </div>
                    <h4 className="font-semibold text-sm mb-1 line-clamp-1">{product.name}</h4>
                    <div className="mt-auto pt-4 flex justify-between items-end">
                       <span className="font-bold">₹{formatCurrency(getProductPrice(product))}</span>
                      <span className="text-xs text-[var(--c-text-muted)]">
                        {getStoreStock(product, selectedStoreId)} in stock
                      </span>
                    </div>
                 </div>
              ))}
           </div>
        </CardContent>
      </Card>

      {/* Right: Checkout Cart */}
      <Card className="flex flex-col h-full bg-[var(--c-card-inner)] hidden lg:flex">
        <CardHeader className="pb-4 border-b border-[var(--c-border)] bg-[var(--c-card)] rounded-t-xl">
           <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-[var(--c-accent)]" /> Current Cart
           </CardTitle>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
           {/* Customer Attachment */}
           <div className="bg-[var(--c-card)] border border-[var(--c-border)] rounded-lg p-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                 <div className="h-8 w-8 rounded-full bg-[var(--c-bg)] flex items-center justify-center">
                    <User className="h-4 w-4 text-[var(--c-text-muted)]" />
                 </div>
                 <div>
                    <p className="text-sm font-medium">Walk-in Customer</p>
                    <p className="text-xs text-[var(--c-accent-2)] cursor-pointer hover:underline">Link Profile</p>
                 </div>
              </div>
           </div>

           {/* Cart Items */}
           <div className="space-y-3 pt-2">
              {cart.map((item) => (
                 <motion.div 
                   key={item.cartId}
                   initial={{ opacity: 0, x: 20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -20 }}
                   className="flex justify-between items-start border-b border-[var(--c-border)] pb-3"
                 >
                    <div className="flex-1 pr-2">
                       <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                       <p className="text-xs text-[var(--c-text-muted)]">{item.sku}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-sm font-semibold">₹{formatCurrency(getProductPrice(item))}</p>
                       <button onClick={() => removeFromCart(item.cartId)} className="text-xs text-rose-500 hover:text-rose-400 mt-1 flex items-center justify-end w-full">
                          <X className="h-3 w-3 mr-1"/> Remove
                       </button>
                    </div>
                 </motion.div>
              ))}
              {cart.length === 0 && (
                 <div className="text-center py-10 opacity-50">
                    <ShoppingCart className="h-10 w-10 mx-auto mb-2 text-[var(--c-text-muted)]" />
                    <p className="text-sm">Scan or add items to cart</p>
                 </div>
              )}
           </div>
        </CardContent>

        <div className="p-4 border-t border-[var(--c-border)] bg-[var(--c-card)] rounded-b-xl space-y-3">
           <div className="flex justify-between text-sm">
              <span className="text-[var(--c-text-muted)]">Subtotal ({cart.length} items)</span>
              <span>₹{total.toLocaleString()}</span>
           </div>
           <div className="flex justify-between text-sm">
              <span className="text-[var(--c-text-muted)]">GST (18%)</span>
              <span>₹{tax.toFixed(2)}</span>
           </div>
           <div className="flex justify-between text-lg font-bold pt-2 border-t border-[var(--c-border)] text-[var(--c-accent)]">
              <span>Total</span>
              <span>₹{grandTotal.toFixed(2)}</span>
           </div>
           
           <div className="grid grid-cols-2 gap-2 pt-2">
              <Button variant="secondary" className="w-full text-xs" disabled={cart.length === 0}>
                 <CreditCard className="mr-2 h-4 w-4 text-blue-500" /> Card / UPI
              </Button>
              <Button variant="secondary" className="w-full text-xs" disabled={cart.length === 0}>
                 <Banknote className="mr-2 h-4 w-4 text-emerald-500" /> Cash
              </Button>
           </div>
           <Button
             className="w-full transition-transform shadow-lg shadow-blue-500/25 hover:scale-[1.02]"
             disabled={cart.length === 0 || checkoutBusy}
             onClick={handleCompleteCheckout}
           >
             {checkoutBusy ? "Processing…" : "Complete checkout"}
           </Button>
        </div>
      </Card>
    </motion.div>
  );
}
