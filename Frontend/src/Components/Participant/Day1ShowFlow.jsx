import { useState, useEffect } from "react";
import {
  Clock,
  MapPin,
  User,
  FileText,
  AlertCircle,
  Calendar,
} from "lucide-react";

const Day1ShowFlow = () => {
  const [flowData, setFlowData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDay1Flow = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/participant/showflow/day1`,
        { method: "GET", credentials: "include" },
      );

      if (response.ok) {
        const data = await response.json();
        setFlowData(Array.isArray(data) ? data : data.rows || []);
      } else {
        setError("Failed to synchronize Day 1 schedule tracking metrics.");
      }
    } catch (err) {
      console.error("Day 1 Flow Fetch Error:", err);
      setError("Network connectivity timeout. Unable to sync tracking data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDay1Flow();
  }, []);

  // =========================================================
  // DESIGNED LOADING STATE SKELETON
  // =========================================================
  if (loading) {
    return (
      <div className="p-6 space-y-6 w-full animate-pulse bg-white rounded-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-200 rounded-xl"></div>
            <div className="space-y-2">
              <div className="h-5 bg-slate-200 rounded w-48"></div>
              <div className="h-3 bg-slate-100 rounded w-32"></div>
            </div>
          </div>
          <div className="w-24 h-7 bg-slate-100 rounded-lg"></div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="p-5 border border-slate-100 rounded-xl flex items-center justify-between gap-6 bg-slate-50/50"
            >
              <div className="w-24 h-5 bg-slate-200 rounded"></div>
              <div className="flex-1 h-5 bg-slate-200 rounded max-w-xs"></div>
              <div className="w-20 h-6 bg-slate-100 rounded-full"></div>
              <div className="w-28 h-4 bg-slate-100 rounded"></div>
              <div className="hidden md:block flex-1 h-4 bg-slate-50 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================
  // DESIGNED ERROR STATE
  // =========================================================
  if (error) {
    return (
      <div className="p-8 text-center space-y-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="w-14 h-14 bg-rose-50 border border-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle size={28} />
        </div>
        <div className="space-y-1">
          <h4 className="text-base font-bold text-slate-800">
            Timeline Sync Failed
          </h4>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">{error}</p>
        </div>
        <button
          onClick={fetchDay1Flow}
          className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-5 py-2.5 rounded-xl transition-all shadow-md shadow-blue-100 hover:scale-[1.02] active:scale-[0.98]"
        >
          Retry Synchronization
        </button>
      </div>
    );
  }

  // =========================================================
  // MAIN RENDER (HIGHLY-STYLED DESIGN)
  // =========================================================
  return (
    <div className="p-4 md:p-6 space-y-6 bg-white rounded-2xl">
      {/* Component Header Block */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl shadow-md shadow-blue-100">
            <Calendar size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">
              Day 1 Event Timeline
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Live chronological workflow sequencing blocks
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200/60 px-3 py-1.5 rounded-xl shadow-sm">
          {flowData.length} Blocks Registered
        </span>
      </div>

      {flowData.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
          <h4 className="text-sm font-bold text-slate-700">Timeline Empty</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            No scheduled sequence tracks published for Day 1 yet.
          </p>
        </div>
      ) : (
        /* Responsive Horizontal Table Workspace Container */
        <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 shadow-sm bg-white">
          <table className="w-full text-sm text-left border-collapse">
            {/* TABLE HEADER */}
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold">Column 1</th>
                <th className="px-6 py-4 font-semibold">Column 2</th>
                <th className="px-6 py-4 font-semibold">Column 3</th>
                <th className="px-6 py-4 font-semibold">Column 4</th>
                <th className="px-6 py-4 font-semibold">Column 5</th>
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody className="divide-y divide-slate-200 bg-white">
              {flowData.map((row, index) => (
                <tr
                  key={row.id || index}
                  className="hover:bg-slate-50 transition-colors"
                >
                  {/* COLUMN 1 */}
                  <td className="px-6 py-4 text-slate-700 font-medium">
                    {row.column1 || "-"}
                  </td>

                  {/* COLUMN 2 */}
                  <td className="px-6 py-4 text-slate-700">
                    {row.column2 || "-"}
                  </td>

                  {/* COLUMN 3 */}
                  <td className="px-6 py-4 text-slate-700">
                    {row.column3 || "-"}
                  </td>

                  {/* COLUMN 4 */}
                  <td className="px-6 py-4 text-slate-700">
                    {row.column4 || "-"}
                  </td>

                  {/* COLUMN 5 */}
                  <td className="px-6 py-4 text-slate-700">
                    {row.column5 || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Day1ShowFlow;
