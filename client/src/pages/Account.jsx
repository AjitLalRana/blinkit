import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import {
  FiUser,
  FiPackage,
  FiHeart,
  FiShoppingCart,
  FiMapPin,
  FiCreditCard,
  FiSettings,
  FiLogOut,
  FiShield,
} from "react-icons/fi";
import PseudoNav from "../components/PseudoNav";
import { selectCartCount, selectWishlist } from "../store/reducres/cartSlice";
import { selectOrders } from "../store/reducres/orderSlice";
import { performSecureLogout } from "../utils/accountActions";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";
const MotionDiv = motion.div;

const Account = () => {
  const user = useSelector((state) => state.userReducer?.user);
  const cartCount = useSelector(selectCartCount);
  const wishlistCount = useSelector(selectWishlist).length;
  const ordersCount = useSelector(selectOrders).length;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { label: "Profile", icon: FiUser, path: "profile" },
    { label: "Cart", icon: FiShoppingCart, path: "cart", badge: cartCount },
    { label: "Orders", icon: FiPackage, path: "orders", badge: ordersCount },
    { label: "Wishlist", icon: FiHeart, path: "wishlist", badge: wishlistCount },
    { label: "Address", icon: FiMapPin, path: "addresses" },
    { label: "Payments", icon: FiCreditCard, path: "payments" },
    { label: "Settings", icon: FiSettings, path: "settings" },
  ];

  const handleLogout = async () => {
    await performSecureLogout(dispatch);
    toast.success("Logged out securely");
    navigate("/");
  };

  const name = user?.name
    ?.split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return (
    <div className="min-h-screen flex flex-col bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
      <PseudoNav pageTitle="Account" />

      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 flex flex-col gap-6">
          {/* Editorial Account Banner */}
          <div
            className="rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4 border border-[rgb(var(--border))] shadow-sm"
            style={{
              background:
                "radial-gradient(120% 85% at 50% 38%, #F4E9D9 0%, #EBDCC7 65%, #E3D1B9 100%)",
              color: "#2A1810",
            }}
          >
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#2A1810] text-[#F1E4D0] flex items-center justify-center font-extrabold text-xl shrink-0">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={name || "User"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (name?.[0] || "H").toUpperCase()
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D5B37]">
                  HomeDecor Member Hub
                </p>
                <h1
                  className="text-3xl sm:text-4xl uppercase tracking-tight leading-none mt-1"
                  style={{ fontFamily: DISPLAY }}
                >
                  {name || "Your Account"}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2A1810] text-[#F1E4D0] px-3.5 py-1.5 text-xs font-semibold">
                <FiShield size={13} />
                {user?.role === "ADMIN" ? "Admin Account" : "Verified Session"}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-red-600 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                <FiLogOut size={13} />
                Logout
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 sm:gap-6 items-start">
            {/* Mobile Tabs */}
            <div className="lg:hidden col-span-1 overflow-x-auto no-scrollbar">
              <div className="flex gap-2 pb-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors ${
                          isActive
                            ? "text-white border-transparent"
                            : "text-[rgb(var(--text-secondary))] bg-[rgb(var(--surface))] border-[rgb(var(--border))]"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <MotionDiv
                              layoutId="activeTabMobile"
                              className="absolute inset-0 bg-[rgb(var(--primary))] rounded-xl"
                            />
                          )}
                          <div className="relative flex items-center gap-2 z-10">
                            <Icon size={15} />
                            <span>{item.label}</span>
                            {item.badge > 0 && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                  isActive
                                    ? "bg-white/25 text-white"
                                    : "bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]"
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>

            {/* Desktop Sidebar */}
            <aside className="hidden lg:block lg:col-span-1 sticky top-24">
              <div className="bg-[rgb(var(--surface))] rounded-2xl border border-[rgb(var(--border))] p-2.5 shadow-sm space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `relative flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                          isActive
                            ? "text-white"
                            : "text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--muted))]"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <MotionDiv
                              layoutId="activeTab"
                              className="absolute inset-0 bg-[rgb(var(--primary))] rounded-xl"
                            />
                          )}
                          <div className="relative flex items-center gap-3 z-10">
                            <Icon size={18} />
                            <span>{item.label}</span>
                          </div>
                          {item.badge > 0 && (
                            <span
                              className={`relative z-10 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                isActive
                                  ? "bg-white/25 text-white"
                                  : "bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}

                <hr className="my-3 border-[rgb(var(--border))]" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-[rgb(var(--danger))] hover:bg-red-500/10 rounded-xl transition cursor-pointer"
                >
                  <FiLogOut size={18} />
                  Logout
                </button>
              </div>
            </aside>

            {/* Main Content */}
            <main className="col-span-1 lg:col-span-3 min-w-0">
              <MotionDiv
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="bg-[rgb(var(--surface))] rounded-2xl border border-[rgb(var(--border))] shadow-sm p-4 sm:p-6 lg:p-8"
              >
                <Outlet />
              </MotionDiv>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;