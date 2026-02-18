import { useState } from 'react';
import ShareModal from './ShareModal.jsx';

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export default function EstimateSummary({ estimate, pets, waiveVisitFee }) {
  const [expanded, setExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <div className="fixed bottom-0 inset-x-0 z-30">
      {/* Expandable breakdown panel */}
      {expanded && (
        <div className="bg-white border-t border-gray-200 max-w-lg mx-auto px-4 pt-4 pb-2 max-h-[60vh] overflow-y-auto shadow-2xl rounded-t-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Estimate Breakdown</h3>
            <button
              onClick={() => setExpanded(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Close
            </button>
          </div>

          {/* Per-pet breakdown */}
          {estimate.pets.map((pet) => (
            <div
              key={pet.petIndex}
              className="mb-3 pb-3 border-b border-gray-100 last:border-0"
            >
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-sm font-semibold text-gray-800">
                  {pet.petName}
                </span>
                <span className="text-sm font-bold text-gray-900">
                  ${pet.totalPrice.toFixed(2)}
                </span>
              </div>
              <div className="text-xs text-gray-500 space-y-0.5 ml-2">
                <div className="flex justify-between">
                  <span>
                    {pet.service}
                    {pet.weightClass && (
                      <span className="text-gray-400">
                        {' '}
                        ({pet.weightLbs}lb, {pet.weightClass}, {pet.coatType})
                      </span>
                    )}
                    {!pet.weightClass && (
                      <span className="text-gray-400"> ({pet.coatType})</span>
                    )}
                  </span>
                  <span>${pet.servicePrice.toFixed(2)}</span>
                </div>
                {pet.addOns.map((a, j) => (
                  <div key={j} className="flex justify-between">
                    <span className="text-gray-400">+ {a.label}</span>
                    <span>${a.price.toFixed(2)}</span>
                  </div>
                ))}
                <div className="text-gray-400">
                  Est. time: {formatDuration(pet.totalDuration)}
                </div>
              </div>
            </div>
          ))}

          {/* Totals */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Services + Add-Ons</span>
              <span className="font-semibold">${estimate.subtotal.toFixed(2)}</span>
            </div>
            {estimate.visitFee > 0 && (
              <div className="flex justify-between text-sm text-gray-600">
                <span>{estimate.visitFeeLabel}</span>
                <span className="font-semibold">+${estimate.visitFee.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-gray-900 pt-1.5 border-t border-gray-200">
              <span>Total</span>
              <span>${estimate.totalPrice.toFixed(2)}</span>
            </div>
            <div className="text-xs text-gray-400 text-right">
              Est. time: {formatDuration(estimate.totalDuration)}
            </div>
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div
        onClick={() => setExpanded((e) => !e)}
        className="bg-indigo-600 cursor-pointer select-none"
      >
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-indigo-200 text-xs font-medium">
                {estimate.pets.length} pet{estimate.pets.length > 1 ? 's' : ''}{' '}
                &middot; {formatDuration(estimate.totalDuration)}
              </p>
              <p className="text-white text-sm font-medium mt-0.5">
                Tap for breakdown {expanded ? '↓' : '↑'}
              </p>
            </div>
            {/* Share button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShareOpen(true);
              }}
              className="p-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 transition-colors"
              aria-label="Share estimate"
            >
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
            </button>
          </div>
          <div className="text-right">
            <p className="text-indigo-200 text-xs">Before fee: ${estimate.subtotal.toFixed(2)}</p>
            <p className="text-white text-2xl font-bold">
              ${estimate.totalPrice.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Share modal */}
      {shareOpen && (
        <ShareModal
          pets={pets}
          waiveVisitFee={waiveVisitFee}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
