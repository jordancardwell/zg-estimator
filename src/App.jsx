import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  estimateVisit,
  listCatServices,
  listDogServices,
  listAddOns,
  listWeightClasses,
  VISIT_FEE,
} from './groomPricing.js';
import PetCard from './PetCard.jsx';
import EstimateSummary from './EstimateSummary.jsx';
import HistoryPanel, { upsertEstimate } from './HistoryPanel.jsx';

const EMPTY_PET = {
  petName: '',
  petType: 'dog',
  serviceKey: '',
  coatType: 'short',
  weightLbs: '',
  addOnKeys: [],
};

// Build service-key → label lookup once
const SERVICE_LABELS = Object.fromEntries([
  ...listDogServices().map((s) => [s.key, s.label]),
  ...listCatServices().map((s) => [s.key, s.label]),
]);

function isEstimateEmpty(pets) {
  return !pets.some((p) => p.serviceKey);
}

function buildEntry(id, pets, waiveVisitFee, estimate, autoSaved) {
  return {
    id,
    autoSaved,
    pets: pets.map((p) => ({
      petName: p.petName,
      petType: p.petType,
      serviceKey: p.serviceKey,
      coatType: p.coatType,
      weightLbs: p.weightLbs,
      addOnKeys: p.addOnKeys,
    })),
    waiveVisitFee,
    totalPrice: estimate?.totalPrice ?? 0,
    totalDuration: estimate?.totalDuration ?? 0,
    petSummaries: pets.map((p) => ({
      petName: p.petName,
      petType: p.petType,
      serviceKey: p.serviceKey,
      serviceLabel: SERVICE_LABELS[p.serviceKey] || p.serviceKey,
      weightLbs: p.petType === 'dog' && p.weightLbs ? Number(p.weightLbs) : undefined,
    })),
  };
}

export default function App({ initialEstimate }) {
  const [pets, setPets] = useState(() => {
    if (initialEstimate?.pets?.length) {
      return initialEstimate.pets.map((p, i) => ({ ...EMPTY_PET, ...p, id: i + 1 }));
    }
    return [{ ...EMPTY_PET, id: 1 }];
  });
  const [nextId, setNextId] = useState(() =>
    initialEstimate?.pets?.length ? initialEstimate.pets.length + 1 : 2,
  );
  const [waiveVisitFee, setWaiveVisitFee] = useState(
    () => initialEstimate?.waiveVisitFee ?? false,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [estimateId, setEstimateId] = useState(() => crypto.randomUUID());
  const [saveStatus, setSaveStatus] = useState('idle');
  const saveTimerRef = useRef(null);
  const statusTimerRef = useRef(null);

  // Clean URL params after hydrating from a shared link
  useEffect(() => {
    if (initialEstimate) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const estimate = useMemo(() => {
    const ready = pets.every(
      (p) =>
        p.serviceKey &&
        (p.petType === 'cat' || (p.weightLbs !== '' && Number(p.weightLbs) > 0)),
    );
    if (!ready) return null;
    try {
      return estimateVisit(
        pets.map((p) => ({
          petName: p.petName || undefined,
          petType: p.petType,
          serviceKey: p.serviceKey,
          coatType: p.coatType,
          weightLbs: p.petType === 'dog' ? Number(p.weightLbs) : undefined,
          addOnKeys: p.addOnKeys,
        })),
        { waiveVisitFee },
      );
    } catch {
      return null;
    }
  }, [pets, waiveVisitFee]);

  // Auto-save with debounce
  useEffect(() => {
    if (isEstimateEmpty(pets)) return;

    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, estimate, true));
      setSaveStatus('saved');
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => setSaveStatus('idle'), 1500);
    }, 800);

    return () => clearTimeout(saveTimerRef.current);
  }, [pets, waiveVisitFee, estimateId, estimate]);

  // Cleanup status timer on unmount
  useEffect(() => () => clearTimeout(statusTimerRef.current), []);

  function clearAndReset() {
    clearTimeout(saveTimerRef.current);
    if (!isEstimateEmpty(pets)) {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, estimate, false));
    }
    setEstimateId(crypto.randomUUID());
    setPets([{ ...EMPTY_PET, id: nextId }]);
    setNextId((n) => n + 1);
    setWaiveVisitFee(false);
    setSaveStatus('idle');
  }

  function loadEstimate(entry) {
    if (!entry.pets || entry.pets.length === 0) return;
    // Save current work before loading
    clearTimeout(saveTimerRef.current);
    if (!isEstimateEmpty(pets)) {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, estimate, true));
    }
    // Reuse the loaded entry's UUID
    setEstimateId(entry.id);
    setPets(
      entry.pets.map((p, i) => ({
        ...EMPTY_PET,
        ...p,
        id: nextId + i,
      })),
    );
    setNextId((n) => n + entry.pets.length);
    setWaiveVisitFee(entry.waiveVisitFee ?? false);
    // Clean URL if present
    window.history.replaceState({}, '', window.location.pathname);
  }

  function addPet() {
    setPets((prev) => [...prev, { ...EMPTY_PET, id: nextId }]);
    setNextId((n) => n + 1);
  }

  function removePet(id) {
    setPets((prev) => prev.filter((p) => p.id !== id));
  }

  function updatePet(id, changes) {
    setPets((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...changes };
        // Reset service + add-ons when pet type changes
        if (changes.petType && changes.petType !== p.petType) {
          updated.serviceKey = '';
          updated.addOnKeys = [];
          updated.weightLbs = '';
        }
        return updated;
      }),
    );
  }

  const empty = isEstimateEmpty(pets);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* History panel */}
      <HistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onLoad={loadEstimate}
      />

      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setHistoryOpen(true)}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Open saved estimates"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-lg font-bold text-gray-900">Zoomin Groomin Lowcountry Estimator</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Saved indicator */}
            <span
              className={`flex items-center gap-1 text-xs text-green-600 transition-opacity duration-300 ${
                saveStatus === 'saved' ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Saved
            </span>
            {/* Clear button */}
            <button
              onClick={clearAndReset}
              disabled={empty}
              className="text-sm font-medium text-gray-500 disabled:text-gray-300 disabled:cursor-not-allowed hover:text-gray-700 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 pb-40">
        {/* Pet cards */}
        {pets.map((pet, i) => (
          <PetCard
            key={pet.id}
            pet={pet}
            index={i}
            canRemove={pets.length > 1}
            onUpdate={(changes) => updatePet(pet.id, changes)}
            onRemove={() => removePet(pet.id)}
          />
        ))}

        {/* Add pet button */}
        <button
          onClick={addPet}
          className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 font-medium hover:border-brand-400 hover:text-brand-600 transition-colors"
        >
          + Add Another Pet
        </button>

        {/* Waive visit fee toggle */}
        <label className="flex items-center gap-2 mt-4 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={waiveVisitFee}
            onChange={(e) => setWaiveVisitFee(e.target.checked)}
            className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          Waive visit fee
        </label>
      </main>

      {/* Sticky estimate summary at bottom */}
      {estimate && <EstimateSummary estimate={estimate} pets={pets} waiveVisitFee={waiveVisitFee} />}
    </div>
  );
}
