import { useEffect, useState } from "react";
import { Shield, UserCheck, UserX } from "lucide-react";
import { toast } from "react-toastify";
import api from "../config/axios.config";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/admin/users")
      .then((res) => {
        if (res?.data?.success) setUsers(res.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleToggleStatus = async (user) => {
    const nextStatus = user.status === "Active" ? "Suspended" : "Active";
    try {
      const res = await api.patch(`/admin/users/${user._id}`, {
        status: nextStatus,
      });
      if (res?.data?.success) {
        setUsers((prev) =>
          prev.map((u) => (u._id === user._id ? res.data.data : u))
        );
        toast.success(`User marked as ${nextStatus}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update user status");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
          Directory & Access
        </p>
        <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
          Customers ({users.length})
        </h2>
      </div>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-[rgb(var(--text-secondary))]">
            Loading customers...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase border-b border-[rgb(var(--border))]">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Orders</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgb(var(--border))]">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-[rgb(var(--background))]">
                    <td className="px-5 py-4">
                      <p className="font-bold">{u.name}</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--accent-soft))] px-2.5 py-0.5 text-[11px] font-bold text-[rgb(var(--primary))]">
                        <Shield size={11} /> {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold">
                      {u.orderHistory?.length || 0}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          u.status === "Active"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.role !== "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                            u.status === "Active"
                              ? "bg-red-500/10 text-[rgb(var(--danger))]"
                              : "bg-green-500/10 text-green-700"
                          }`}
                        >
                          {u.status === "Active" ? (
                            <>
                              <UserX size={13} /> Suspend
                            </>
                          ) : (
                            <>
                              <UserCheck size={13} /> Activate
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageUsers;
