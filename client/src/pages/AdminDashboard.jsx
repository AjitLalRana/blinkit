import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  Grid2X2,
  Layers,
  PackagePlus,
  ShoppingBag,
  ClipboardList,
  Users,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { performSecureLogout } from "../utils/accountActions";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const AdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state?.userReducer?.user);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const menuItems = [
    { name: "Overview", path: "/admin/dashboard", icon: <LayoutDashboard size={18} /> },
    { name: "Orders", path: "/admin/dashboard/orders", icon: <ClipboardList size={18} /> },
    { name: "Products", path: "/admin/dashboard/products", icon: <ShoppingBag size={18} /> },
    { name: "Add Product", path: "/admin/dashboard/add-product", icon: <PackagePlus size={18} /> },
    { name: "Categories", path: "/admin/dashboard/categories", icon: <Grid2X2 size={18} /> },
    { name: "Sub Categories", path: "/admin/dashboard/sub-categories", icon: <Layers size={18} /> },
    { name: "Customers", path: "/admin/dashboard/users", icon: <Users size={18} /> },
  ];

  const activeItem =
    menuItems.find((item) => item.path === location.pathname) || menuItems[0];

  const handleLogout = async () => {
    await performSecureLogout(dispatch);
    toast.success("Admin logged out securely");
    navigate("/");
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="mt-4 px-4 space-y-1.5 flex-1 overflow-y-auto">
      {menuItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.name}
            to={item.path}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ${
              isActive
                ? "bg-[rgb(var(--primary))] text-white shadow-md"
                : "hover:bg-[rgb(var(--accent-soft))] text-[rgb(var(--text-secondary))]"
            }`}
          >
            {item.icon}
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
      {/* DESKTOP SIDEBAR */}
      <aside className="fixed left-0 top-0 w-64 h-screen border-r border-[rgb(var(--border))] bg-[rgb(var(--surface))] hidden md:flex flex-col overflow-hidden">
        <div className="p-6 border-b border-[rgb(var(--border))]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[rgb(var(--text-secondary))]">
            HomeDecor
          </p>
          <h2
            className="text-2xl text-[rgb(var(--primary))] uppercase tracking-wide mt-0.5"
            style={{ fontFamily: DISPLAY }}
          >
            Admin Studio
          </h2>
        </div>

        {renderNavLinks()}

        <div className="p-4 border-t border-[rgb(var(--border))] space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--muted))] transition-colors"
          >
            <ExternalLink size={15} />
            View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[rgb(var(--danger))] hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full bg-[rgb(var(--surface))] flex flex-col shadow-2xl">
            <div className="p-5 flex items-center justify-between border-b border-[rgb(var(--border))]">
              <h2
                className="text-xl text-[rgb(var(--primary))] uppercase"
                style={{ fontFamily: DISPLAY }}
              >
                Admin Studio
              </h2>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-full hover:bg-[rgb(var(--muted))]"
              >
                <X size={18} />
              </button>
            </div>
            {renderNavLinks(() => setMobileNavOpen(false))}
            <div className="p-4 border-t border-[rgb(var(--border))] space-y-2">
              <Link
                to="/"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[rgb(var(--text-secondary))]"
              >
                <ExternalLink size={15} /> Storefront
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[rgb(var(--danger))]"
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-64 flex flex-col min-w-0 min-h-screen">
        {/* HEADER */}
        <header className="h-16 shrink-0 sticky top-0 z-30 border-b border-[rgb(var(--border))] bg-[rgb(var(--surface))/0.9] backdrop-blur-md flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-[rgb(var(--muted))]"
              aria-label="Open admin navigation"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base sm:text-lg font-bold capitalize">
              {activeItem.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-semibold text-[rgb(var(--text-secondary))]">
              {user?.name || "Administrator"}
            </span>
            <div className="w-9 h-9 rounded-full bg-[rgb(var(--primary))] flex items-center justify-center text-white text-xs font-bold">
              {(user?.name?.[0] || "A").toUpperCase()}
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;