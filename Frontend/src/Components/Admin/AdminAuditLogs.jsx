import { useEffect, useState } from "react";
import {
  Loader2,
  AlertCircle,
  ShieldCheck,
  Mail,
  Calendar,
  Pencil,
  Trash2,
  Plus,
} from "lucide-react";

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  // =========================================
  // FETCH LOGS
  // =========================================

  const fetchLogs = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/audit-logs`,
        {
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to fetch logs");
      }

      setLogs(result);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // =========================================
  // ACTION ICON
  // =========================================

  const getActionIcon = (action) => {
    switch (action) {
      case "CREATE":
        return <Plus size={16} />;

      case "UPDATE":
        return <Pencil size={16} />;

      case "DELETE":
        return <Trash2 size={16} />;

      case "SEND":
        return <Mail size={16} />;

      default:
        return <ShieldCheck size={16} />;
    }
  };

  // =========================================
  // ACTION COLOR
  // =========================================

  const getActionStyles = (action) => {
    switch (action) {
      case "CREATE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";

      case "UPDATE":
        return "bg-blue-50 text-blue-700 border-blue-200";

      case "DELETE":
        return "bg-rose-50 text-rose-700 border-rose-200";

      case "SEND":
        return "bg-violet-50 text-violet-700 border-violet-200";

      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={32} className="animate-spin text-blue-600" />
      </div>
    );
  }

  // =========================================
  // ERROR
  // =========================================

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl px-5 py-4 flex items-center gap-3">
          <AlertCircle size={20} />
          <p className="font-semibold text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-blue-50 flex items-center justify-center">
            <ShieldCheck size={24} className="text-blue-600 sm:w-7 sm:h-7" />
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">
              Admin Activity Logs
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Track admin changes, updates, deletions, and bulk actions across
              the system.
            </p>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* --- MOBILE VIEW: Stacked Cards --- */}
        <div className="block md:hidden divide-y divide-slate-100">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              No logs found
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="p-4 hover:bg-slate-50 transition-colors space-y-3"
              >
                {/* Header: Admin & Action */}
                <div className="flex justify-between items-start gap-3">
                  <div className="font-semibold text-slate-800 text-sm">
                    {log.admin_name}
                  </div>
                  <div
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] sm:text-xs font-bold ${getActionStyles(
                      log.action_type,
                    )}`}
                  >
                    {getActionIcon(log.action_type)}
                    {log.action_type}
                  </div>
                </div>

                {/* Body: Module & Description */}
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-2">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                      Module
                    </span>
                    <span className="text-sm text-slate-700 font-semibold">
                      {log.module}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                      Description
                    </span>
                    <p className="text-sm text-slate-600 wrap-break-words leading-relaxed">
                      {log.description}
                    </p>
                  </div>
                </div>

                {/* Footer: Timestamp */}
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium pt-1">
                  <Calendar size={14} />
                  {new Date(log.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>

        {/* --- DESKTOP VIEW: Traditional Table --- */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            {/* TABLE HEADER */}
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold">Admin</th>
                <th className="px-6 py-4 font-semibold">Action</th>
                <th className="px-6 py-4 font-semibold">Module</th>
                <th className="px-6 py-4 font-semibold">Description</th>
                <th className="px-6 py-4 font-semibold">Timestamp</th>
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody className="divide-y divide-slate-200 bg-white">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    No logs found
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    {/* ADMIN */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">
                        {log.admin_name}
                      </div>
                    </td>

                    {/* ACTION */}
                    <td className="px-6 py-4">
                      <div
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${getActionStyles(
                          log.action_type,
                        )}`}
                      >
                        {getActionIcon(log.action_type)}
                        {log.action_type}
                      </div>
                    </td>

                    {/* MODULE */}
                    <td className="px-6 py-4">
                      <span className="text-slate-700 font-semibold">
                        {log.module}
                      </span>
                    </td>

                    {/* DESCRIPTION */}
                    <td className="px-6 py-4 text-slate-600 max-w-lg wrap-break-words">
                      {log.description}
                    </td>

                    {/* TIMESTAMP */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-500 text-xs">
                        <Calendar size={14} />
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminAuditLogs;
