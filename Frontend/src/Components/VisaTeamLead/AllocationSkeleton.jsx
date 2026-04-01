import React from "react";

const AllocationSkeleton = () => {
  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER SKELETON */}
      <div className="mb-10 animate-pulse">
        <div className="h-8 bg-slate-200 rounded-lg w-64 mb-3"></div>
        <div className="h-5 bg-slate-200 rounded-md w-96"></div>
      </div>

      {/* TEAM CAPACITY SKELETON */}
      <div className="mb-10">
        <div className="h-5 bg-slate-200 rounded w-32 mb-4 animate-pulse"></div>
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white border border-slate-100 rounded-xl p-4 min-w-[200px] shrink-0 animate-pulse"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-slate-200 rounded-full shrink-0"></div>
                <div className="h-4 bg-slate-200 rounded w-24"></div>
              </div>
              <div className="h-8 bg-slate-200 rounded-lg w-full"></div>
            </div>
          ))}
        </div>
      </div>

      {/* TABLE SKELETON */}
      <div>
        <div className="h-5 bg-slate-200 rounded w-48 mb-4 animate-pulse"></div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-4 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
          </div>

          <div className="divide-y divide-slate-50">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="p-4 flex items-center gap-4 animate-pulse"
              >
                {/* User Info Col */}
                <div className="w-1/4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-200 rounded-full shrink-0"></div>
                  <div className="space-y-2 w-full">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  </div>
                </div>

                {/* Type Col */}
                <div className="w-1/4">
                  <div className="h-6 bg-slate-200 rounded-md w-20"></div>
                </div>

                {/* Dropdown Col */}
                <div className="w-1/4">
                  <div className="h-10 bg-slate-200 rounded-lg w-full max-w-[180px]"></div>
                </div>

                {/* Button Col */}
                <div className="w-1/4 flex justify-end">
                  <div className="h-10 bg-slate-200 rounded-lg w-24"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllocationSkeleton;
