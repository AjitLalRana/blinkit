import { useEffect } from "react";
import MainRoutes from "./routes/MainRoutes";
import api from "./config/axios.config";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useSelector, useDispatch } from "react-redux";
import { loadUser } from "./store/reducres/userSlice";
import { loadProducts, setLoading, setProductError } from './store/reducres/productSlice';
import {
  loadAddresses,
  loadCart,
  loadPaymentMethods,
  loadWishlist,
} from "./store/reducres/cartSlice";
import { loadOrders } from "./store/reducres/orderSlice";

// Loader Component
const Loader = () => {
  return (
    <div className="h-screen w-full flex items-center justify-center bg-[rgb(var(--background))]">
      <div className="w-10 h-10 border-4 border-[rgb(var(--primary))] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
};

const App = () => {
  const dispatch = useDispatch();
  const { user, isLoading } = useSelector((state) => state?.userReducer);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get("user/user-profile", {
          withCredentials: true,
        });

        if (response.data.success) {
          dispatch(loadUser(response?.data?.data));
        } else {
          dispatch(loadUser(null));
        }
      } catch {
        dispatch(loadUser(null));
      }
    };

    fetchUser();
  }, [dispatch]);

  useEffect(() => {
    if (!user?._id) return;

    const hydrateAccountData = async () => {
      const [cartRes, wishRes, addrRes, payRes, orderRes] = await Promise.allSettled([
        api.get("/account/cart"),
        api.get("/account/wishlist"),
        api.get("/account/address"),
        api.get("/payment/methods"),
        api.get("/order/my-orders"),
      ]);

      if (cartRes.status === "fulfilled" && cartRes.value?.data?.success) {
        dispatch(loadCart(cartRes.value.data.data));
      }
      if (wishRes.status === "fulfilled" && wishRes.value?.data?.success) {
        dispatch(loadWishlist(wishRes.value.data.data));
      }
      if (addrRes.status === "fulfilled" && addrRes.value?.data?.success) {
        dispatch(loadAddresses(addrRes.value.data.data));
      }
      if (payRes.status === "fulfilled" && payRes.value?.data?.success) {
        dispatch(loadPaymentMethods(payRes.value.data.data));
      }
      if (orderRes.status === "fulfilled" && orderRes.value?.data?.success) {
        dispatch(loadOrders(orderRes.value.data.data));
      }
    };

    hydrateAccountData();
  }, [dispatch, user?._id]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        dispatch(setLoading());
        const response = await api.get("/product/get-products");

        if (response.data.success) {
          dispatch(loadProducts(response.data.data));
        }
      } catch (error) {
        console.error("Error fetching products:", error);
        dispatch(setProductError(error.message));
      }
    };

    fetchProducts();
  }, [dispatch]);

  if (isLoading) {
    return <Loader />;
  }

  return (
    <div className="overflow-x-hidden">
      <ToastContainer position="bottom-right" />
      <main>
        <MainRoutes />
      </main>
    </div>
  );
};

export default App;
