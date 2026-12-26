import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  useId,
} from "react";

import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

import { DialogContext } from "./DialogContext";

// ==========================================
// MODAL STYLES
// ==========================================

const dialogStyles = {
  success: {
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700",
    title: "Success",
  },

  error: {
    icon: AlertCircle,
    iconClass: "bg-red-50 text-red-600",
    buttonClass: "bg-red-600 hover:bg-red-700",
    title: "Something went wrong",
  },

  warning: {
    icon: AlertTriangle,
    iconClass: "bg-amber-50 text-amber-600",
    buttonClass: "bg-amber-600 hover:bg-amber-700",
    title: "Confirmation required",
  },

  info: {
    icon: Info,
    iconClass: "bg-blue-50 text-blue-600",
    buttonClass: "bg-blue-600 hover:bg-blue-700",
    title: "Information",
  },
};

// ==========================================
// GLOBAL DIALOG PROVIDER
// ==========================================

export const DialogProvider = ({ children }) => {
  const [activeDialog, setActiveDialog] = useState(null);

  const queueRef = useRef([]);
  const dialogRef = useRef(null);

  const titleId = useId();
  const messageId = useId();

  // ==========================================
  // ADD DIALOG TO QUEUE
  // ==========================================

  const enqueueDialog = useCallback((options) => {
    return new Promise((resolve) => {
      const dialog = {
        ...options,
        resolve,
      };

      queueRef.current.push(dialog);

      if (queueRef.current.length === 1) {
        setActiveDialog(dialog);
      }
    });
  }, []);

  // ==========================================
  // SHOW ALERT
  // ==========================================

  const showAlert = useCallback(
    (message, options = {}) => {
      return enqueueDialog({
        type: "info",
        confirmText: "OK",
        ...options,
        message,
        kind: "alert",
      });
    },
    [enqueueDialog],
  );

  // ==========================================
  // SHOW CONFIRMATION
  // ==========================================

  const confirmAction = useCallback(
    (message, options = {}) => {
      return enqueueDialog({
        type: "warning",
        confirmText: "Confirm",
        cancelText: "Cancel",
        ...options,
        message,
        kind: "confirm",
      });
    },
    [enqueueDialog],
  );

  // ==========================================
  // CLOSE CURRENT DIALOG
  // ==========================================

  const finishDialog = useCallback((dialog, result) => {
    if (!dialog || queueRef.current[0] !== dialog) {
      return;
    }

    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }

    queueRef.current.shift();

    setActiveDialog(queueRef.current[0] || null);

    dialog.resolve(result);
  }, []);

  // ==========================================
  // OPEN NATIVE MODAL
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (activeDialog && dialog) {
      if (!dialog.open) {
        dialog.showModal();
      }

      dialog.querySelector("[data-initial-focus]")?.focus();
    }
  }, [activeDialog]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const contextValue = useMemo(
    () => ({
      showAlert,
      confirmAction,
    }),
    [showAlert, confirmAction],
  );

  const style = dialogStyles[activeDialog?.type] || dialogStyles.info;

  const Icon = style.icon;

  const isConfirmation = activeDialog?.kind === "confirm";

  return (
    <DialogContext.Provider value={contextValue}>
      {children}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onCancel={(e) => {
          e.preventDefault();

          finishDialog(activeDialog, !isConfirmation);
        }}
        className="
          fixed inset-0 m-auto
          w-[92vw] max-w-md
          max-h-[90dvh]
          overflow-y-auto
          rounded-2xl
          border border-slate-200
          bg-white p-0
          text-slate-900
          shadow-2xl
          backdrop:bg-slate-900/50
          backdrop:backdrop-blur-sm
        "
      >
        {activeDialog && (
          <div className="relative p-5 sm:p-7">
            {/* CLOSE BUTTON */}

            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => finishDialog(activeDialog, !isConfirmation)}
              className="
                absolute right-4 top-4
                rounded-lg p-2
                text-slate-400
                hover:bg-slate-100
                hover:text-slate-600
                transition-colors
              "
            >
              <X size={18} />
            </button>

            {/* ICON */}

            <div
              className={`
                flex h-14 w-14
                items-center justify-center
                rounded-2xl mb-5
                ${style.iconClass}
              `}
            >
              <Icon size={28} />
            </div>

            {/* TITLE */}

            <h2
              id={titleId}
              className="
                text-lg sm:text-xl
                font-bold text-slate-900
                pr-6
              "
            >
              {activeDialog.title || style.title}
            </h2>

            {/* MESSAGE */}

            <p
              id={messageId}
              className="
                mt-3
                text-sm leading-relaxed
                text-slate-600
                whitespace-pre-wrap
                break-words
              "
            >
              {String(activeDialog.message ?? "")}
            </p>

            {/* ACTION BUTTONS */}

            <div
              className="
                mt-7
                flex flex-col-reverse
                sm:flex-row
                gap-3
              "
            >
              {isConfirmation && (
                <button
                  type="button"
                  data-initial-focus
                  onClick={() => finishDialog(activeDialog, false)}
                  className="
                    flex-1 rounded-xl
                    border border-slate-200
                    bg-white
                    px-4 py-3
                    text-sm font-semibold
                    text-slate-700
                    hover:bg-slate-50
                    transition-colors
                  "
                >
                  {activeDialog.cancelText}
                </button>
              )}

              <button
                type="button"
                data-initial-focus={!isConfirmation ? "" : undefined}
                onClick={() => finishDialog(activeDialog, true)}
                className={`
                  flex-1 rounded-xl
                  px-4 py-3
                  text-sm font-semibold
                  text-white
                  transition-colors
                  ${style.buttonClass}
                `}
              >
                {activeDialog.confirmText}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </DialogContext.Provider>
  );
};

export default DialogProvider;
