import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  ClipboardList,
  IndianRupee,
  Package,
  Users,
} from "lucide-react";
import api from "../config/axios.config";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/admin/overview")
      .then((res) => {
        if (res?.data?.success) setData(res.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl bg-[rgb(var(--surface))] border border-[rgb(var(--border))]"
          />
        ))}
      </div>
    );
  }

  const stats = [
    {
      label: "Total Revenue",
      value: `₹${Number(data?.totalRevenue || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      sub: `${data?.deliveredOrdersCount || 0} delivered orders`,
      icon: IndianRupee,
      link: "/admin/dashboard/orders",
    },
    {
      label: "Orders to Process",
      value: data?.pendingOrdersCount || 0,
      sub: `${data?.totalOrders || 0} total orders`,
      icon: ClipboardList,
      link: "/admin/dashboard/orders",
    },
    {
      label: "Catalog Inventory",
      value: data?.totalProducts || 0,
      sub: `${data?.draftProducts || 0} drafts · ${data?.totalCategories || 0} categories`,
      icon: Package,
      link: "/admin/dashboard/products",
    },
    {
      label: "Customers",
      value: data?.totalUsers || 0,
      sub: `${data?.totalSubCategories || 0} subcategories`,
      icon: Users,
      link: "/admin/dashboard/users",
    },
  ];

  const statusEntries = Object.entries(data?.statusCounts || {});

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div
        className="rounded-[24px] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border border-[rgb(var(--border))]"
        style={{
          background:
            "radial-gradient(120% 85% at 50% 38%, #F4E9D9 0%, #EBDCC7 65%, #E3D1B9 100%)",
          color: "#2A1810",
        }}
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D5B37]">
            Operations & Fulfillment
          </p>
          <h2 className="text-3xl sm:text-4xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Store Command Center
          </h2>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/dashboard/orders"
            className="rounded-full bg-[#2A1810] text-[#F1E4D0] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            Process Orders
          </Link>
          <Link
            to="/admin/dashboard/add-product"
            className="rounded-full bg-[#A67C52] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            + Add Product
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              to={stat.link}
              className="group rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-5 space-y-3 hover:border-[rgb(var(--primary))] transition-all shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]">
                  <Icon size={18} />
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-[rgb(var(--text-secondary))] group-hover:text-[rgb(var(--primary))] transition-colors"
                />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                  {stat.label}
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1">{stat.value}</p>
                <p className="text-xs text-[rgb(var(--text-secondary))] mt-1">{stat.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Pipeline + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Recent Orders</h3>
            <Link
              to="/admin/dashboard/orders"
              className="text-xs font-bold text-[rgb(var(--primary))] hover:underline"
            >
              Open Order Queue
            </Link>
          </div>

          {!data?.recentOrders?.length ? (
            <p className="text-sm text-[rgb(var(--text-secondary))] py-6 text-center">
              No orders placed yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="text-[rgb(var(--text-secondary))] text-xs uppercase border-b border-[rgb(var(--border))]">
                  <tr>
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgb(var(--border))]">
                  {data.recentOrders.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-3 pr-3 font-mono font-bold text-xs">
                        {ord.orderId}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-xs">
                          {ord.userId?.name || ord.shippingAddressSnapshot?.fullName || "Guest"}
                        </p>
                        <p className="text-[11px] text-[rgb(var(--text-secondary))]">
                          {ord.paymentDetailsMasked}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="rounded-full bg-[rgb(var(--accent-soft))] px-2.5 py-0.5 text-[11px] font-bold text-[rgb(var(--primary))]">
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold">
                        ₹{Number(ord.totalAmt || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Status Pipeline + Low Stock */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-5 space-y-3">
            <h3 className="text-base font-bold">Order Pipeline</h3>
            <div className="space-y-2">
              {statusEntries.map(([st, count]) => (
                <div key={st} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[rgb(var(--text-secondary))]">{st}</span>
                  <span className="font-bold px-2.5 py-0.5 rounded-full bg-[rgb(var(--muted))]">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" />
              <h3 className="text-base font-bold">Low Stock Alerts</h3>
            </div>
            {!data?.lowStockItems?.length ? (
              <p className="text-xs text-[rgb(var(--text-secondary))]">
                All inventory levels are healthy.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.lowStockItems.map((item) => (
                  <li
                    key={item._id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <span
                      className={`shrink-0 font-bold px-2 py-0.5 rounded-full ${
                        item.stock === 0
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.stock === 0 ? "Out" : `${item.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;
