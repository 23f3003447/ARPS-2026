import React from "react";

const AccompanySkeleton = () => {
  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* HEADER SKELETON */}
      <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-pulse">
        <div className="w-full">
          <div className="h-10 bg-slate-200 rounded-lg w-3/4 max-w-xs mb-3"></div>
          <div className="h-6 bg-slate-200 rounded-md w-full max-w-md"></div>
        </div>
        <div className="h-[46px] bg-slate-200 rounded-xl w-full sm:w-44 shrink-0"></div>
      </div>

      {/* MEMBERS GRID SKELETON */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-10">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col relative overflow-hidden h-[300px] animate-pulse"
          >
            {/* Card Header Background */}
            <div className="h-16 bg-slate-50 border-b border-slate-100 w-full absolute top-0 left-0 z-0"></div>

            <div className="p-6 relative z-10 flex-1 flex flex-col">
              {/* Profile Block */}
              <div className="flex items-center gap-4 mb-5">
                <div className="w-16 h-16 bg-slate-200 rounded-full shrink-0 border-4 border-white shadow-sm"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-6 bg-slate-200 rounded-md w-3/4"></div>
                  <div className="h-4 bg-slate-200 rounded-md w-1/3"></div>
                </div>
              </div>

              {/* Details Block */}
              <div className="space-y-3 mb-6 flex-1">
                <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="w-4 h-4 bg-slate-200 rounded shrink-0"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                </div>
                <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="w-4 h-4 bg-slate-200 rounded shrink-0"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="h-8 bg-slate-200 rounded-lg w-28"></div>
                <div className="h-8 bg-slate-200 rounded-lg w-20"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AccompanySkeleton;
