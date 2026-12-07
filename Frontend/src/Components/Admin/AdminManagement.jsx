import { useState, useEffect, useCallback } from "react";

import {
  ShieldCheck,
  ShieldOff,
  Users,
  UserPlus,
  Search,
  RefreshCw,
  X,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_BACKEND_URL;

const INITIAL_FORM = {
  full_name: "",
  email: "",
  mobile_code: "+968",
  mobile_number: "",
  whatsapp_code: "+968",
  whatsapp_number: "",
  password: "",
  confirm_password: "",
};

const inputClass =
  "w-full px-3 py-2.5 border border-gray-300 rounded-lg " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500";

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    if (typeof data.detail === "string") {
      message = data.detail;
    } else if (Array.isArray(data.detail)) {
      message = data.detail.map((item) => item.msg).join(", ");
    } else if (data.detail?.message) {
      message = data.detail.message;
    }

    throw new Error(message);
  }

  return data;
}

export default function AdminManagement() {
  const [admins, setAdmins] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showCreateModal, setShowCreateModal] = useState(false);

  const [formData, setFormData] = useState({ ...INITIAL_FORM });

  const [formError, setFormError] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [isCreating, setIsCreating] = useState(false);

  const [statusModal, setStatusModal] = useState(null);

  const [isUpdating, setIsUpdating] = useState(false);

  const [statusError, setStatusError] = useState("");

  // ==========================================
  // FETCH ADMIN ACCOUNTS
  // ==========================================

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/master/admins");

      setAdmins(Array.isArray(data.admins) ? data.admins : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  // ==========================================
  // ACCOUNT STATISTICS
  // ==========================================

  const totalAdmins = admins.length;

  const activeAdmins = admins.filter((admin) => admin.is_active).length;

  const inactiveAdmins = totalAdmins - activeAdmins;

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredAdmins = admins.filter((admin) => {
    const query = searchTerm.trim().toLowerCase();

    const matchesSearch = [
      admin.full_name,
      admin.email,
      admin.badge_id,
      admin.mobile_number,
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(query),
    );

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && admin.is_active) ||
      (statusFilter === "inactive" && !admin.is_active);

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // CREATE ADMIN MODAL
  // ==========================================

  const openCreateModal = () => {
    setFormData({ ...INITIAL_FORM });
    setFormError("");
    setShowPassword(false);
    setSuccess("");
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    if (isCreating) return;

    setShowCreateModal(false);
    setFormData({ ...INITIAL_FORM });
    setFormError("");
    setShowPassword(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    let finalValue = value;

    if (name === "full_name") {
      finalValue = value.toUpperCase();
    }

    if (name === "email") {
      finalValue = value.toLowerCase();
    }

    if (name === "mobile_number" || name === "whatsapp_number") {
      if (!/^\d{0,15}$/.test(value)) return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
    }));

    setFormError("");
  };

  // ==========================================
  // VALIDATE CREATE ADMIN FORM
  // ==========================================

  const validateForm = () => {
    if (formData.full_name.trim().length < 2) {
      return "Full name is required.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!/^\+\d{1,4}$/.test(formData.mobile_code)) {
      return "Invalid mobile country code.";
    }

    if (!/^\d{7,15}$/.test(formData.mobile_number)) {
      return "Mobile number must contain 7 to 15 digits.";
    }

    if (!/^\+\d{1,4}$/.test(formData.whatsapp_code)) {
      return "Invalid WhatsApp country code.";
    }

    if (!/^\d{7,15}$/.test(formData.whatsapp_number)) {
      return "WhatsApp number must contain 7 to 15 digits.";
    }

    if (formData.password.length < 12) {
      return "Password must contain at least 12 characters.";
    }

    if (new TextEncoder().encode(formData.password).length > 72) {
      return "Password cannot exceed 72 bytes.";
    }

    if (formData.password !== formData.confirm_password) {
      return "Passwords do not match.";
    }

    return null;
  };

  // ==========================================
  // CREATE ADMIN API
  // ==========================================

  const handleCreateAdmin = async (e) => {
    e.preventDefault();

    if (isCreating) return;

    setFormError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setIsCreating(true);

    try {
      const payload = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),

        mobile_code: formData.mobile_code,
        mobile_number: formData.mobile_number,

        whatsapp_code: formData.whatsapp_code,
        whatsapp_number: formData.whatsapp_number,

        password: formData.password,
      };

      const data = await apiRequest("/master/admins", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess(data.message || "Admin created successfully.");

      setShowCreateModal(false);
      setFormData({ ...INITIAL_FORM });
      setShowPassword(false);

      await fetchAdmins();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  // ==========================================
  // ACCOUNT STATUS MODAL
  // ==========================================

  const openStatusModal = (admin) => {
    setStatusError("");
    setSuccess("");

    setStatusModal({
      id: admin.id,
      name: admin.full_name,
      nextStatus: !admin.is_active,
    });
  };

  const closeStatusModal = () => {
    if (isUpdating) return;

    setStatusModal(null);
    setStatusError("");
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE API
  // ==========================================

  const handleStatusUpdate = async () => {
    if (!statusModal || isUpdating) return;

    setIsUpdating(true);
    setStatusError("");

    try {
      const data = await apiRequest(`/master/admins/${statusModal.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          is_active: statusModal.nextStatus,
        }),
      });

      setSuccess(data.message || "Admin status updated.");

      setStatusModal(null);

      await fetchAdmins();
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div
        className="flex flex-col sm:flex-row
        sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1
            className="text-2xl font-bold text-gray-900
            flex items-center gap-2"
          >
            <ShieldCheck className="w-7 h-7 text-blue-600" />
            Admin Management
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Create, activate and deactivate Admin accounts.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={loading}
          className="flex items-center justify-center gap-2
            bg-blue-900 hover:bg-blue-800 text-white
            px-4 py-3 rounded-lg font-medium
            disabled:opacity-50"
        >
          <UserPlus size={19} />
          Create New Admin
        </button>
      </div>

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 p-4
            bg-green-50 border border-green-200
            rounded-lg text-green-700"
        >
          <CheckCircle className="shrink-0" />

          <span className="flex-1">{success}</span>

          <button
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4
            bg-red-50 border border-red-200
            rounded-lg text-red-700"
        >
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Admins"
          value={totalAdmins}
          Icon={Users}
          color="bg-blue-50 text-blue-700"
        />

        <StatCard
          label="Active Admins"
          value={activeAdmins}
          Icon={ShieldCheck}
          color="bg-green-50 text-green-700"
        />

        <StatCard
          label="Inactive Admins"
          value={inactiveAdmins}
          Icon={ShieldOff}
          color="bg-red-50 text-red-700"
        />
      </div>

      {/* ADMIN TABLE */}

      <div
        className="bg-white border border-gray-200
        rounded-xl shadow-sm overflow-hidden"
      >
        {/* SEARCH AND FILTER */}

        <div
          className="p-4 border-b flex flex-col
          lg:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-3
              w-5 h-5 text-gray-400"
            />

            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email or badge ID..."
              aria-label="Search Admin accounts"
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter Admin status"
            className="border border-gray-300 rounded-lg
              px-4 py-2 bg-white"
          >
            <option value="all">All Admins</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={fetchAdmins}
            disabled={loading || isUpdating || isCreating}
            className="flex items-center justify-center
              gap-2 px-4 py-2 border border-gray-300
              rounded-lg hover:bg-gray-50
              disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* TABLE CONTENT */}

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading Admin accounts...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-gray-500">
            Unable to load current Admin accounts.
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-12 text-center">
            <Users
              className="w-12 h-12 text-gray-300
              mx-auto mb-3"
            />

            <p className="font-medium text-gray-700">
              {admins.length === 0
                ? "No Admin accounts created yet"
                : "No matching Admin accounts"}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              {admins.length === 0
                ? "Create your first Admin account to get started."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead
                className="bg-gray-50 text-gray-600
                uppercase text-xs"
              >
                <tr>
                  <th className="px-5 py-4">Admin</th>
                  <th className="px-5 py-4">Badge ID</th>
                  <th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredAdmins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-gray-900">
                        {admin.full_name}
                      </div>

                      <div className="text-gray-500 text-xs mt-1">
                        {admin.email}
                      </div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      {admin.badge_id || "—"}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      {admin.mobile_code} {admin.mobile_number}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      {admin.created_at
                        ? new Date(admin.created_at).toLocaleDateString("en-GB")
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-3 py-1
                          rounded-full text-xs font-semibold ${
                            admin.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                      >
                        {admin.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openStatusModal(admin)}
                        disabled={isUpdating}
                        className={`px-3 py-2 rounded-lg
                          border text-sm font-medium
                          whitespace-nowrap
                          disabled:opacity-50 ${
                            admin.is_active
                              ? "border-red-200 text-red-600 hover:bg-red-50"
                              : "border-green-200 text-green-700 hover:bg-green-50"
                          }`}
                      >
                        {admin.is_active ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div
          className="px-5 py-3 bg-gray-50
          border-t text-sm text-gray-500"
        >
          Showing {filteredAdmins.length} of {totalAdmins} Admins
        </div>
      </div>

      {/* CREATE ADMIN MODAL */}

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50
          flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-admin-title"
            className="bg-white w-full max-w-xl
              rounded-xl shadow-2xl max-h-[90vh]
              overflow-y-auto"
          >
            <div
              className="flex items-center justify-between
              p-5 border-b"
            >
              <h2
                id="create-admin-title"
                className="text-lg font-bold text-gray-900"
              >
                Create New Admin
              </h2>

              <button
                onClick={closeCreateModal}
                disabled={isCreating}
                aria-label="Close create Admin form"
              >
                <X className="text-gray-500" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAdmin}
              className="p-5 space-y-4"
              noValidate
            >
              {formError && (
                <div
                  role="alert"
                  className="bg-red-50 text-red-700
                    border border-red-200 rounded-lg
                    p-3 text-sm"
                >
                  {formError}
                </div>
              )}

              <FormField label="Full Name" name="full_name">
                <input
                  id="full_name"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  maxLength={200}
                  className={inputClass}
                  placeholder="Enter full name"
                  required
                  autoFocus
                />
              </FormField>

              <FormField label="Email Address" name="email">
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="admin@example.com"
                  required
                />
              </FormField>

              {/* MOBILE NUMBER */}

              <FormField label="Mobile Number" name="mobile_number">
                <div className="flex gap-2">
                  <input
                    name="mobile_code"
                    value={formData.mobile_code}
                    onChange={handleChange}
                    aria-label="Mobile country code"
                    className="w-24 border rounded-lg
                      px-3 py-2.5"
                  />

                  <input
                    id="mobile_number"
                    name="mobile_number"
                    inputMode="numeric"
                    value={formData.mobile_number}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Mobile number"
                    required
                  />
                </div>
              </FormField>

              {/* WHATSAPP NUMBER */}

              <FormField label="WhatsApp Number" name="whatsapp_number">
                <div className="flex gap-2">
                  <input
                    name="whatsapp_code"
                    value={formData.whatsapp_code}
                    onChange={handleChange}
                    aria-label="WhatsApp country code"
                    className="w-24 border rounded-lg
                      px-3 py-2.5"
                  />

                  <input
                    id="whatsapp_number"
                    name="whatsapp_number"
                    inputMode="numeric"
                    value={formData.whatsapp_number}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="WhatsApp number"
                    required
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      whatsapp_code: prev.mobile_code,
                      whatsapp_number: prev.mobile_number,
                    }))
                  }
                  className="text-sm text-blue-600 mt-2"
                >
                  Same as mobile number
                </button>
              </FormField>

              {/* PASSWORD */}

              <FormField label="Initial Password" name="password">
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    className={`${inputClass} pr-12`}
                    placeholder="Minimum 12 characters"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-3
                      text-gray-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </FormField>

              {/* CONFIRM PASSWORD */}

              <FormField label="Confirm Password" name="confirm_password">
                <input
                  id="confirm_password"
                  type={showPassword ? "text" : "password"}
                  name="confirm_password"
                  autoComplete="new-password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Re-enter password"
                  required
                />
              </FormField>

              {/* DEFAULT ACCOUNT DETAILS */}

              <div
                className="bg-blue-50 border
                border-blue-100 rounded-lg p-4
                grid grid-cols-2 gap-3 text-sm"
              >
                <div>
                  <p className="text-gray-500">Role</p>
                  <p className="font-semibold">Admin</p>
                </div>

                <div>
                  <p className="text-gray-500">Account Status</p>
                  <p className="font-semibold text-green-700">Active</p>
                </div>

                <div className="col-span-2 text-gray-500 text-xs">
                  Badge ID and approval status will be assigned automatically.
                </div>
              </div>

              {/* FORM ACTIONS */}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  disabled={isCreating}
                  className="px-4 py-2.5 border
                    rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2.5 bg-blue-900
                    hover:bg-blue-800 text-white
                    rounded-lg font-medium
                    disabled:opacity-50"
                >
                  {isCreating ? "Creating..." : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION MODAL */}

      {statusModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50
          flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-admin-title"
            className="bg-white w-full max-w-md
              rounded-xl shadow-2xl p-6"
          >
            <div className="flex justify-center mb-4">
              <div
                className={`p-4 rounded-full ${
                  statusModal.nextStatus
                    ? "bg-green-100 text-green-600"
                    : "bg-red-100 text-red-600"
                }`}
              >
                {statusModal.nextStatus ? (
                  <ShieldCheck size={32} />
                ) : (
                  <ShieldOff size={32} />
                )}
              </div>
            </div>

            <h2
              id="status-admin-title"
              className="text-xl font-bold text-center"
            >
              {statusModal.nextStatus
                ? "Reactivate Admin?"
                : "Deactivate Admin?"}
            </h2>

            <p
              className="text-center text-gray-600
              text-sm mt-3"
            >
              {statusModal.nextStatus
                ? `Restore dashboard access for ${statusModal.name}?`
                : `${statusModal.name} will no longer be able to log in or access protected Admin APIs.`}
            </p>

            {!statusModal.nextStatus && (
              <p
                className="text-center text-xs
                text-gray-500 mt-2"
              >
                Account records and audit history will be preserved.
              </p>
            )}

            {statusError && (
              <div
                role="alert"
                className="p-3 mt-4 bg-red-50
                  text-red-700 rounded-lg text-sm"
              >
                {statusError}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={closeStatusModal}
                disabled={isUpdating}
                className="flex-1 border rounded-lg
                  py-2.5 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={handleStatusUpdate}
                disabled={isUpdating}
                className={`flex-1 rounded-lg py-2.5
                  text-white font-medium
                  disabled:opacity-50 ${
                    statusModal.nextStatus
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
              >
                {isUpdating
                  ? "Processing..."
                  : statusModal.nextStatus
                    ? "Reactivate"
                    : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// REUSABLE STAT CARD
// ==========================================

function StatCard({ label, value, Icon, color }) {
  return (
    <div
      className="bg-white border border-gray-200
      rounded-xl p-5 shadow-sm flex items-center gap-4"
    >
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={26} />
      </div>

      <div>
        <p className="text-sm text-gray-500">{label}</p>

        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function FormField({ label, name, children }) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-medium
          text-gray-700 mb-1"
      >
        {label}

        <span className="text-red-500 ml-1">*</span>
      </label>

      {children}
    </div>
  );
}
