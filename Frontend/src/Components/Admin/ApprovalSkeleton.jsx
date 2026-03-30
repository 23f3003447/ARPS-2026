import React from "react";

const ApprovalSkeleton = () => {
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      {/* Header Skeleton */}
      <div className="mb-8 animate-pulse">
        <div className="h-8 bg-slate-200 rounded-md w-48 mb-3"></div>
        <div className="h-4 bg-slate-200 rounded-md w-72"></div>
      </div>

      {/* Tabs Skeleton */}
      <div className="flex gap-4 border-b border-slate-200 mb-6 animate-pulse">
        <div className="pb-3 px-1">
          <div className="h-6 w-28 bg-slate-200 rounded-md"></div>
        </div>
        <div className="pb-3 px-1">
          <div className="h-6 w-28 bg-slate-200 rounded-md"></div>
        </div>
      </div>

      {/* List Container Skeleton */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="divide-y divide-slate-100">
          {/* Generate 4 dummy rows */}
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse"
            >
              {/* Left Side: Avatar & Text */}
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="w-12 h-12 bg-slate-200 rounded-full shrink-0"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-5 bg-slate-200 rounded w-40"></div>
                  <div className="h-4 bg-slate-200 rounded w-24"></div>
                </div>
              </div>

              {/* Right Side: Action Buttons */}
              <div className="flex gap-2 w-full sm:w-auto">
                {/* Approve Button Placeholder */}
                <div className="h-10 bg-slate-200 rounded-lg flex-1 sm:w-28"></div>
                {/* Reject Button Placeholder */}
                <div className="h-10 w-10 bg-slate-200 rounded-lg shrink-0"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ApprovalSkeleton;
