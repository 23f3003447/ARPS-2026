import React from "react";

const ParticipantDashboardSkeleton = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10 animate-pulse">
      <div className="p-4 md:p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* ⬅️ LEFT COLUMN SKELETON */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Profile Header Background Placeholder */}
            <div className="h-24 bg-slate-200"></div>

            <div className="px-6 pb-6 relative">
              {/* Profile Image Circle Placeholder */}
              <div className="absolute -top-12 left-6">
                <div className="w-24 h-24 bg-white rounded-full p-1.5 shadow-sm">
                  <div className="w-full h-full bg-slate-200 rounded-full"></div>
                </div>
              </div>

              {/* Inline Edit Button Mock */}
              <div className="absolute top-4 right-6 w-24 h-9 bg-slate-100 rounded-lg"></div>

              <div className="pt-16 space-y-2">
                {/* Participant Name & Badge ID Lines */}
                <div className="h-7 bg-slate-200 rounded-md w-3/4"></div>
                <div className="h-5 bg-slate-100 rounded border border-slate-200 w-24"></div>
              </div>

              {/* Progress Completion Slider Bar */}
              <div className="w-full mt-6 pt-5 border-t border-slate-100 space-y-2">
                <div className="flex justify-between">
                  <div className="h-3 bg-slate-100 rounded w-24"></div>
                  <div className="h-3 bg-slate-100 rounded w-8"></div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2"></div>
              </div>
            </div>
          </div>

          {/* QR PASS CARD SKELETON */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-5">
            <div className="w-20 h-20 bg-slate-200 rounded-xl shrink-0"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-200 rounded w-28"></div>
              <div className="h-3 bg-slate-100 rounded w-36"></div>
              <div className="h-8 bg-slate-100 rounded-xl w-full mt-2"></div>
            </div>
          </div>

          {/* GOOGLE MEET CONTAINER WIDGET SKELETON */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-slate-200 shrink-0"></div>
              <div className="space-y-1.5 flex-1">
                <div className="h-4 bg-slate-200 rounded w-36"></div>
                <div className="h-3 bg-slate-100 rounded w-28"></div>
              </div>
            </div>

            {/* Split Metrics Grid Rows */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="h-2.5 bg-slate-100 rounded w-12"></div>
                <div className="h-3.5 bg-slate-200 rounded w-20"></div>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 bg-slate-100 rounded w-12"></div>
                <div className="h-3.5 bg-slate-200 rounded w-24"></div>
              </div>
            </div>
            <div className="h-10 bg-slate-100 border border-slate-200 rounded-xl w-full"></div>
          </div>
        </div>

        {/* ➡️ RIGHT COLUMN SKELETON */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="h-6 bg-slate-200 rounded w-44"></div>
            <div className="h-6 bg-slate-100 rounded-full w-28"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. VIEWER ACCESS MODULAR MOCKUP CARD */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 h-44 md:col-span-2 flex flex-col justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0"></div>
                <div className="h-4 bg-slate-200 rounded w-28"></div>
              </div>
              <div className="mt-auto space-y-2">
                <div className="h-7 bg-slate-200 rounded w-44"></div>
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-slate-100 rounded w-24"></div>
                  <div className="h-4 w-4 bg-slate-100 rounded"></div>
                </div>
              </div>
            </div>

            {/* 2. AGENDA DATA SHEET SKELETON */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-6 h-6 rounded bg-slate-100 shrink-0"></div>
                <div className="h-4 bg-slate-200 rounded w-20"></div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-slate-200 rounded w-24"></div>
                  <div className="h-4 bg-slate-100 rounded w-16"></div>
                </div>
                <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                <div className="space-y-1.5">
                  <div className="h-3.5 bg-slate-100 rounded w-full"></div>
                  <div className="h-3.5 bg-slate-100 rounded w-5/6"></div>
                </div>
              </div>
            </div>

            {/* 3. OFFICIAL ANNOUNCEMENTS FEED SKELETON */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-6 h-6 rounded bg-slate-100 shrink-0"></div>
                <div className="h-4 bg-slate-200 rounded w-40"></div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-slate-200 rounded w-24"></div>
                  <div className="h-4 bg-slate-100 rounded w-16"></div>
                </div>
                <div className="h-4 bg-slate-200 rounded w-3/5"></div>
                <div className="space-y-1.5">
                  <div className="h-3.5 bg-slate-100 rounded w-full"></div>
                  <div className="h-3.5 bg-slate-100 rounded w-11/12"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParticipantDashboardSkeleton;
