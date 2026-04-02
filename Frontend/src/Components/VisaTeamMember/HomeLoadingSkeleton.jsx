import React from "react";

const HomeLoadingSkeleton = () => {
  return (
    <div className="animate-fadeIn pb-10 font-sans">
      <div className="h-8 bg-slate-200 rounded-md w-64 mb-6 animate-pulse"></div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
            <div className="h-20 bg-slate-300"></div>
            <div className="px-6 pb-6 relative">
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-200 rounded-full"></div>
                </div>
              </div>
              <div className="pt-14 space-y-3">
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                <div className="h-6 bg-slate-200 rounded w-1/2 mt-4"></div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4 animate-pulse">
            <div className="w-[86px] h-[86px] bg-slate-200 rounded-lg shrink-0"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-200 rounded w-3/4"></div>
              <div className="h-3 bg-slate-200 rounded w-1/2 mb-2"></div>
              <div className="h-8 bg-slate-200 rounded w-24"></div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 animate-pulse"
              >
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-4"></div>
                <div className="h-10 bg-slate-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeLoadingSkeleton;
