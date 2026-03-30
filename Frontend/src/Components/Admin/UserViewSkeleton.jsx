import React from "react";

const UserViewSkeleton = () => {
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      {/* Header & Export Button Skeleton */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-pulse">
        <div>
          <div className="h-8 bg-slate-200 rounded-md w-64 mb-3"></div>
          <div className="h-4 bg-slate-200 rounded-md w-48"></div>
        </div>
        <div className="h-10 bg-slate-200 rounded-lg w-32"></div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Search Bar Skeleton */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="h-10 bg-slate-200 rounded-lg w-full max-w-md animate-pulse"></div>
        </div>

        {/* Table Skeleton */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Participant",
                  "Badge ID",
                  "Pranth",
                  "Visa Status",
                  "Registered",
                ].map((header, i) => (
                  <th key={i} className="px-6 py-3 text-left">
                    <div className="h-4 bg-slate-200 rounded w-20 animate-pulse"></div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {[1, 2, 3, 4, 5].map((row) => (
                <tr key={row} className="animate-pulse">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-slate-200 rounded-full shrink-0"></div>
                      <div className="h-4 bg-slate-200 rounded w-32"></div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="h-4 bg-slate-200 rounded w-24"></div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="h-4 bg-slate-200 rounded w-28"></div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="h-6 bg-slate-200 rounded-full w-20"></div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="h-4 bg-slate-200 rounded w-24"></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UserViewSkeleton;
