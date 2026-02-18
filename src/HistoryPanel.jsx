import { useState, useEffect } from 'react';

const STORAGE_KEY = 'zg-estimate-history';
const MAX_ENTRIES = 50;

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveToHistory(entry) {
  const history = loadHistory();
  history.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    savedAt: new Date().toISOString(),
    ...entry,
  });
  if (history.length > MAX_ENTRIES) history.length = MAX_ENTRIES;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return history;
}

export function deleteFromHistory(id) {
  const history = loadHistory().filter((h) => h.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return history;
}

export default function HistoryPanel({ open, onClose, onLoad }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (open) setHistory(loadHistory());
  }, [open]);

  function handleDelete(id) {
    setHistory(deleteFromHistory(id));
  }

  function handleLoad(entry) {
    onLoad(entry);
    onClose();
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
              <button
                onClick={() => handleLoad(entry)}
                className="w-full text-left"
              >
                <div className="text-sm font-medium text-gray-800">
                  {entry.petSummaries
                    ?.map((ps) => ps.petName || ps.petType)
                    .join(', ') || 'Estimate'}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  ${entry.totalPrice?.toFixed(2)} &middot;{' '}
                  {formatDate(entry.savedAt)}
                </div>
              </button>
              <button
                onClick={() => handleDelete(entry.id)}
                className="text-xs text-red-400 hover:text-red-600 mt-1"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
