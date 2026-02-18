export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirm',
  confirmClassName = 'bg-red-600 text-white',
  onConfirm,
  onCancel,
}) {
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onCancel}
      />

      {/* Bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slideUp">
        <div className="max-w-lg mx-auto bg-white rounded-t-2xl shadow-2xl px-4 pt-5 pb-6">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          {message && (
            <p className="text-sm text-gray-500 mt-1">{message}</p>
          )}

          <div className="flex gap-3 mt-5">
            <button
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${confirmClassName}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
