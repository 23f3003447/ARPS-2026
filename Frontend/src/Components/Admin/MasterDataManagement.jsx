import { useState, useEffect, useCallback } from "react";

import {
  Globe,
  MapPin,
  Layers,
  Map,
  Phone,
  List,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Search,
  RefreshCw,
  Settings,
  ShieldCheck,
  Lock,
  X,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_BACKEND_URL;

// ==========================================
// RESOURCE CONFIGURATION
// ==========================================

const RESOURCES = [
  {
    key: "countries",
    dataKey: "countries",
    label: "Countries",
    singular: "Country",
    icon: Globe,
  },
  {
    key: "pranths",
    dataKey: "pranths",
    label: "Pranths",
    singular: "Pranth",
    icon: MapPin,
  },
  {
    key: "vibhags",
    dataKey: "vibhags",
    label: "Vibhags",
    singular: "Vibhag",
    icon: Layers,
  },
  {
    key: "bhags",
    dataKey: "bhags",
    label: "Bhags",
    singular: "Bhag",
    icon: Map,
  },
  {
    key: "country-codes",
    dataKey: "country_codes",
    label: "Country Codes",
    singular: "Country Code",
    icon: Phone,
  },
  {
    key: "categories",
    dataKey: "participant_categories",
    label: "Participant Categories",
    singular: "Participant Category",
    icon: List,
  },
];

const INITIAL_DATA = {
  master_country_id: null,
  master_country: "",
  countries: [],
  pranths: [],
  vibhags: [],
  bhags: [],
  country_codes: [],
  participant_categories: [],
};

const INPUT_CLASS =
  "w-full border border-gray-300 rounded-lg " +
  "px-3 py-2.5 focus:outline-none " +
  "focus:ring-2 focus:ring-blue-500";

const RESERVED_BADGE_CODES = ["MA", "AD", "VT", "AC"];

// ==========================================
// API REQUEST HELPER
// ==========================================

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

// ==========================================
// INITIAL FORM VALUES
// ==========================================

function getInitialForm(resource) {
  switch (resource) {
    case "pranths":
      return {
        name: "",
        country_id: "",
      };

    case "bhags":
      return {
        name: "",
        vibhag_id: "",
      };

    case "country-codes":
      return {
        country_name: "",
        dial_code: "",
      };

    case "categories":
      return {
        name: "",
        badge_code: "",
        requires_region: true,
      };
    default:
      return {
        name: "",
      };
  }
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function MasterDataManagement() {
  const [data, setData] = useState(INITIAL_DATA);

  const [activeTab, setActiveTab] = useState("countries");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formModal, setFormModal] = useState(null);
  const [formData, setFormData] = useState({});
  const [formError, setFormError] = useState("");

  const [statusModal, setStatusModal] = useState(null);
  const [statusError, setStatusError] = useState("");

  const [selectedMasterCountry, setSelectedMasterCountry] = useState("");

  const [showMasterConfirmation, setShowMasterConfirmation] = useState(false);

  const [masterError, setMasterError] = useState("");

  const [saving, setSaving] = useState(false);

  const config = RESOURCES.find((resource) => resource.key === activeTab);

  const records = data[config.dataKey] || [];

  // ==========================================
  // FETCH MASTER DATA
  // ==========================================

  const fetchMasterData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await apiRequest("/master/master-data");

      setData({
        ...INITIAL_DATA,
        ...result,
      });

      setSelectedMasterCountry(String(result.master_country_id || ""));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMasterData();
  }, [fetchMasterData]);

  // ==========================================
  // ACTIVE PARENT RECORDS
  // ==========================================

  const activeCountries = data.countries.filter((country) => country.is_active);

  const activeVibhags = data.vibhags.filter((vibhag) => vibhag.is_active);

  const getCountryName = (id) =>
    data.countries.find((country) => country.id === Number(id))?.name ||
    "Unknown";

  const getVibhagName = (id) =>
    data.vibhags.find((vibhag) => vibhag.id === Number(id))?.name || "Unknown";

  const getRecordName = (record) => record.name || record.country_name || "";

  // ==========================================
  // STATISTICS
  // ==========================================

  const activeCount = records.filter((record) => record.is_active).length;

  const inactiveCount = records.length - activeCount;

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredRecords = records.filter((record) => {
    const query = searchTerm.trim().toLowerCase();

    const searchableValues = [
      record.name,
      record.country_name,
      record.dial_code,
      record.country_id ? getCountryName(record.country_id) : "",
      record.vibhag_id ? getVibhagName(record.vibhag_id) : "",
    ];

    const matchesSearch = searchableValues.some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(query),
    );

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && record.is_active) ||
      (statusFilter === "inactive" && !record.is_active);

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // CHANGE RESOURCE TAB
  // ==========================================

  const changeTab = (key) => {
    setActiveTab(key);
    setSearchTerm("");
    setStatusFilter("all");
    setSuccess("");
  };

  // ==========================================
  // ADD RECORD
  // ==========================================

  const openAddModal = () => {
    setFormData(getInitialForm(activeTab));
    setFormError("");
    setSuccess("");

    setFormModal({
      mode: "create",
      resource: activeTab,
      id: null,
    });
  };

  // ==========================================
  // EDIT RECORD
  // ==========================================

  const openEditModal = (record) => {
    const values = getInitialForm(activeTab);

    Object.keys(values).forEach((key) => {
      values[key] = record[key] ?? values[key];
    });

    setFormData(values);
    setFormError("");
    setSuccess("");

    setFormModal({
      mode: "edit",
      resource: activeTab,
      id: record.id,
      originalName: record.name,
    });
  };

  const closeFormModal = () => {
    if (saving) return;

    setFormModal(null);
    setFormData({});
    setFormError("");
  };

  const updateField = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  };

  // ==========================================
  // FORM VALIDATION
  // ==========================================

  const buildPayload = () => {
    const resource = formModal.resource;

    const payload = { ...formData };

    const nameField = resource === "country-codes" ? "country_name" : "name";

    payload[nameField] = String(payload[nameField] || "").trim();

    if (payload[nameField].length < 2) {
      throw new Error("Name must contain at least 2 characters.");
    }

    if (payload[nameField].length > 100) {
      throw new Error("Name cannot exceed 100 characters.");
    }

    if (payload[nameField].toUpperCase() === "NA") {
      throw new Error("NA is a reserved system value.");
    }

    if (resource === "pranths") {
      payload.country_id = Number(payload.country_id);

      if (
        !activeCountries.some((country) => country.id === payload.country_id)
      ) {
        throw new Error("Please select an active country.");
      }
    }

    if (resource === "bhags") {
      payload.vibhag_id = Number(payload.vibhag_id);

      if (!activeVibhags.some((vibhag) => vibhag.id === payload.vibhag_id)) {
        throw new Error("Please select an active Vibhag.");
      }
    }

    if (resource === "country-codes") {
      payload.dial_code = payload.dial_code.trim();

      if (!/^\+[1-9]\d{0,2}$/.test(payload.dial_code)) {
        throw new Error("Enter a valid calling code, for example +968.");
      }
    }

    if (resource === "categories") {
      payload.badge_code = String(payload.badge_code || "")
        .trim()
        .toUpperCase();

      if (!/^[A-Z]{2}$/.test(payload.badge_code)) {
        throw new Error("Badge code must contain exactly two letters.");
      }

      if (RESERVED_BADGE_CODES.includes(payload.badge_code)) {
        throw new Error(`${payload.badge_code} is reserved for system use.`);
      }
    }

    return payload;
  };

  // ==========================================
  // CREATE / UPDATE RECORD
  // ==========================================

  const handleSave = async (event) => {
    event.preventDefault();

    if (!formModal || saving) return;

    setFormError("");
    setSaving(true);

    try {
      const payload = buildPayload();

      const isEdit = formModal.mode === "edit";

      const endpoint = isEdit
        ? `/master/${formModal.resource}/${formModal.id}`
        : `/master/${formModal.resource}`;

      const result = await apiRequest(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      setSuccess(result.message || "Record saved successfully.");

      setFormModal(null);
      setFormData({});

      await fetchMasterData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // REMOVE / RESTORE RECORD
  // ==========================================

  const openStatusModal = (record) => {
    setStatusError("");
    setSuccess("");

    setStatusModal({
      id: record.id,
      resource: activeTab,
      name: getRecordName(record),
      nextStatus: !record.is_active,
    });
  };

  const handleStatusUpdate = async () => {
    if (!statusModal || saving) return;

    setSaving(true);
    setStatusError("");

    try {
      const result = await apiRequest(
        `/master/${statusModal.resource}/${statusModal.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            is_active: statusModal.nextStatus,
          }),
        },
      );

      setSuccess(result.message || "Record status updated.");

      setStatusModal(null);

      await fetchMasterData();
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CHANGE MASTER COUNTRY
  // ==========================================

  const handleMasterCountryUpdate = async () => {
    if (saving || !selectedMasterCountry) return;

    setSaving(true);
    setMasterError("");

    try {
      const result = await apiRequest("/master/registration-settings", {
        method: "PATCH",
        body: JSON.stringify({
          master_country_id: Number(selectedMasterCountry),
        }),
      });

      setSuccess(result.message || "Master Country updated.");

      setShowMasterConfirmation(false);

      await fetchMasterData();
    } catch (err) {
      setMasterError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // RESOURCE-SPECIFIC DETAILS
  // ==========================================

  const getRecordDetails = (record) => {
    switch (activeTab) {
      case "countries":
        return record.id === data.master_country_id
          ? "Passport and visa exempt"
          : "Passport required";

      case "pranths":
        return getCountryName(record.country_id);

      case "vibhags":
        return `${
          data.bhags.filter(
            (bhag) => bhag.vibhag_id === record.id && bhag.is_active,
          ).length
        } active Bhags`;

      case "bhags":
        return getVibhagName(record.vibhag_id);

      case "country-codes":
        return record.dial_code;

      case "categories":
        return `${record.badge_code} · ${
          record.requires_region ? "Region required" : "Region not required"
        }`;

      default:
        return "—";
    }
  };

  // Category creation is temporarily disabled
  // until dynamic badge generation is implemented.

  const addDisabled = loading || saving || Boolean(error);

  // ==========================================
  // PAGE RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div
        className="flex flex-col sm:flex-row
        sm:justify-between sm:items-center gap-4"
      >
        <div>
          <h1
            className="text-2xl font-bold text-gray-900
            flex items-center gap-2"
          >
            <Settings className="text-blue-600" />
            Master Data Management
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Configure registration options and requirements.
          </p>
        </div>

        <button
          onClick={fetchMasterData}
          disabled={loading || saving}
          className="flex items-center justify-center
            gap-2 border rounded-lg px-4 py-2.5
            bg-white hover:bg-gray-50
            disabled:opacity-50"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* NOTIFICATIONS */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 p-4
            rounded-lg border border-green-200
            bg-green-50 text-green-700"
        >
          <CheckCircle size={20} />

          <span className="flex-1">{success}</span>

          <button
            onClick={() => setSuccess("")}
            aria-label="Dismiss notification"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} />}

      {/* MASTER COUNTRY CONFIGURATION */}

      <div
        className="bg-white border border-gray-200
        rounded-xl shadow-sm p-5"
      >
        <div className="flex items-start gap-4">
          <div
            className="p-3 bg-blue-50 rounded-xl
            text-blue-700"
          >
            <Globe size={28} />
          </div>

          <div className="flex-1">
            <p className="text-sm text-gray-500">Current Master Country</p>

            <h2 className="text-xl font-bold text-gray-900">
              {data.master_country || "Not configured"}
            </h2>

            <div
              className="flex items-center gap-2
              text-sm text-green-700 mt-2"
            >
              <ShieldCheck size={17} />
              Passport and visa information not required
            </div>
          </div>
        </div>

        <div className="border-t mt-5 pt-5">
          <label
            htmlFor="master-country"
            className="block text-sm font-medium mb-2"
          >
            Change Master Country
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              id="master-country"
              value={selectedMasterCountry}
              onChange={(event) => setSelectedMasterCountry(event.target.value)}
              disabled={loading || saving || Boolean(error)}
              className={INPUT_CLASS}
            >
              <option value="">Select country</option>

              {activeCountries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setMasterError("");
                setShowMasterConfirmation(true);
              }}
              disabled={
                loading ||
                saving ||
                Boolean(error) ||
                !selectedMasterCountry ||
                Number(selectedMasterCountry) === data.master_country_id
              }
              className="bg-blue-900 text-white
                px-5 py-2.5 rounded-lg whitespace-nowrap
                hover:bg-blue-800 disabled:opacity-50"
            >
              Save Master Country
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-3">
            Changes apply to new participant registrations. Existing passport
            and visa records are preserved.
          </p>
        </div>
      </div>

      {/* RESOURCE TABS */}

      <div
        className="grid grid-cols-2 sm:grid-cols-3
        xl:grid-cols-6 gap-3"
      >
        {RESOURCES.map((resource) => {
          const Icon = resource.icon;

          const count = data[resource.dataKey]?.length || 0;

          return (
            <button
              key={resource.key}
              onClick={() => changeTab(resource.key)}
              className={`p-4 rounded-xl border text-left
                transition-colors ${
                  activeTab === resource.key
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
            >
              <Icon
                size={23}
                className={
                  activeTab === resource.key ? "text-blue-700" : "text-gray-500"
                }
              />

              <p className="text-2xl font-bold mt-2">{count}</p>

              <p className="text-xs text-gray-600 mt-1">{resource.label}</p>
            </button>
          );
        })}
      </div>

      {/* ACTIVE RESOURCE HEADER */}

      <div
        className="flex flex-col sm:flex-row
        sm:items-center sm:justify-between gap-3"
      >
        <div>
          <h2 className="text-xl font-bold text-gray-900">{config.label}</h2>

          <p className="text-sm text-gray-500 mt-1">
            {activeCount} active · {inactiveCount} inactive
          </p>
        </div>

        <button
          onClick={openAddModal}
          disabled={addDisabled}
          className="flex items-center justify-center
            gap-2 bg-blue-900 text-white rounded-lg
            px-4 py-2.5 hover:bg-blue-800
            disabled:opacity-50"
        >
          <Plus size={19} />
          Add {config.singular}
        </button>
      </div>

      {/* RESOURCE TABLE */}

      <div
        className="bg-white border border-gray-200
        rounded-xl shadow-sm overflow-hidden"
      >
        <div
          className="flex flex-col sm:flex-row
          gap-3 border-b p-4"
        >
          <div className="relative flex-1">
            <Search size={19} className="absolute left-3 top-3 text-gray-400" />

            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search ${config.label.toLowerCase()}...`}
              aria-label="Search master data"
              className={`${INPUT_CLASS} pl-10`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
            className="border border-gray-300
              rounded-lg px-4 py-2 bg-white"
          >
            <option value="all">All records</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center p-12 text-gray-500">
            Loading master data...
          </div>
        ) : error ? (
          <div className="text-center p-12 text-gray-500">
            Unable to load master data.
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="text-center p-12">
            <Layers size={44} className="mx-auto text-gray-300 mb-3" />

            <p className="text-gray-700 font-medium">
              No matching records found
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Add a record or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead
                className="bg-gray-50 uppercase
                text-xs text-gray-600"
              >
                <tr>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Details</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredRecords.map((record) => {
                  const isMasterCountry =
                    activeTab === "countries" &&
                    record.id === data.master_country_id;

                  return (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <p
                          className="font-semibold
                          text-gray-900"
                        >
                          {getRecordName(record)}
                        </p>

                        {isMasterCountry && (
                          <span
                            className="inline-flex
                            mt-1 px-2 py-1 rounded
                            text-xs bg-blue-100 text-blue-700"
                          >
                            Master Country
                          </span>
                        )}
                      </td>

                      <td
                        className="px-5 py-4
                        text-gray-600 whitespace-nowrap"
                      >
                        {getRecordDetails(record)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full
                            px-3 py-1 text-xs font-medium ${
                              record.is_active
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                        >
                          {record.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(record)}
                            disabled={saving}
                            title="Edit record"
                            aria-label={`Edit ${getRecordName(record)}`}
                            className="p-2 border border-blue-200
                              rounded-lg text-blue-600
                              hover:bg-blue-50
                              disabled:opacity-50"
                          >
                            <Pencil size={17} />
                          </button>

                          {isMasterCountry ? (
                            <div
                              className="p-2 text-gray-400"
                              title="Select another Master Country first"
                            >
                              <Lock size={17} />
                            </div>
                          ) : (
                            <button
                              onClick={() => openStatusModal(record)}
                              disabled={saving}
                              title={
                                record.is_active
                                  ? "Remove record"
                                  : "Restore record"
                              }
                              className={`p-2 border rounded-lg
                                disabled:opacity-50 ${
                                  record.is_active
                                    ? "border-red-200 text-red-600 hover:bg-red-50"
                                    : "border-green-200 text-green-700 hover:bg-green-50"
                                }`}
                            >
                              {record.is_active ? (
                                <Trash2 size={17} />
                              ) : (
                                <RotateCcw size={17} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div
          className="border-t p-4 bg-gray-50
          text-sm text-gray-500"
        >
          Showing {filteredRecords.length} of {records.length} records
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {formModal && (
        <Modal
          title={
            `${formModal.mode === "edit" ? "Edit" : "Add"} ` + config.singular
          }
          onClose={closeFormModal}
          busy={saving}
        >
          <form onSubmit={handleSave} className="space-y-4">
            {formError && <ErrorMessage message={formError} />}

            {/* NAME FIELD */}

            {formModal.resource === "country-codes" ? (
              <Field label="Country Name">
                <input
                  value={formData.country_name || ""}
                  onChange={(event) =>
                    updateField("country_name", event.target.value)
                  }
                  placeholder="Enter country name"
                  maxLength={100}
                  className={INPUT_CLASS}
                  required
                  autoFocus
                />
              </Field>
            ) : (
              <Field label={`${config.singular} Name`}>
                <input
                  value={formData.name || ""}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder={`Enter ${config.singular.toLowerCase()} name`}
                  maxLength={100}
                  className={INPUT_CLASS}
                  required
                  autoFocus
                />
              </Field>
            )}

            {/* PRANTH PARENT COUNTRY */}

            {formModal.resource === "pranths" && (
              <Field label="Country">
                <select
                  value={formData.country_id || ""}
                  onChange={(event) =>
                    updateField("country_id", event.target.value)
                  }
                  className={INPUT_CLASS}
                  required
                >
                  <option value="">Select country</option>

                  {activeCountries.map((country) => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {/* BHAG PARENT VIBHAG */}

            {formModal.resource === "bhags" && (
              <Field label="Vibhag">
                <select
                  value={formData.vibhag_id || ""}
                  onChange={(event) =>
                    updateField("vibhag_id", event.target.value)
                  }
                  className={INPUT_CLASS}
                  required
                >
                  <option value="">Select Vibhag</option>

                  {activeVibhags.map((vibhag) => (
                    <option key={vibhag.id} value={vibhag.id}>
                      {vibhag.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {/* CALLING CODE */}

            {formModal.resource === "country-codes" && (
              <Field label="International Calling Code">
                <input
                  value={formData.dial_code || ""}
                  onChange={(event) =>
                    updateField("dial_code", event.target.value)
                  }
                  placeholder="+968"
                  maxLength={4}
                  className={INPUT_CLASS}
                  required
                />
              </Field>
            )}

            {/* PARTICIPANT CATEGORY BADGE CODE */}

            {formModal.resource === "categories" && (
              <Field label="Badge Code">
                <input
                  type="text"
                  value={formData.badge_code || ""}
                  onChange={(event) =>
                    updateField(
                      "badge_code",

                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z]/g, "")
                        .slice(0, 2),
                    )
                  }
                  placeholder="Example: ID"
                  maxLength={2}
                  className={INPUT_CLASS}
                  required
                />

                <p className="text-xs text-gray-500 mt-2">
                  Two unique uppercase letters. Reserved codes: MA, AD, VT, AC.
                </p>

                {formData.badge_code?.length === 2 && (
                  <div
                    className="mt-3 border rounded-lg
        bg-slate-50 p-3"
                  >
                    <p className="text-xs text-gray-500">Example Badge ID</p>

                    <p
                      className="font-mono text-lg
          font-bold text-blue-700"
                    >
                      AR2026{formData.badge_code}0001
                    </p>
                  </div>
                )}
              </Field>
            )}

            {/* CATEGORY CONFIGURATION */}

            {formModal.resource === "categories" && (
              <div className="border rounded-lg p-4">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.requires_region)}
                    onChange={(event) =>
                      updateField("requires_region", event.target.checked)
                    }
                    className="w-4 h-4"
                  />

                  <span className="font-medium text-sm">
                    Require Pranth and country selection
                  </span>
                </label>

                <p className="text-xs text-gray-500 mt-2">
                  If disabled, this category will use the internal NA region and
                  require passport details.
                </p>
              </div>
            )}

            {/* FORM BUTTONS */}

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={closeFormModal}
                disabled={saving}
                className="px-4 py-2.5 border rounded-lg"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-blue-900
                  hover:bg-blue-800 text-white
                  rounded-lg disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : formModal.mode === "edit"
                    ? "Save Changes"
                    : "Add Record"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* STATUS CONFIRMATION */}

      {statusModal && (
        <Modal
          title={statusModal.nextStatus ? "Restore Record" : "Remove Record"}
          busy={saving}
          onClose={() => {
            if (!saving) setStatusModal(null);
          }}
        >
          <div className="space-y-4">
            <p className="text-gray-700">
              Are you sure you want to{" "}
              {statusModal.nextStatus ? "restore" : "remove"}{" "}
              <strong>{statusModal.name}</strong>?
            </p>

            <p className="text-sm text-gray-500">
              {statusModal.nextStatus
                ? "This record will become available for new registrations."
                : "This record will disappear from new registration forms. Existing registrations will be preserved."}
            </p>

            {statusError && <ErrorMessage message={statusError} />}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setStatusModal(null)}
                disabled={saving}
                className="flex-1 border rounded-lg py-2.5"
              >
                Cancel
              </button>

              <button
                onClick={handleStatusUpdate}
                disabled={saving}
                className={`flex-1 rounded-lg py-2.5
                  text-white disabled:opacity-50 ${
                    statusModal.nextStatus
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
              >
                {saving
                  ? "Processing..."
                  : statusModal.nextStatus
                    ? "Restore"
                    : "Remove"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MASTER COUNTRY CONFIRMATION */}

      {showMasterConfirmation && (
        <Modal
          title="Change Master Country?"
          busy={saving}
          onClose={() => {
            if (!saving) {
              setShowMasterConfirmation(false);
            }
          }}
        >
          <div className="space-y-4">
            <div className="bg-gray-50 border rounded-lg p-4">
              <p className="text-sm text-gray-500">Current Master Country</p>

              <p className="font-semibold">{data.master_country}</p>

              <p className="text-sm text-gray-500 mt-4">New Master Country</p>

              <p className="font-semibold text-blue-700">
                {getCountryName(selectedMasterCountry)}
              </p>
            </div>

            <div className="text-sm text-gray-600 space-y-2">
              <p>
                New registrations from{" "}
                <strong>{getCountryName(selectedMasterCountry)}</strong> will
                not require passport or visa details.
              </p>

              <p>
                New registrations from other countries, including the previous
                Master Country, will require passport details.
              </p>

              <p>Existing participant information will remain unchanged.</p>
            </div>

            {masterError && <ErrorMessage message={masterError} />}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowMasterConfirmation(false)}
                disabled={saving}
                className="flex-1 border rounded-lg py-2.5"
              >
                Cancel
              </button>

              <button
                onClick={handleMasterCountryUpdate}
                disabled={saving}
                className="flex-1 bg-blue-900
                  text-white rounded-lg py-2.5
                  disabled:opacity-50"
              >
                {saving ? "Updating..." : "Confirm Change"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function Field({ label, children }) {
  return (
    <label className="block">
      <span
        className="block text-sm font-medium
        text-gray-700 mb-1"
      >
        {label}

        <span className="text-red-500 ml-1">*</span>
      </span>

      {children}
    </label>
  );
}

// ==========================================
// REUSABLE ERROR MESSAGE
// ==========================================

function ErrorMessage({ message }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 p-3
        rounded-lg border border-red-200
        bg-red-50 text-red-700 text-sm"
    >
      <AlertCircle size={19} className="shrink-0" />

      <span>{message}</span>
    </div>
  );
}

// ==========================================
// REUSABLE MODAL
// ==========================================

function Modal({ title, children, onClose, busy }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50
      flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="master-modal-title"
        className="bg-white rounded-xl shadow-xl
          w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div
          className="flex items-center justify-between
          p-5 border-b"
        >
          <h2
            id="master-modal-title"
            className="text-lg font-bold text-gray-900"
          >
            {title}
          </h2>

          <button
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="text-gray-500 hover:text-gray-800"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
