import { create } from "zustand";
import { api, setAuthToken } from "../api/client";

const BILL_HISTORY_KEY = "billHistory";

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.results)) return payload.results;
  return [];
};

const readBillHistory = () => {
  try {
    const raw = localStorage.getItem(BILL_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const useAppStore = create((set, get) => ({
  stores: [],
  products: [],
  transfers: [],
  reservations: [],
  notifications: [],
  demands: [],
  users: [],
  categories: [],
  productTypes: [],
  customers: [],
  prescriptions: [],
  billHistory: readBillHistory(),
  selectedStoreId: 1,
  search: "",
  loading: false,
  actionMessage: "",
  availabilityModal: null,
  authToken: localStorage.getItem("authToken") || "",
  user: null,
  authError: "",

  setSearch: (search) => set({ search }),
  setSelectedStoreId: (selectedStoreId) => set({ selectedStoreId }),
  closeAvailabilityModal: () => set({ availabilityModal: null }),
  clearActionMessage: () => set({ actionMessage: "" }),
  flashActionMessage: (actionMessage) => set({ actionMessage }),
  clearAuthError: () => set({ authError: "" }),
  addBillRecord: (bill) =>
    set((state) => {
      const nextHistory = [bill, ...state.billHistory].slice(0, 200);
      localStorage.setItem(BILL_HISTORY_KEY, JSON.stringify(nextHistory));
      return { billHistory: nextHistory };
    }),

  initializeAuth: async () => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    setAuthToken(token);
    try {
      const response = await api.get("/auth/me/");
      set({ authToken: token, user: response.data });
    } catch {
      localStorage.removeItem("authToken");
      setAuthToken(null);
      set({ authToken: "", user: null });
    }
  },

  login: async ({ username, password }) => {
    try {
      const response = await api.post("/auth/login/", { username, password });
      const token = response.data.token;
      localStorage.setItem("authToken", token);
      setAuthToken(token);
      set({ authToken: token, user: response.data.user, authError: "" });
      await get().fetchBootstrap();
      return true;
    } catch (error) {
      const detail = error?.response?.data?.detail || "";
      const wrongBackendHint =
        detail === "No active account found with the given credentials"
          ? "This looks like another backend service. Start Optical backend on port 8001 and retry."
          : "";
      set({
        authError: wrongBackendHint || detail || "Login failed. Please check credentials.",
      });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem("authToken");
    setAuthToken(null);
    set({
      authToken: "",
      user: null,
      stores: [],
      products: [],
      transfers: [],
      reservations: [],
      notifications: [],
      demands: [],
      users: [],
      categories: [],
      productTypes: [],
      customers: [],
      prescriptions: [],
      actionMessage: "",
    });
  },

  fetchBootstrap: async () => {
    if (!get().authToken) return;
    set({ loading: true });
    try {
      const [stores, categories, productTypes, products, transfers, reservations, notifications, demands, users, customers, prescriptions] = await Promise.all([
        api.get("/stores/"),
        api.get("/categories/"),
        api.get("/product-types/"),
        api.get(`/products/?search=${encodeURIComponent(get().search)}`),
        api.get("/transfers/"),
        api.get("/reservations/"),
        api.get("/notifications/"),
        api.get("/demands/"),
        api.get("/users/"),
        api.get("/customers/"),
        api.get("/prescriptions/"),
      ]);
      const storesData = unwrapList(stores.data);
      set({
        stores: storesData,
        categories: unwrapList(categories.data),
        productTypes: unwrapList(productTypes.data),
        products: unwrapList(products.data),
        transfers: unwrapList(transfers.data),
        reservations: unwrapList(reservations.data),
        notifications: unwrapList(notifications.data),
        demands: unwrapList(demands.data),
        users: unwrapList(users.data),
        customers: unwrapList(customers.data),
        prescriptions: unwrapList(prescriptions.data),
        selectedStoreId:
          storesData.find((s) => s.id === get().selectedStoreId)?.id ||
          storesData[0]?.id ||
          get().selectedStoreId,
      });
    } finally {
      set({ loading: false });
    }
  },

  checkAvailability: async (productId) => {
    const storeId = get().selectedStoreId;
    const response = await api.get(`/products/${productId}/availability/?store_id=${storeId}`);
    set({ availabilityModal: response.data });
  },

  createTransfer: async (payload) => {
    await api.post("/transfers/", payload);
    set({ actionMessage: "Transfer request created and sent for approval." });
    await get().fetchBootstrap();
  },

  approveTransfer: async (transferId) => {
    await api.post(`/transfers/${transferId}/approve/`, { approved_by: get().user?.username || "manager" });
    set({ actionMessage: "Transfer approved successfully." });
    await get().fetchBootstrap();
  },

  completeTransfer: async (transferId) => {
    await api.post(`/transfers/${transferId}/complete/`);
    set({ actionMessage: "Transfer completed successfully." });
    await get().fetchBootstrap();
  },

  createReservation: async (payload) => {
    await api.post("/reservations/", payload);
    set({ actionMessage: "Reservation created successfully." });
    await get().fetchBootstrap();
  },

  createDemand: async (payload) => {
    await api.post("/demands/", payload);
    set({ actionMessage: "Customer demand saved. Notification will trigger when stock is available." });
    await get().fetchBootstrap();
  },

  createProduct: async (payload) => {
    const response = await api.post("/products/", payload);
    set({ actionMessage: "Product added to global catalog." });
    await get().fetchBootstrap();
    return response.data;
  },

  updateProduct: async (productId, payload) => {
    const response = await api.patch(`/products/${productId}/`, payload);
    set({ actionMessage: "Product updated successfully." });
    await get().fetchBootstrap();
    return response.data;
  },

  deleteProduct: async (productId) => {
    await api.delete(`/products/${productId}/`);
    set({ actionMessage: "Product deleted successfully." });
    await get().fetchBootstrap();
  },

  createStore: async (payload) => {
    await api.post("/stores/", payload);
    set({ actionMessage: "Store added successfully." });
    await get().fetchBootstrap();
  },

  createUser: async (payload) => {
    await api.post("/users/", payload);
    set({ actionMessage: "User created successfully." });
    await get().fetchBootstrap();
  },

  createCategory: async (payload) => {
    await api.post("/categories/", payload);
    set({ actionMessage: "Category added successfully." });
    await get().fetchBootstrap();
  },

  createProductType: async (payload) => {
    await api.post("/product-types/", payload);
    set({ actionMessage: "Type added successfully." });
    await get().fetchBootstrap();
  },

  createCustomer: async (payload) => {
    const response = await api.post("/customers/", payload);
    set({ actionMessage: "Customer added successfully." });
    await get().fetchBootstrap();
    return response.data;
  },

  createPrescription: async (payload) => {
    await api.post("/prescriptions/", payload);
    set({ actionMessage: "Prescription saved successfully." });
    await get().fetchBootstrap();
  },

  checkoutBill: async (payload) => {
    await api.post("/billing/checkout/", payload);
    await get().fetchBootstrap();
  },

  upsertInventory: async (payload) => {
    const { store, product, stock } = payload;
    const existing = get().products
      .find((p) => p.id === Number(product))
      ?.store_inventories?.find((inv) => inv.store === Number(store));

    if (existing) {
      await api.patch(`/inventories/${existing.id}/`, { stock });
      set({ actionMessage: "Store stock updated." });
    } else {
      await api.post("/inventories/", { store, product, stock });
      set({ actionMessage: "Store stock created." });
    }
    await get().fetchBootstrap();
  },
}));
