import React, { useState, useEffect, useRef } from "react";
import OrderService from "../services/OrderService";
import AdminView from "../views/AdminView";
import CustomerOrdersView from "../views/CustomerOrdersView";
import "./styles/HomePage.css";
import { Routes, Route} from "react-router-dom";
import ProductController from "../services/ProductsController";
import ReceiptView from "../views/ReceiptView";
import StatsDashboard from "../views/StatsDashboard";
import AuthPage from "../auth/AuthPages";
import UserDetailsPage from "./UserDetailsPage";
import CheckoutPage from "../views/CheckoutPage";
import AboutPage from "./AboutPage";
import { StoreList } from '../views/StoreList';
import StoreSite from '../views/StoreSite';
import StoreRegistrationForm from '../views/StoreRegistrationForm';
import { StoreController } from "../services/StoreController";
import WelcomePage from "./WelcomePage";
import StoreOrderingUI from "../views/StoreOrderingUI";
import { playOrderSound } from "../utils/utils";
import { soundMap } from "../utils/Constants";
import BusinessManager from "../views/businessManager/BusinessManager";
import OfflineIndicator from "./OfflineIndicator";
import AdminAuthWrapper from "../auth/AdminAuthWrapper";
import { canTransition, cartTotalCents, toLegacyRows } from "../domain/orders";

function HomePage() {
  const storeLoaderId = 1;
  const productController = new ProductController(storeLoaderId);
  const [products, setProducts] = useState(productController.getAll());
  const [productsExtra, setProductsExtra] = useState(productController.getExtraPackages());
  const [orders, setOrders] = useState([]);
  const [receiptOrders, setReceiptOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [loading, setLoading] = useState(true);
  const [success_order, setSuccessOrder] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [cartMessage, setCartMessage] = useState('');
  const [stores, setStores] = useState([]);
  const [storeDetails, setStoreDetails] = useState([]);

  const activeStoreId = storeDetails?.id;
  const knownOrderIds = useRef(null);

  useEffect(() => {
    setOrders([]);
    knownOrderIds.current = null;
    if (!activeStoreId) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError("");

    // Only this store's orders are downloaded, not the whole collection.
    const unsubscribe = OrderService.listenToStoreOrders(
      activeStoreId,
      (storeOrders) => {
        const ids = new Set(storeOrders.map((order) => order.id));
        const previous = knownOrderIds.current;
        if (previous && [...ids].some((id) => !previous.has(id))) {
          playOrderSound(soundMap.new_orders);
        }
        knownOrderIds.current = ids;
        setOrders(storeOrders);
        setLoading(false); // stop spinner once first live data is in
      },
      () => {
        setError("Live orders could not be loaded. Check your connection and refresh.");
        setLoading(false);
      }
    );

    // Cleanup when leaving page
    return () => {
      unsubscribe();
    };
  }, [activeStoreId]);
  
  useEffect(() => {
    const existingUser = sessionStorage.getItem('bitepilot_user');
  
    if (existingUser) {
      setUser(JSON.parse(existingUser));
    }
  }, []);

    useEffect(() => {
      const fetchStores = () => {
        const allStores = StoreController.getAllStores();
        setStores(allStores);
      };
  
      fetchStores();
    }, []);
  
  const handleAddToCart = (product) => {
    setCart(prev => [...prev, product]);
    setCartMessage("Added "+product.name);
    setShowCart(true);
  };

  const handleRemoveFromCart = (productId, pindex) => {
    playOrderSound(soundMap.error);
    setCart(prev => prev.filter((p,index) => pindex !== index));
    setCartMessage("Removed one item!");
    if (cart.length === 1) setShowCart(false);
  };

  // Resolves true only after the order document is saved.
  const handleConfirmAndPay = async (payload) => {
    if (cart.length === 0) return false;

    setLoading(true);
    setError("");

    try {
      const createdOrder = await OrderService.createOrder(cart, payload);
      playOrderSound(soundMap.button_click);
      setReceiptOrders(toLegacyRows(createdOrder));
      setCart([]);
      setShowCart(false);
      setSuccessOrder(true);
      return true;
    } catch (err) {
      console.error(err);
      setSuccessOrder(false);
      setError(err?.message || "Failed to confirm and pay. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleAddMore = () => {
    setShowCart(false);
    setCartMessage('');
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setLoading(true);
    setError("");

    try {
      const orderRows = orders.filter((orderx) => orderId === orderx.id);
      const currentStatus = orderRows[0]?.status;
      if (!canTransition(currentStatus, newStatus)) {
        throw new Error(`Cannot move an order from ${currentStatus} to ${newStatus}.`);
      }
      await OrderService.updateOrderStatus(orderRows.map((row) => row.firestoreId), newStatus);
    } catch (err) {
      console.error(err);
      setError("Failed to update status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = (cart) => cartTotalCents(cart) / 100;

  const handleStoreRegister = (newStore) => {
    const newId = stores.length + 1;
    setStores([...stores, { id: newId, ...newStore }]);
    console.log("Store Registered:", newStore);
  };
  

  return (
    <div>
    <div className="home-page">
      
      {user && <UserDetailsPage userData={user}/>}
      <OfflineIndicator/>

      {/* <AdminView orders={orders} onStatusChange={handleStatusChange} />
      <CustomerOrdersView orders={orders} /> */}
    </div>


      <Routes>
            <Route path="/" element={<WelcomePage/>} />
            <Route path="/menu/:id" element={<StoreOrderingUI 
            loading={loading}
            error={error}
            success_order={success_order}
            setSuccessOrder={setSuccessOrder}
            receiptOrders={receiptOrders}
            user={user}
            setUser={setUser}
            products={products}
            productsExtra={productsExtra}
            setProducts={setProducts}
            setProductsExtra={setProductsExtra}
            cart={cart}
            showCart={showCart}
            setShowCart={setShowCart}
            cartMessage={cartMessage}
            handleRemoveFromCart={handleRemoveFromCart}
            calculateTotal={calculateTotal}
            handleAddMore={handleAddMore}
            handleAddToCart={handleAddToCart}
            stores={stores}
            onChangeStoreDetails={setStoreDetails}
            />} />
            <Route path="/list" element={<StoreList stores={stores} />} />
            <Route path="/orders/:id" element={<CustomerOrdersView orders={orders} />} />
            <Route path="/admin/:id" element={<AdminAuthWrapper><AdminView orders={orders} onStatusChange={handleStatusChange} stores={stores} onChangeStoreDetails={setStoreDetails}/></AdminAuthWrapper>} />
            <Route path="/print" element={<ReceiptView orders={receiptOrders} user={user} setSuccessOrder={setSuccessOrder} store={storeDetails}/>} />
            <Route path="/stats" element={<StatsDashboard orders={orders}/>} />
            <Route path="/login" element={<AuthPage user={user} onUserLoggedIn={setUser}/>} />
            <Route path="/about" element={<AboutPage/>} />
            <Route path="/checkout/:id" element={<CheckoutPage store={storeDetails} order={cart} handleConfirmAndPay={handleConfirmAndPay} user={user} setUser={setUser} calculateTotal={calculateTotal}/>} />
            <Route path="/store/:id" element={<StoreSite stores={stores}/>} />
            <Route path="/register-store" element={<StoreRegistrationForm onRegister={handleStoreRegister} />} />
            <Route path="/manage/:id" element={<AdminAuthWrapper><BusinessManager user={user} stores={stores} store={storeDetails} setStore={setStoreDetails} orders={orders} products={products} /></AdminAuthWrapper>} />
        </Routes>
    </div>
  );
}

export default HomePage;
