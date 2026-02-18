import { useState, useMemo, useEffect } from 'react';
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
import HistoryPanel, { saveToHistory } from './HistoryPanel.jsx';

const EMPTY_PET = {
  petName: '',
  petType: 'dog',
  serviceKey: '',
  coatType: 'short',
  weightLbs: '',
  addOnKeys: [],
};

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

  // Clean URL params after hydrating from a shared link
  useEffect(() => {
    if (initialEstimate) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  function loadEstimate(entry) {
    if (!entry.pets || entry.pets.length === 0) return;
    setPets(
      entry.pets.map((p, i) => ({
        ...EMPTY_PET,
        ...p,
        id: nextId + i,
      })),
    );
    setNextId((n) => n + entry.pets.length);
    setWaiveVisitFee(entry.waiveVisitFee ?? false);
  }

  function archiveAndReset() {
    if (!estimate) return;
    saveToHistory({
      pets: pets.map((p) => ({
        petName: p.petName,
        petType: p.petType,
        serviceKey: p.serviceKey,
        coatType: p.coatType,
        weightLbs: p.weightLbs,
        addOnKeys: p.addOnKeys,
      })),
      waiveVisitFee,
      totalPrice: estimate.totalPrice,
      totalDuration: estimate.totalDuration,
      petSummaries: pets.map((p) => ({
        petName: p.petName,
        petType: p.petType,
      })),
    });
    setPets([{ ...EMPTY_PET, id: nextId }]);
    setNextId((n) => n + 1);
    setWaiveVisitFee(false);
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
          <button
            onClick={archiveAndReset}
            disabled={!estimate}
            className="text-sm font-medium text-brand-600 disabled:text-gray-300 disabled:cursor-not-allowed hover:text-brand-800 transition-colors"
          >
            Archive
          </button>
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
