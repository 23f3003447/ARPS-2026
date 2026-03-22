const ParticipantDashboardSkeleton = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10 animate-pulse">
      <div className="p-4 md:p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
        {/* ⬅️ LEFT COLUMN SKELETON */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Profile Header Gradient Placeholder */}
            <div className="h-20 bg-slate-200"></div>

            <div className="px-6 pb-6 relative">
              {/* Profile Image Placeholder */}
              <div className="absolute -top-10 left-6">
                <div className="w-20 h-20 bg-white rounded-full p-1 shadow-sm">
                  <div className="w-full h-full bg-slate-200 rounded-full"></div>
                </div>
              </div>

              {/* Edit Button Placeholder */}
              <div className="absolute top-4 right-6 w-16 h-8 bg-slate-100 rounded-md"></div>

              <div className="pt-14 space-y-2">
                {/* Name & ID Placeholders */}
                <div className="h-6 bg-slate-200 rounded-md w-3/4"></div>
                <div className="h-4 bg-slate-100 rounded-md w-1/2"></div>
              </div>

              {/* Progress Bar Placeholder */}
              <div className="w-full mt-5 pt-4 border-t border-slate-100">
                <div className="flex justify-between mb-2">
                  <div className="h-3 bg-slate-100 rounded w-20"></div>
                  <div className="h-3 bg-slate-100 rounded w-8"></div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5"></div>
              </div>
            </div>
          </div>

          {/* QR CARD SKELETON */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="w-20 h-20 bg-slate-200 rounded-lg shrink-0"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-200 rounded w-24"></div>
              <div className="h-3 bg-slate-100 rounded w-32"></div>
              <div className="h-7 bg-slate-100 rounded w-20 mt-2"></div>
            </div>
          </div>
        </div>

        {/* ➡️ RIGHT COLUMN SKELETON */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="h-6 bg-slate-200 rounded w-40"></div>
            <div className="h-6 bg-slate-100 rounded-full w-24"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Generating 4 ModuleCard Skeletons */}
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="bg-white p-5 rounded-xl border border-slate-200 h-40 flex flex-col justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0"></div>
                  <div className="h-4 bg-slate-200 rounded w-24"></div>
                </div>
                <div className="mt-auto space-y-3">
                  <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-3 bg-slate-100 rounded w-1/2"></div>
                    <div className="h-4 w-4 bg-slate-100 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default ParticipantDashboardSkeleton;
