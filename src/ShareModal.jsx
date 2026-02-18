import { useState } from 'react';
import { buildShareUrl } from './shareUtils.js';

export default function ShareModal({ pets, waiveVisitFee, onClose }) {
  const [copied, setCopied] = useState(null); // 'groomer' | 'client' | null

  async function handleShare(isClient) {
    const url = buildShareUrl(pets, waiveVisitFee, isClient);
    const label = isClient ? 'ZG Grooming Estimate' : 'ZG Estimate (editable)';

    // Try Web Share API (mobile)
    if (navigator.share) {
      try {
        await navigator.share({ title: label, url });
        onClose();
        return;
      } catch {
        // User cancelled or API failed — fall through to clipboard
      }
    }

    // Clipboard fallback
    try {
      await navigator.clipboard.writeText(url);
      setCopied(isClient ? 'client' : 'groomer');
      setTimeout(() => {
        setCopied(null);
        onClose();
      }, 1500);
    } catch {
      // Last resort: prompt
      window.prompt('Copy this link:', url);
      onClose();
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slideUp">
        <div className="max-w-lg mx-auto bg-white rounded-t-2xl shadow-2xl px-4 pt-5 pb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Share Estimate</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-sm"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-3">
            {/* Groomer link */}
            <button
              onClick={() => handleShare(false)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-left"
            >
              <span className="text-xl">✂️</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">Share with Groomer</p>
                <p className="text-xs text-gray-500">Editable — they can adjust the estimate</p>
              </div>
              {copied === 'groomer' && (
                <span className="text-xs font-medium text-green-600 shrink-0">Link copied!</span>
              )}
            </button>

            {/* Client link */}
            <button
              onClick={() => handleShare(true)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-left"
            >
              <span className="text-xl">👤</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">Share with Client</p>
                <p className="text-xs text-gray-500">Read-only — shows price estimate with disclaimer</p>
              </div>
              {copied === 'client' && (
                <span className="text-xs font-medium text-green-600 shrink-0">Link copied!</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
