import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

const ShowFlowAdmin = () => {
  const [activeDay, setActiveDay] = useState("day1");

  const [flowRows, setFlowRows] = useState([]);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // =====================================
  // FETCH SHOWFLOW
  // =====================================

  const fetchFlowLogs = async (day) => {
    try {
      setInitialLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/showflow/${day}`,
        {
          credentials: "include",
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch showflow");
      }

      const data = await response.json();

      setFlowRows(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchFlowLogs(activeDay);
  }, [activeDay]);

  // =====================================
  // INPUT CHANGE
  // =====================================

  const handleInputChange = (index, field, value) => {
    const updatedRows = [...flowRows];

    updatedRows[index] = {
      ...updatedRows[index],
      [field]: value,
    };

    setFlowRows(updatedRows);
  };

  // =====================================
  // CREATE ROW
  // =====================================

  const handleAddRow = async () => {
    try {
      setLoading(true);

      const payload = {
        column1: "",
        column2: "",
        column3: "",
        column4: "",
        column5: "",
      };

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/showflow/create/${activeDay}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to create row");
      }

      await fetchFlowLogs(activeDay);

      setMessage("Row added successfully");

      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (err) {
      setError(err.message);

      setTimeout(() => {
        setError(null);
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // UPDATE ROW
  // =====================================

  const handleSaveRow = async (row) => {
    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/showflow/update/${row.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(row),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to update row");
      }

      setMessage("Row updated successfully");

      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (err) {
      setError(err.message);

      setTimeout(() => {
        setError(null);
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // DELETE ROW
  // =====================================

  const handleDeleteRow = async (rowId) => {
    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/showflow/delete/${rowId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to delete row");
      }

      setFlowRows(flowRows.filter((row) => row.id !== rowId));

      setMessage("Row deleted successfully");

      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (err) {
      setError(err.message);

      setTimeout(() => {
        setError(null);
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              ShowFlow Management
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Manage participant event flow schedules.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveDay("day1")}
              className={`px-5 py-2 rounded-xl text-sm font-bold transition ${
                activeDay === "day1"
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Day 1
            </button>

            <button
              onClick={() => setActiveDay("day2")}
              className={`px-5 py-2 rounded-xl text-sm font-bold transition ${
                activeDay === "day2"
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Day 2
            </button>
          </div>
        </div>
      </div>

      {/* ALERTS */}

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 rounded-xl flex items-center gap-3">
          <CheckCircle size={18} />
          <p className="text-sm font-semibold">{message}</p>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-xl flex items-center gap-3">
          <AlertCircle size={18} />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {/* TABLE */}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold">Column 1</th>
                <th className="px-6 py-4 font-semibold">Column 2</th>
                <th className="px-6 py-4 font-semibold">Column 3</th>
                <th className="px-6 py-4 font-semibold">Column 4</th>
                <th className="px-6 py-4 font-semibold">Column 5</th>
                <th className="px-6 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white">
              {flowRows.map((row, index) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  {[1, 2, 3, 4, 5].map((num) => (
                    <td key={num} className="px-4 py-3">
                      <input
                        type="text"
                        value={row[`column${num}`] || ""}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            `column${num}`,
                            e.target.value,
                          )
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </td>
                  ))}

                  {/* ACTIONS */}

                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      {/* SAVE */}

                      <button
                        onClick={() => handleSaveRow(row)}
                        disabled={loading}
                        className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition"
                      >
                        <Save size={18} />
                      </button>

                      {/* DELETE */}

                      <button
                        onClick={() => handleDeleteRow(row.id)}
                        disabled={loading}
                        className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}

        <div className="p-5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={handleAddRow}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-all"
          >
            <Plus size={18} />
            Add Row
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShowFlowAdmin;
