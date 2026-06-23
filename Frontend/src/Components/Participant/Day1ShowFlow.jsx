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
    <div className="p-4 md:p-6 space-y-4 md:space-y-6 bg-white rounded-2xl">
      {/* Component Header Block */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 bg-linear-to-br from-blue-500 to-indigo-600 text-white rounded-xl shadow-md shadow-blue-100 shrink-0">
            <Calendar size={20} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight">
              Day 1 Samayasarini
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
              Live chronological workflow sequencing blocks
            </p>
          </div>
        </div>
      </div>

      {flowData.length === 0 ? (
        <div className="text-center py-10 sm:py-12 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300 mx-auto mb-2.5" />
          <h4 className="text-sm font-bold text-slate-700">Timeline Empty</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto px-4">
            No scheduled sequence tracks published for Day 1 yet.
          </p>
        </div>
      ) : (
        <>
          {/* --- MOBILE VIEW: Card Layout --- */}
          <div className="block md:hidden space-y-4">
            {flowData.map((row, index) => (
              <div
                key={row.id || index}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3"
              >
                {/* Time Blocks - Side by Side */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                      Start Time (IST)
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {row.column1 || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                      End Time (IST)
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {row.column2 || "-"}
                    </span>
                  </div>
                </div>

                {/* Duration/Time */}
                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Time Duration
                  </span>
                  <span className="text-sm text-slate-700 font-medium">
                    {row.column3 || "-"}
                  </span>
                </div>

                {/* Description */}
                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Description
                  </span>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                    {row.column4 || "-"}
                  </p>
                </div>

                {/* Karyakartha */}
                <div className="pt-2 border-t border-slate-100">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Karyakartha
                  </span>
                  <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-md border border-indigo-100">
                    {row.column5 || "-"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* --- DESKTOP VIEW: Traditional Table --- */}
          <div className="hidden md:block w-full overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white">
            <table className="w-full min-w-[1000px] text-sm text-left border-collapse table-auto">
              {/* TABLE HEADER */}
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-6 py-4 font-semibold whitespace-nowrap">
                    Start Time (IST)
                  </th>
                  <th className="px-6 py-4 font-semibold whitespace-nowrap">
                    End Time (IST)
                  </th>
                  <th className="px-6 py-4 font-semibold whitespace-nowrap">
                    Duration
                  </th>
                  <th className="px-6 py-4 font-semibold">Description</th>
                  <th className="px-6 py-4 font-semibold whitespace-nowrap">
                    Karyakartha
                  </th>
                </tr>
              </thead>

              {/* TABLE BODY */}
              <tbody className="divide-y divide-slate-200">
                {flowData.map((row, index) => (
                  <tr
                    key={row.id || index}
                    className="hover:bg-slate-50 transition-colors align-top"
                  >
                    <td className="px-6 py-4 text-slate-700 font-medium">
                      <div className="whitespace-pre-wrap break-words min-w-[180px]">
                        {row.column1 || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      <div className="whitespace-pre-wrap break-words min-w-[180px]">
                        {row.column2 || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      <div className="whitespace-pre-wrap break-words min-w-[120px]">
                        {row.column3 || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      <div className="whitespace-pre-wrap break-words max-w-[500px]">
                        {row.column4 || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      <div className="whitespace-pre-wrap break-words max-w-[250px]">
                        {row.column5 || "-"}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default Day1ShowFlow;
