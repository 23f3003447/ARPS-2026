import { useState } from "react";
import {
  Mail,
  Send,
  Users,
  UserCheck,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

const BulkMailView = () => {
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    subject: "",
    message: "",
    target: "participants",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/admin/send-bulk-mail`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(formData),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to send bulk mail");
      }

      setMessage(result.message);

      setFormData({
        subject: "",
        message: "",
        target: "participants",
      });
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 font-sans">
      {/* HEADER */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
            <Mail size={24} className="text-blue-600" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              Bulk Mail Center
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Send reminders, announcements, and important updates to
              participants or volunteers.
            </p>
          </div>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 rounded-xl">
          <CheckCircle size={18} />
          <p className="text-sm font-semibold">{message}</p>
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-xl">
          <AlertCircle size={18} />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-5"
      >
        {/* TARGET */}
        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700">Send To</label>

          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() =>
                setFormData({
                  ...formData,
                  target: "participants",
                })
              }
              className={`border rounded-xl px-4 py-4 flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                formData.target === "participants"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Users size={18} />
              Participants
            </button>
          </div>
        </div>

        {/* SUBJECT */}
        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700">
            Email Subject
          </label>

          <input
            type="text"
            required
            value={formData.subject}
            onChange={(e) =>
              setFormData({
                ...formData,
                subject: e.target.value,
              })
            }
            placeholder="Enter email subject"
            className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
          />
        </div>

        {/* MESSAGE */}
        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700">
            Email Message
          </label>

          <textarea
            required
            rows={8}
            value={formData.message}
            onChange={(e) =>
              setFormData({
                ...formData,
                message: e.target.value,
              })
            }
            placeholder="Write your announcement or reminder..."
            className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none"
          />
        </div>

        {/* SUBMIT */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send size={18} />
                Send Bulk Mail
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BulkMailView;
