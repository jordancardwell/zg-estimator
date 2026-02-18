import { useState, useEffect } from 'react';
import ConfirmModal from './ConfirmModal.jsx';

const STORAGE_KEY = 'zg-estimate-history';
const MAX_ENTRIES = 50;

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function upsertEstimate(entry) {
  const history = loadHistory();
  const idx = history.findIndex((h) => h.id === entry.id);
  const record = {
    ...entry,
    savedAt: new Date().toISOString(),
  };
  if (idx !== -1) {
    history[idx] = record;
  } else {
    history.unshift(record);
    if (history.length > MAX_ENTRIES) history.length = MAX_ENTRIES;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return history;
}

export function deleteFromHistory(id) {
  const history = loadHistory().filter((h) => h.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return history;
}

function petTypeSummary(petSummaries) {
  if (!petSummaries?.length) return 'Estimate';
  const counts = {};
  for (const ps of petSummaries) {
    const t = ps.petType || 'pet';
    counts[t] = (counts[t] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([type, count]) => `${count} ${type}${count > 1 ? 's' : ''}`)
    .join(', ');
}

function detailLine(petSummaries) {
  if (!petSummaries?.length) return null;
  const parts = petSummaries.slice(0, 2).map((ps) => {
    const label = ps.serviceLabel || ps.serviceKey || '';
    const weight = ps.weightLbs ? ` (${ps.weightLbs}lb)` : '';
    return label + weight;
  });
  let line = parts.join(', ');
  if (petSummaries.length > 2) line += ', ...';
  return line || null;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HistoryPanel({ open, onClose, onLoad }) {
  const [history, setHistory] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (open) setHistory(loadHistory());
  }, [open]);

  function handleDelete(id) {
    setHistory(deleteFromHistory(id));
    setConfirmDeleteId(null);
  }

  function handleLoad(entry) {
    onLoad(entry);
    onClose();
  }

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={onClose}
        />
      )}

      {/* Slide-out panel */}
      <div
        className={`fixed top-0 left-0 h-full w-72 bg-white shadow-xl z-50 transform transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Saved Estimates</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            &times;
          </button>
        </div>

        <div className="overflow-y-auto h-[calc(100%-57px)]">
          {history.length === 0 && (
            <p className="text-sm text-gray-400 p-4">No saved estimates</p>
          )}

          {history.map((entry) => (
            <div
              key={entry.id}
              className="border-b border-gray-100 px-4 py-3"
            >
              {/* Summary line */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-800">
                  {petTypeSummary(entry.petSummaries)}
                </span>
                {entry.autoSaved && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">
                    draft
                  </span>
                )}
              </div>

              {/* Detail line */}
              {detailLine(entry.petSummaries) && (
                <div className="text-xs text-gray-500 mt-0.5 truncate">
                  {detailLine(entry.petSummaries)}
                </div>
              )}

              {/* Price + date */}
              <div className="text-xs text-gray-400 mt-0.5">
                ${entry.totalPrice?.toFixed(2)} &middot;{' '}
                {formatDate(entry.savedAt)}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 mt-2">
                <button
                  onClick={() => handleLoad(entry)}
                  className="text-xs font-medium text-brand-600 hover:text-brand-800"
                >
                  Load
                </button>
                <button
                  onClick={() => setConfirmDeleteId(entry.id)}
                  className="text-xs text-red-400 hover:text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {confirmDeleteId && (
        <ConfirmModal
          title="Delete Estimate"
          message="This estimate will be permanently removed."
          confirmLabel="Delete"
          confirmClassName="bg-red-600 text-white hover:bg-red-700"
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </>
  );
}
