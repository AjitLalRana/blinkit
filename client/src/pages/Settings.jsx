import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FiBell, FiLogOut, FiMoon, FiShield, FiSun } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import { loadUser } from "../store/reducres/userSlice";
import { performSecureLogout } from "../utils/accountActions";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const Settings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state?.userReducer?.user);

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark" || Boolean(user?.preferences?.darkMode)
  );
  const [orderAlerts, setOrderAlerts] = useState(
    user?.preferences?.orderAlerts ?? true
  );
  const [promoEmails, setPromoEmails] = useState(
    user?.preferences?.promoEmails ?? false
  );
  const [twoFactorAlert, setTwoFactorAlert] = useState(
    user?.preferences?.twoFactorAlert ?? true
  );
  const [saving, setSaving] = useState(false);

  const applyTheme = (enableDark) => {
    setDarkMode(enableDark);
    if (enableDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      const res = await api.put("/user/preferences", {
        darkMode,
        orderAlerts,
        promoEmails,
        twoFactorAlert,
      });
      if (res?.data?.success) {
        dispatch(loadUser(res.data.data));
        toast.success("Settings saved");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await performSecureLogout(dispatch);
    toast.success("Session ended securely");
    navigate("/");
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[rgb(var(--border))] pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
          Workspace & Privacy
        </p>
        <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
          Account Settings
        </h2>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]">
            {darkMode ? <FiMoon size={18} /> : <FiSun size={18} />}
          </div>
          <div>
            <p className="text-sm font-bold">Appearance Mode</p>
            <p className="text-xs text-[rgb(var(--text-secondary))]">
              Switch between Warm Sand Light and Charcoal Dark themes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => applyTheme(!darkMode)}
          className="rounded-full bg-[rgb(var(--primary))] px-5 py-2 text-xs font-bold text-white cursor-pointer"
        >
          {darkMode ? "Switch to Light" : "Switch to Dark"}
        </button>
      </div>

      {/* Notification Preferences */}
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold">
          <FiBell className="text-[rgb(var(--primary))]" /> Notifications & Alerts
        </div>

        {[
          {
            label: "Order & Delivery Updates",
            desc: "Receive status updates when orders pack, ship, or deliver",
            checked: orderAlerts,
            onChange: setOrderAlerts,
          },
          {
            label: "Seasonal Lookbooks & Offers",
            desc: "Curated alerts for New Arrivals and Sale events",
            checked: promoEmails,
            onChange: setPromoEmails,
          },
          {
            label: "Security Sign-In Alerts",
            desc: "Notify when your password or payment vault changes",
            checked: twoFactorAlert,
            onChange: setTwoFactorAlert,
          },
        ].map((item) => (
          <label
            key={item.label}
            className="flex items-center justify-between gap-4 cursor-pointer"
          >
            <div>
              <p className="text-sm font-semibold">{item.label}</p>
              <p className="text-xs text-[rgb(var(--text-secondary))]">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => item.onChange(e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]"
            />
          </label>
        ))}

        <button
          type="button"
          disabled={saving}
          onClick={handleSavePreferences}
          className="rounded-xl bg-[rgb(var(--primary))] px-6 py-2.5 text-xs font-bold text-white cursor-pointer"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </div>

      {/* Session & Security */}
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]">
            <FiShield size={18} />
          </div>
          <div>
            <p className="text-sm font-bold">Active Session Controls</p>
            <p className="text-xs text-[rgb(var(--text-secondary))]">
              Revoke HTTP-only auth & refresh cookies on this browser
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-xl bg-red-500/10 text-[rgb(var(--danger))] px-4 py-2.5 text-xs font-bold cursor-pointer hover:bg-red-500/20"
        >
          <FiLogOut size={14} /> Sign Out Securely
        </button>
      </div>
    </div>
  );
};

export default Settings;
