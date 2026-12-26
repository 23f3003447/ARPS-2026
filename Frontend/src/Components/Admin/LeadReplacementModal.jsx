import { useState, useEffect, useRef } from "react";

import { AlertTriangle, ArrowDownUp, X } from "lucide-react";

const LeadReplacementModal = ({
  currentLead,
  candidates,
  onCancel,
  onConfirm,
}) => {
  const dialogRef = useRef(null);

  const [replacementId, setReplacementId] = useState("");

  const selectedVolunteer = candidates.find(
    (v) => String(v.volunteer_id) === replacementId,
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="replacement-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="
        fixed inset-0 m-auto
        w-[92vw] max-w-lg
        max-h-[90dvh] overflow-y-auto
        rounded-2xl border border-slate-200
        bg-white p-0 shadow-2xl
        backdrop:bg-slate-900/50
        backdrop:backdrop-blur-sm
      "
    >
      <div className="p-5 sm:p-7">
        {/* HEADER */}

        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <ArrowDownUp size={24} />
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <h2 id="replacement-title" className="text-xl font-bold text-slate-900">
          Replace {currentLead.team} Team Lead
        </h2>

        <p className="text-sm text-slate-500 mt-2">
          Select a Team Member to replace the current Team Lead.
        </p>

        {/* CURRENT TEAM LEAD */}

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Current Team Lead
          </p>

          <h3 className="text-sm font-bold text-slate-900 mt-1 break-words">
            {currentLead.full_name}
          </h3>

          <p className="text-xs text-slate-500 mt-1">{currentLead.badge_id}</p>
        </div>

        {/* REPLACEMENT DROPDOWN */}

        <div className="mt-5">
          <label
            htmlFor="replacement-volunteer"
            className="block text-sm font-semibold text-slate-700 mb-2"
          >
            Select New Team Lead
            <span className="text-red-500"> *</span>
          </label>

          <select
            id="replacement-volunteer"
            value={replacementId}
            onChange={(e) => setReplacementId(e.target.value)}
            className="
              w-full rounded-xl border border-slate-200
              bg-white px-3 py-3
              text-sm text-slate-700
              outline-none
              focus:border-blue-500
              focus:ring-2 focus:ring-blue-100
            "
          >
            <option value="">Choose a Team Member</option>

            {candidates.map((volunteer) => (
              <option
                key={volunteer.volunteer_id}
                value={volunteer.volunteer_id}
              >
                {volunteer.full_name} - {volunteer.badge_id}
              </option>
            ))}
          </select>
        </div>

        {/* WARNING */}

        <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={20}
              className="text-amber-600 shrink-0 mt-0.5"
            />

            <div className="min-w-0">
              <h4 className="text-sm font-bold text-amber-800">Important</h4>

              <ul className="text-xs text-amber-700 mt-2 space-y-2 leading-relaxed">
                <li>The current Team Lead will become a Team Member.</li>

                <li>The selected volunteer will become the new Team Lead.</li>

                {currentLead.team === "Visa" && (
                  <li>
                    All participants and accompanying people assigned to the new
                    Team Lead will be transferred to the outgoing Team Lead.
                  </li>
                )}

                <li>
                  Existing uploaded documents and application history will be
                  retained.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* TRANSFER SUMMARY */}

        {selectedVolunteer && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-xs font-semibold text-blue-700">New Team Lead</p>

            <p className="text-sm font-bold text-blue-900 break-words mt-1">
              {selectedVolunteer.full_name}
            </p>
          </div>
        )}

        {/* ACTION BUTTONS */}

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="
              flex-1 rounded-xl border border-slate-200
              px-4 py-3 text-sm font-semibold
              text-slate-700 hover:bg-slate-50
            "
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={!selectedVolunteer}
            onClick={() => onConfirm(selectedVolunteer)}
            className="
              flex-1 rounded-xl bg-blue-600 hover:bg-blue-700
              px-4 py-3 text-sm font-semibold text-white
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            Replace Team Lead
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default LeadReplacementModal;
