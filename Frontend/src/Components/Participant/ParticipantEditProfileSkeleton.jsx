const ParticipantEditProfileSkeleton = () => {
  return (
    <div
      role="status"
      aria-label="Loading participant profile"
      aria-busy="true"
      className="min-h-screen bg-slate-50
        font-sans p-4 md:p-8 animate-pulse"
    >
      <div className="max-w-5xl mx-auto" aria-hidden="true">
        {/* ========================================== */}
        {/* PAGE HEADER */}
        {/* ========================================== */}

        <div className="flex items-center gap-4 mb-8">
          <div className="space-y-2">
            <div
              className="h-7 bg-slate-200
              rounded-md w-40"
            />

            <div
              className="h-4 bg-slate-200
              rounded-md w-64 max-w-full"
            />
          </div>
        </div>

        <div
          className="grid grid-cols-1
          lg:grid-cols-3 gap-6"
        >
          {/* ========================================== */}
          {/* LEFT COLUMN */}
          {/* ========================================== */}

          <div className="lg:col-span-1 space-y-6">
            {/* IDENTITY DETAILS */}

            <div
              className="bg-white rounded-2xl
              shadow-sm border border-slate-100 p-6"
            >
              <div
                className="flex items-center gap-3
                mb-6 pb-4 border-b border-slate-50"
              >
                <div
                  className="w-9 h-9
                  bg-blue-50 rounded-lg"
                />

                <div className="space-y-2">
                  <div
                    className="h-4 bg-slate-200
                    rounded w-28"
                  />

                  <div
                    className="h-3 bg-slate-100
                    rounded w-20"
                  />
                </div>

                <div
                  className="ml-auto w-4 h-4
                  bg-slate-100 rounded"
                />
              </div>

              <div className="space-y-4">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="space-y-2">
                    <div
                      className="h-3 bg-slate-100
                        rounded w-20"
                    />

                    <div
                      className="h-9 bg-slate-50
                        rounded-lg border
                        border-slate-100"
                    />
                  </div>
                ))}
              </div>

              {/* LOCKED DETAILS INFORMATION */}

              <div
                className="mt-6 bg-blue-50
                rounded-lg p-3 flex gap-3"
              >
                <div
                  className="w-5 h-5
                  bg-blue-100 rounded shrink-0"
                />

                <div className="flex-1 space-y-2">
                  <div
                    className="h-3 bg-blue-100
                    rounded w-full"
                  />

                  <div
                    className="h-3 bg-blue-100
                    rounded w-3/4"
                  />

                  <div
                    className="h-3 bg-blue-100
                    rounded w-1/2"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ========================================== */}
          {/* RIGHT COLUMN */}
          {/* ========================================== */}

          <div className="lg:col-span-2 space-y-6">
            {/* ========================================== */}
            {/* PROFILE PHOTO */}
            {/* ========================================== */}

            <div
              className="bg-white rounded-2xl
              shadow-sm border border-slate-100 p-6
              flex flex-col sm:flex-row items-center
              gap-6"
            >
              <div
                className="w-24 h-24 rounded-full
                bg-slate-100 border-4 border-white
                shadow-md shrink-0"
              />

              <div className="space-y-3">
                <div
                  className="h-5 bg-slate-200
                  rounded w-32 mx-auto sm:mx-0"
                />

                <div
                  className="h-9 bg-blue-100
                  rounded-lg w-28 mx-auto sm:mx-0"
                />

                <div
                  className="h-3 bg-slate-100
                  rounded w-36"
                />
              </div>
            </div>

            {/* ========================================== */}
            {/* CONTACT AND RESPONSIBILITY */}
            {/* ========================================== */}

            <SkeletonCard iconBackground="bg-indigo-50" titleWidth="w-48">
              <div
                className="grid grid-cols-1
                md:grid-cols-2 gap-6"
              >
                <SkeletonField />

                <SkeletonField />

                <div className="md:col-span-2">
                  <SkeletonField labelWidth="w-40" />
                </div>
              </div>
            </SkeletonCard>

            {/* ========================================== */}
            {/* PERMANENT ADDRESS */}
            {/* ========================================== */}

            <SkeletonCard iconBackground="bg-emerald-50" titleWidth="w-40">
              <SkeletonField labelWidth="w-40" inputHeight="h-24" />
            </SkeletonCard>

            {/* ========================================== */}
            {/* EMERGENCY CONTACT */}
            {/* ========================================== */}

            <SkeletonCard iconBackground="bg-orange-50" titleWidth="w-40">
              <div
                className="grid grid-cols-1
                md:grid-cols-2 gap-6"
              >
                {/* CONTACT NAME */}

                <SkeletonField labelWidth="w-28" />

                {/* RELATIONSHIP */}

                <SkeletonField labelWidth="w-24" />

                {/* EMERGENCY PHONE */}

                <div className="md:col-span-2">
                  <SkeletonField labelWidth="w-32" />

                  <div
                    className="h-3 mt-2
                    bg-slate-100 rounded
                    w-56 max-w-full"
                  />
                </div>
              </div>
            </SkeletonCard>

            {/* ========================================== */}
            {/* HEALTH AND PREFERENCES */}
            {/* ========================================== */}

            <SkeletonCard iconBackground="bg-rose-50" titleWidth="w-44">
              <div
                className="grid grid-cols-1
                md:grid-cols-2 gap-6"
              >
                {/* FOOD PREFERENCE SELECT */}

                <SkeletonField labelWidth="w-40" />

                {/* FOOD PREFERENCE SPECIFICATION */}

                <SkeletonField labelWidth="w-28" />

                {/* MEDICAL NOTES / ALLERGIES */}

                <div className="md:col-span-2">
                  <SkeletonField labelWidth="w-44" inputHeight="h-28" />

                  <div
                    className="flex justify-between
                    items-center mt-2"
                  >
                    <div
                      className="h-3 bg-slate-100
                      rounded w-12"
                    />

                    <div
                      className="h-3 bg-slate-100
                      rounded w-16"
                    />
                  </div>
                </div>
              </div>

              {/* WELLBEING INFORMATION BANNER */}

              <div
                className="mt-6 bg-rose-50
                border border-rose-100 rounded-xl
                p-4 flex items-start gap-3"
              >
                <div
                  className="w-5 h-5
                  rounded bg-rose-100 shrink-0"
                />

                <div className="flex-1 space-y-2">
                  <div
                    className="h-3 bg-rose-200
                    rounded w-28"
                  />

                  <div
                    className="h-3 bg-rose-100
                    rounded w-full"
                  />

                  <div
                    className="h-3 bg-rose-100
                    rounded w-full"
                  />

                  <div
                    className="h-3 bg-rose-100
                    rounded w-2/3"
                  />
                </div>
              </div>
            </SkeletonCard>

            {/* ========================================== */}
            {/* SAVE CHANGES BUTTON */}
            {/* ========================================== */}

            <div className="flex justify-end pt-2 pb-10">
              <div
                className="h-12 w-44
                bg-blue-100 rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>

      <span className="sr-only">Loading profile information...</span>
    </div>
  );
};

// ==========================================
// REUSABLE SKELETON CARD
// ==========================================

const SkeletonCard = ({
  iconBackground = "bg-slate-100",
  titleWidth = "w-40",
  children,
}) => (
  <div
    className="bg-white rounded-2xl
    shadow-sm border border-slate-100
    p-6 md:p-8"
  >
    <div
      className="flex items-center gap-3
      mb-6 pb-4 border-b border-slate-50"
    >
      <div
        className={`w-9 h-9 rounded-lg
          ${iconBackground}`}
      />

      <div
        className={`h-5 bg-slate-200 rounded
          ${titleWidth} max-w-full`}
      />
    </div>

    {children}
  </div>
);

// ==========================================
// REUSABLE SKELETON FIELD
// ==========================================

const SkeletonField = ({ labelWidth = "w-28", inputHeight = "h-11" }) => (
  <div className="space-y-2">
    <div
      className={`h-4 bg-slate-100 rounded
        ${labelWidth} max-w-full`}
    />

    <div
      className={`${inputHeight} bg-slate-50
        rounded-xl border border-slate-200`}
    />
  </div>
);

export default ParticipantEditProfileSkeleton;
