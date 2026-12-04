import { useState } from "react";
import {
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiCamera,
  FiCheckCircle,
  FiLogOut,
  FiX,
} from "react-icons/fi";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../config/axios.config";
import { toast } from "react-toastify";
import { loadUser } from "../store/reducres/userSlice";
import { performSecureLogout } from "../utils/accountActions";

const UserProfile = () => {
  const user = useSelector((state) => state?.userReducer?.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    mobile: user?.mobile || "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const body = new FormData();
    body.append("avatar", file);
    try {
      const response = await api.post("/user/avatar", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response?.data?.url) {
        toast.success("Avatar updated");
        dispatch(loadUser({ ...user, avatar: response.data.url }));
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to upload avatar. Only JPEG, PNG, and GIF files are allowed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await performSecureLogout(dispatch);
    toast.success("Logged out securely");
    navigate("/");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.put("/user/update-user", {
        name: formData.name,
        mobile: formData.mobile,
      });
      if (response?.data?.success && response?.data?.data) {
        toast.success("Profile updated successfully");
        dispatch(loadUser(response.data.data));
        setIsEditing(false);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/user/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      if (res?.data?.success) {
        toast.success("Password updated! Please sign in again.");
        setPwModalOpen(false);
        setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        await performSecureLogout(dispatch);
        navigate("/login");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  const memberYear = user?.createdAt
    ? new Date(user.createdAt).getFullYear()
    : new Date().getFullYear();
  const lastLoginText = user?.last_login_date
    ? new Date(user.last_login_date).toLocaleDateString()
    : "Today";

  return (
    <div className="space-y-6">
      {loading && (
        <div className="fixed inset-0 bg-black/25 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Cover & Avatar Header */}
      <div className="rounded-2xl overflow-hidden border border-[rgb(var(--border))]">
        <div className="h-28 sm:h-32 bg-[rgb(var(--accent-soft))] relative">
          <div className="absolute -bottom-12 left-6 sm:left-8 flex items-end gap-4 sm:gap-6">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-[rgb(var(--surface))] bg-[rgb(var(--muted))] overflow-hidden shadow-md">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[rgb(var(--text-secondary))]">
                    <FiUser size={36} />
                  </div>
                )}
              </div>
              <label className="absolute bottom-1.5 right-1.5 p-2 bg-[rgb(var(--primary))] text-white rounded-lg cursor-pointer hover:bg-[rgb(var(--primary-hover))] transition-colors shadow-lg">
                <FiCamera size={14} />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  className="hidden"
                  name="avatar"
                  onChange={handleAvatarChange}
                />
              </label>
            </div>

            <div className="mb-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-[rgb(var(--text-primary))]">
                {user?.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[rgb(var(--text-secondary))]">
                <span>Member since {memberYear}</span>
                <span className="text-[rgb(var(--success))] font-semibold inline-flex items-center gap-1">
                  <FiCheckCircle size={12} /> {user?.status || "Active"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Section */}
        <div className="pt-18 px-5 sm:px-8 pb-8">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-[rgb(var(--text-secondary))] uppercase tracking-widest text-xs">
              Account Details
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  name: user?.name || "",
                  email: user?.email || "",
                  mobile: user?.mobile || "",
                });
                setIsEditing(!isEditing);
              }}
              className="text-sm font-bold text-[rgb(var(--primary))] hover:underline cursor-pointer"
            >
              {isEditing ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[rgb(var(--text-secondary))] uppercase tracking-wider">
                Full Name
              </label>
              <div className="relative">
                <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]" />
                <input
                  type="text"
                  name="name"
                  required
                  disabled={!isEditing}
                  value={isEditing ? formData.name : user?.name || ""}
                  onChange={handleChange}
                  className="w-full bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-xl py-3 pl-10 pr-4 disabled:opacity-65 focus:ring-2 focus:ring-[rgb(var(--primary))/0.2] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[rgb(var(--text-secondary))] uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]" />
                <input
                  type="email"
                  name="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-xl py-3 pl-10 pr-4 opacity-65 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[rgb(var(--text-secondary))] uppercase tracking-wider">
                Mobile Number
              </label>
              <div className="relative">
                <FiPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]" />
                <input
                  type="text"
                  name="mobile"
                  disabled={!isEditing}
                  value={isEditing ? formData.mobile : user?.mobile || ""}
                  onChange={handleChange}
                  placeholder="Not set"
                  className="w-full bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-xl py-3 pl-10 pr-4 disabled:opacity-65 focus:ring-2 focus:ring-[rgb(var(--primary))/0.2] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[rgb(var(--text-secondary))] uppercase tracking-wider">
                Security
              </label>
              <button
                type="button"
                onClick={() => setPwModalOpen(true)}
                className="w-full flex items-center justify-between bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-xl py-3 px-4 text-sm font-medium hover:bg-[rgb(var(--accent-soft))] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FiLock /> Change Password
                </span>
                <span className="text-[rgb(var(--primary))] text-xs font-bold">
                  Update
                </span>
              </button>
            </div>

            {isEditing && (
              <div className="md:col-span-2 pt-2">
                <button
                  type="submit"
                  className="bg-[rgb(var(--primary))] text-white px-8 py-3 rounded-xl font-bold hover:bg-[rgb(var(--primary-hover))] transition-all shadow-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            )}
          </form>

          {/* Session Footer */}
          <div className="mt-10 pt-6 border-t border-[rgb(var(--border))] flex flex-wrap justify-between items-center gap-3">
            <div>
              <p className="text-sm font-bold text-[rgb(var(--text-primary))]">
                Account Security
              </p>
              <p className="text-xs text-[rgb(var(--text-secondary))]">
                Last logged in: {lastLoginText}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 text-[rgb(var(--danger))] font-bold text-sm hover:underline cursor-pointer"
            >
              <FiLogOut /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Update Password</h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[rgb(var(--muted))] cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <input
                type="password"
                required
                placeholder="Current Password"
                value={pwForm.currentPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, currentPassword: e.target.value })
                }
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none"
              />
              <input
                type="password"
                required
                placeholder="New Password (min 8 chars, letters & numbers)"
                value={pwForm.newPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, newPassword: e.target.value })
                }
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none"
              />
              <input
                type="password"
                required
                placeholder="Confirm New Password"
                value={pwForm.confirmPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, confirmPassword: e.target.value })
                }
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] py-3 text-sm font-bold text-white cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
