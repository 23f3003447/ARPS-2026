import React from "react";

const AccompanySkeleton = () => {
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      <div className="mb-8 animate-pulse">
        <div className="h-8 bg-slate-200 rounded-md w-64 mb-3"></div>
        <div className="h-4 bg-slate-200 rounded-md w-48"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-pulse"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-slate-200 rounded-full shrink-0"></div>
              <div className="space-y-2 flex-1">
                <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-4 bg-slate-200 rounded w-full"></div>
              <div className="h-4 bg-slate-200 rounded w-5/6"></div>
            </div>
          </div>
        ))}
      </div>

      <div className="h-12 bg-slate-200 rounded-lg w-full max-w-xs animate-pulse"></div>
    </div>
  );
};

export default AccompanySkeleton;
