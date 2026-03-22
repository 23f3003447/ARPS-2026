import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

const DashboardErrorState = ({ onRetry }) => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
      <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertCircle size={32} />
      </div>
      <h2 className="text-xl font-bold text-slate-800 mb-2">
        Unable to Load Dashboard
      </h2>
      <p className="text-slate-500 text-sm mb-6 leading-relaxed">
        We encountered a problem while fetching your logistics data. This might
        be due to a temporary server issue or session timeout.
      </p>
      <div className="space-y-3">
        <button
          onClick={onRetry}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-colors shadow-lg shadow-blue-100"
        >
          Try Again
        </button>
        <Link
          to="/"
          className="block w-full text-slate-500 hover:text-slate-700 text-sm font-medium py-2"
        >
          Back to Home
        </Link>
      </div>
    </div>
  </div>
);
export default DashboardErrorState;
