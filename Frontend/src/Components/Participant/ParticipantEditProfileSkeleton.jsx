import React from "react";

const ParticipantEditProfileSkeleton = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8 animate-pulse">
      <div className="max-w-5xl mx-auto">
        {/* 🔙 HEADER SKELETON */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-11 h-11 bg-white rounded-xl border border-slate-200 shadow-sm"></div>
          <div className="space-y-2">
            <div className="h-7 bg-slate-200 rounded-md w-48"></div>
            <div className="h-4 bg-slate-100 rounded-md w-64"></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 🔒 LEFT COLUMN: LOCKED DETAILS SKELETON */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-50">
                <div className="w-9 h-9 bg-slate-100 rounded-lg"></div>
                <div className="space-y-1.5">
                  <div className="h-4 bg-slate-200 rounded w-24"></div>
                  <div className="h-3 bg-slate-100 rounded w-16"></div>
                </div>
              </div>

              {/* Locked Field Placeholders (8 fields) */}
              <div className="space-y-5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-2.5 bg-slate-100 rounded w-16"></div>
                    <div className="h-9 bg-slate-50 rounded-lg border border-slate-100"></div>
                  </div>
                ))}
              </div>

              {/* Info Banner Placeholder */}
              <div className="mt-6 h-16 bg-blue-50/50 rounded-lg"></div>
            </div>
          </div>

          {/* ✍️ RIGHT COLUMN: EDITABLE FIELDS SKELETON */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Photo Card Skeleton */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-slate-100 border-4 border-white shadow-md"></div>
              <div className="flex-1 space-y-3">
                <div className="h-5 bg-slate-200 rounded w-32 mx-auto sm:mx-0"></div>
                <div className="h-4 bg-slate-100 rounded w-full"></div>
                <div className="h-4 bg-slate-100 rounded w-3/4"></div>
              </div>
            </div>

            {/* Form Section Cards (Contact, Emergency, Preferences) */}
            {[1, 2, 3].map((section) => (
              <div
                key={section}
                className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8"
              >
                {/* Section Header */}
                <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-50">
                  <div className="w-9 h-9 bg-slate-50 rounded-lg"></div>
                  <div className="h-5 bg-slate-200 rounded w-48"></div>
                </div>

                {/* Input Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[1, 2, 3, 4].map((field) => (
                    <div key={field} className="space-y-2">
                      <div className="h-4 bg-slate-100 rounded w-28"></div>
                      <div className="h-11 bg-slate-50 rounded-xl border border-slate-200"></div>
                    </div>
                  ))}
                  {/* Textarea Placeholder (For the last section) */}
                  {section === 3 && (
                    <div className="md:col-span-2 space-y-2">
                      <div className="h-4 bg-slate-100 rounded w-32"></div>
                      <div className="h-28 bg-slate-50 rounded-xl border border-slate-200"></div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Save Button Placeholder */}
            <div className="flex justify-end pt-2 pb-10">
              <div className="h-12 w-44 bg-slate-200 rounded-xl"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParticipantEditProfileSkeleton;
