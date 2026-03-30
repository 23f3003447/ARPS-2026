import React from "react";

const VisaSkeleton = () => {
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      {/* 1. Header & Back Button Skeleton */}
      <div className="mb-8 flex items-center gap-4 animate-pulse">
        <div className="w-10 h-10 bg-slate-200 rounded-lg shrink-0"></div>
        <div className="space-y-2 w-full max-w-xs">
          <div className="h-8 bg-slate-200 rounded-md w-3/4"></div>
          <div className="h-4 bg-slate-200 rounded-md w-1/2"></div>
        </div>
      </div>

      {/* 2. Team Lead Card Skeleton */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8 flex items-center gap-5 border-l-4 border-l-slate-200 animate-pulse">
        <div className="w-16 h-16 bg-slate-200 rounded-full shrink-0"></div>
        <div className="space-y-3 w-full max-w-sm">
          <div className="h-3 bg-slate-200 rounded w-20"></div>
          <div className="h-6 bg-slate-200 rounded w-48"></div>
          <div className="h-4 bg-slate-200 rounded w-64"></div>
        </div>
      </div>

      {/* 3. Team Members Header Skeleton */}
      <div className="mb-4 flex items-center gap-2 animate-pulse">
        <div className="w-5 h-5 bg-slate-200 rounded shrink-0"></div>
        <div className="h-6 bg-slate-200 rounded w-40"></div>
      </div>

      {/* 4. Volunteer Accordion Rows Skeleton */}
      <div className="space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-5 flex items-center justify-between animate-pulse"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-200 rounded-full shrink-0"></div>
              <div className="space-y-2">
                <div className="h-5 bg-slate-200 rounded w-32"></div>
                <div className="h-3 bg-slate-200 rounded w-48"></div>
              </div>
            </div>
            <div className="w-5 h-5 bg-slate-200 rounded shrink-0"></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VisaSkeleton;
