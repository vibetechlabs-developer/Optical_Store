import { useEffect, useState } from "react";
import AvailabilityModal from "./components/AvailabilityModal";
import Dashboard from "./components/Dashboard";
import POSPanel from "./components/POSPanel";
import ProductManagementPanel from "./components/ProductManagementPanel";
import StoreManagementPanel from "./components/StoreManagementPanel";
import CRMAndRxPanel from "./components/CRMAndRxPanel";
import LabKanbanPanel from "./components/LabKanbanPanel";
import LoginScreen from "./components/LoginScreen";
import AppLayout from "./components/layout/AppLayout";
import ManageUsersPanel from "./components/ManageUsersPanel";
import CategoryTypePanel from "./components/CategoryTypePanel";
import TransferPanel from "./components/TransferPanel";
import NewBillsPanel from "./components/NewBillsPanel";
import BillHistoryPanel from "./components/BillHistoryPanel";
import ReportsPanel from "./components/ReportsPanel";
import { useAppStore } from "./store/useAppStore";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard", section: "Dashboard" },
  { id: "stores", label: "Manage Shops", icon: "stores", section: "Administration" },
  { id: "crm", label: "Manage Users", icon: "users", section: "Administration" },
  { id: "categories", label: "Categories & Types", icon: "categories", section: "Catalogue" },
  { id: "product-master", label: "Product Master", icon: "product-master", section: "Catalogue" },
  { id: "shop-inventary", label: "Shop Inventory", icon: "shop-inventary", section: "Catalogue" },
  { id: "stock-transfers", label: "Stock Transfers", icon: "stock-transfers", section: "Catalogue" },
  { id: "customer-prescription", label: "Customer & Prescription", icon: "customer-prescription", section: "Sales & Billing" },
  { id: "new-bills", label: "New Bills", icon: "new-bills", section: "Sales & Billing" },
  { id: "bill-history", label: "Bill History", icon: "bill-history", section: "Sales & Billing" },
  { id: "reports", label: "Reports", icon: "reports", section: "Reports" },
];

const ACCESS_BY_ROLE = {
  super_admin: NAV_ITEMS.map((item) => item.id),
  manager: [
    "dashboard",
    "categories",
    "product-master",
    "shop-inventary",
    "stock-transfers",
    "customer-prescription",
    "new-bills",
    "bill-history",
    "reports",
  ],
  staff: ["dashboard", "customer-prescription", "new-bills", "bill-history"],
  user: ["dashboard", "new-bills", "bill-history"],
};

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [billPrefillCustomer, setBillPrefillCustomer] = useState(null);
  const {
    stores,
    products,
    transfers,
    reservations,
    notifications,
    demands,
    selectedStoreId,
    search,
    loading,
    authToken,
    user,
    authError,
    actionMessage,
    availabilityModal,
    users,
    categories,
    productTypes,
    customers,
    prescriptions,
    billHistory,
    setSearch,
    setSelectedStoreId,
    clearActionMessage,
    clearAuthError,
    initializeAuth,
    login,
    logout,
    fetchBootstrap,
    checkAvailability,
    closeAvailabilityModal,
    createStore,
    createProduct,
    updateProduct,
    deleteProduct,
    upsertInventory,
    createUser,
    createCategory,
    createProductType,
    createTransfer,
    approveTransfer,
    completeTransfer,
    createCustomer,
    createPrescription,
    checkoutBill,
    addBillRecord,
    flashActionMessage,
  } = useAppStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (!authToken) return;
    fetchBootstrap();
  }, [authToken, fetchBootstrap]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchBootstrap();
    }, 250);
    return () => clearTimeout(timeout);
  }, [search, fetchBootstrap]);

  useEffect(() => {
    if (!actionMessage) return undefined;
    const timeout = setTimeout(() => clearActionMessage(), 3000);
    return () => clearTimeout(timeout);
  }, [actionMessage, clearActionMessage]);

  const roleKey = user?.is_superuser ? "super_admin" : user?.role || "staff";
  const allowedTabs = ACCESS_BY_ROLE[roleKey] || ACCESS_BY_ROLE.staff;
  const canAccess = (tabId) => allowedTabs.includes(tabId);
  const visibleNavItems = NAV_ITEMS.filter((item) => canAccess(item.id));
  const fallbackTab = visibleNavItems[0]?.id || "dashboard";

  useEffect(() => {
    if (!canAccess(activeTab)) {
      setActiveTab(fallbackTab);
    }
  }, [activeTab, fallbackTab]);

  if (!authToken || !user) {
    return <LoginScreen onLogin={login} authError={authError} onClearAuthError={clearAuthError} />;
  }

  return (
    <>
      <AppLayout 
        navItems={visibleNavItems}
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        user={user}
        selectedStoreId={selectedStoreId}
        stores={stores}
        setSelectedStoreId={setSelectedStoreId}
        search={search}
        onSearchChange={setSearch}
        loading={loading}
        actionMessage={actionMessage}
        demandsCount={demands.length}
        onLogout={logout}
      >
        {activeTab === "dashboard" && canAccess("dashboard") && (
          <Dashboard products={products} transfers={transfers} reservations={reservations} notifications={notifications} />
        )}
        {activeTab === "pos" && canAccess("pos") && (
          <POSPanel
            products={products}
            selectedStoreId={selectedStoreId}
            onCheckOtherStores={checkAvailability}
            onCheckoutBill={checkoutBill}
            flashActionMessage={flashActionMessage}
          />
        )}
        {activeTab === "new-bills" && canAccess("new-bills") && (
          <NewBillsPanel
            key={billPrefillCustomer?.id || "walk-in-bill"}
            products={products}
            customers={customers}
            selectedStoreId={selectedStoreId}
            onCheckOtherStores={checkAvailability}
            onBillGenerated={flashActionMessage}
            onBillSaved={addBillRecord}
            onCheckoutBill={checkoutBill}
            onCreateCustomer={createCustomer}
            prefilledCustomer={billPrefillCustomer}
          />
        )}
        {activeTab === "crm" && canAccess("crm") && (
          <ManageUsersPanel currentUser={user} users={users} stores={stores} onCreateUser={createUser} />
        )}
        {activeTab === "customer-prescription" && canAccess("customer-prescription") && (
          <CRMAndRxPanel
            customers={customers}
            prescriptions={prescriptions}
            onCreateCustomer={createCustomer}
            onCreatePrescription={createPrescription}
            onCreateBillForCustomer={(customer) => {
              setBillPrefillCustomer(customer);
              setActiveTab("new-bills");
            }}
          />
        )}
        {activeTab === "categories" && canAccess("categories") && (
          <CategoryTypePanel
            categories={categories}
            productTypes={productTypes}
            onCreateCategory={createCategory}
            onCreateProductType={createProductType}
          />
        )}
        {(activeTab === "inventory" || activeTab === "product-master" || activeTab === "shop-inventary") &&
          (canAccess("product-master") || canAccess("shop-inventary")) && (
          <ProductManagementPanel
            stores={stores}
            products={products}
            categories={categories}
            productTypes={productTypes}
            currentUser={user}
            selectedStoreId={selectedStoreId}
            inventoryOnly={activeTab === "shop-inventary"}
            onCreateProduct={createProduct}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
            onUpsertInventory={upsertInventory}
          />
        )}
        {activeTab === "lab" && canAccess("lab") && (
          <LabKanbanPanel />
        )}
        {activeTab === "stock-transfers" && canAccess("stock-transfers") && (
          <TransferPanel
            stores={stores}
            products={products}
            transfers={transfers}
            onCreateTransfer={createTransfer}
            onApproveTransfer={approveTransfer}
            onCompleteTransfer={completeTransfer}
          />
        )}
        {activeTab === "stores" && canAccess("stores") && (
          <StoreManagementPanel stores={stores} onCreateStore={createStore} />
        )}
        {activeTab === "bill-history" && canAccess("bill-history") && (
          <BillHistoryPanel bills={billHistory} stores={stores} />
        )}
        {activeTab === "reports" && canAccess("reports") && (
          <ReportsPanel
            products={products}
            transfers={transfers}
            reservations={reservations}
            billHistory={billHistory}
          />
        )}
        {/* Alerts / Modals overlay */}
        <AvailabilityModal data={availabilityModal} onClose={closeAvailabilityModal} />
      </AppLayout>
    </>
  );
}

export default App;
