import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  estimateGroom,
  estimateGroomMatrix,
  estimateAllServices,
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
  weightMode: 'exact',
  weightMin: '',
  weightMax: '',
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

function buildEntry(id, pets, waiveVisitFee, compareServices, estimate, autoSaved) {
  return {
    id,
    autoSaved,
    pets: pets.map((p) => ({
      petName: p.petName,
      petType: p.petType,
      serviceKey: p.serviceKey,
      coatType: p.coatType,
      weightLbs: p.weightLbs,
      weightMode: p.weightMode || 'exact',
      weightMin: p.weightMin || '',
      weightMax: p.weightMax || '',
      addOnKeys: p.addOnKeys,
    })),
    waiveVisitFee,
    compareServices,
    totalPrice: estimate?.totalPrice ?? 0,
    totalDuration: estimate?.totalDuration ?? 0,
    petSummaries: pets.map((p) => ({
      petName: p.petName,
      petType: p.petType,
      serviceKey: p.serviceKey,
      serviceLabel: SERVICE_LABELS[p.serviceKey] || p.serviceKey,
      weightLbs: p.petType === 'dog' && p.weightLbs ? Number(p.weightLbs) : undefined,
      weightMode: p.weightMode || 'exact',
      weightMin: p.petType === 'dog' && p.weightMin ? Number(p.weightMin) : undefined,
      weightMax: p.petType === 'dog' && p.weightMax ? Number(p.weightMax) : undefined,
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
  const [compareServices, setCompareServices] = useState(
    () => initialEstimate?.compareServices ?? false,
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
    const ready = pets.every((p) => {
      if (!compareServices && !p.serviceKey) return false;
      if (p.petType === 'cat') return true;
      const mode = p.weightMode || 'exact';
      if (mode === 'range') {
        const mn = Number(p.weightMin), mx = Number(p.weightMax);
        return p.weightMin !== '' && p.weightMax !== '' && mn > 0 && mx > 0 && mn <= mx;
      }
      return p.weightLbs !== '' && Number(p.weightLbs) > 0;
    });
    if (!ready) return null;

    try {
      // ── Compare-all-services mode ──────────────────────────────────────
      if (compareServices) {
        const petEstimates = pets.map((p, i) => {
          const result = estimateAllServices({
            petType: p.petType,
            coatType: p.coatType,
            weightMode: p.weightMode || 'exact',
            weightLbs: p.petType === 'dog' ? Number(p.weightLbs) : undefined,
            weightMin: p.petType === 'dog' ? Number(p.weightMin) : undefined,
            weightMax: p.petType === 'dog' ? Number(p.weightMax) : undefined,
            addOnKeys: p.addOnKeys,
          });

          // Compute per-pet min/max across all services + add-ons
          let minSvcPrice = Infinity, maxSvcPrice = -Infinity;
          let minDur = Infinity, maxDur = -Infinity;
          for (const svc of result.services) {
            if (svc.isRange) {
              minSvcPrice = Math.min(minSvcPrice, svc.minServicePrice);
              maxSvcPrice = Math.max(maxSvcPrice, svc.maxServicePrice);
              minDur = Math.min(minDur, svc.minDuration);
              maxDur = Math.max(maxDur, svc.maxDuration);
            } else {
              minSvcPrice = Math.min(minSvcPrice, svc.servicePrice);
              maxSvcPrice = Math.max(maxSvcPrice, svc.servicePrice);
              minDur = Math.min(minDur, svc.serviceDuration);
              maxDur = Math.max(maxDur, svc.serviceDuration);
            }
          }

          return {
            petIndex: i,
            petName: p.petName || `Pet ${i + 1}`,
            petType: p.petType,
            services: result.services,
            addOns: result.addOns,
            addOnsTotal: result.addOnsTotal,
            addOnsDuration: result.addOnsDuration,
            minPrice: minSvcPrice + result.addOnsTotal,
            maxPrice: maxSvcPrice + result.addOnsTotal,
            minDuration: minDur + result.addOnsDuration,
            maxDuration: maxDur + result.addOnsDuration,
          };
        });

        const visitFee = waiveVisitFee ? 0 : VISIT_FEE.price;
        const subtotalMin = petEstimates.reduce((s, p) => s + p.minPrice, 0);
        const subtotalMax = petEstimates.reduce((s, p) => s + p.maxPrice, 0);
        const totalDurationMin = petEstimates.reduce((s, p) => s + p.minDuration, 0);
        const totalDurationMax = petEstimates.reduce((s, p) => s + p.maxDuration, 0);

        return {
          isCompareMode: true,
          isRange: true,
          pets: petEstimates,
          visitFee,
          visitFeeLabel: VISIT_FEE.label,
          subtotalMin,
          subtotalMax,
          totalPriceMin: subtotalMin + visitFee,
          totalPriceMax: subtotalMax + visitFee,
          totalDurationMin,
          totalDurationMax,
          subtotal: subtotalMin,
          totalPrice: subtotalMax,
          totalDuration: totalDurationMax,
        };
      }

      // ── Normal single-service mode ─────────────────────────────────────
      const petEstimates = pets.map((p, i) => {
        const mode = p.weightMode || 'exact';
        const coatTypes = p.coatType === 'both' ? ['short', 'long'] : [p.coatType];
        const needsMatrix =
          (p.petType === 'dog' && mode === 'range') || p.coatType === 'both';

        if (needsMatrix) {
          const weightMin = p.petType === 'dog' && mode === 'range' ? Number(p.weightMin) : (p.petType === 'dog' ? Number(p.weightLbs) : undefined);
          const weightMax = p.petType === 'dog' && mode === 'range' ? Number(p.weightMax) : (p.petType === 'dog' ? Number(p.weightLbs) : undefined);
          const matrix = estimateGroomMatrix({
            petType: p.petType,
            serviceKey: p.serviceKey,
            coatTypes,
            weightMin,
            weightMax,
            addOnKeys: p.addOnKeys,
          });
          // Grab service label and addOn info from first row
          const first = matrix.rows[0];
          return {
            isRange: true,
            petIndex: i,
            petName: p.petName || `Pet ${i + 1}`,
            matrix,
            service: first.service,
            addOns: first.addOns,
            addOnsTotal: first.addOnsTotal,
            minPrice: matrix.minPrice,
            maxPrice: matrix.maxPrice,
            minDuration: matrix.minDuration,
            maxDuration: matrix.maxDuration,
          };
        }

        const est = estimateGroom({
          petType: p.petType,
          serviceKey: p.serviceKey,
          coatType: p.coatType,
          weightLbs: p.petType === 'dog' ? Number(p.weightLbs) : undefined,
          addOnKeys: p.addOnKeys,
        });
        return {
          ...est,
          isRange: false,
          petIndex: i,
          petName: p.petName || `Pet ${i + 1}`,
          minPrice: est.totalPrice,
          maxPrice: est.totalPrice,
          minDuration: est.totalDuration,
          maxDuration: est.totalDuration,
        };
      });

      const visitFee = waiveVisitFee ? 0 : VISIT_FEE.price;
      const subtotalMin = petEstimates.reduce((s, p) => s + p.minPrice, 0);
      const subtotalMax = petEstimates.reduce((s, p) => s + p.maxPrice, 0);
      const totalDurationMin = petEstimates.reduce((s, p) => s + p.minDuration, 0);
      const totalDurationMax = petEstimates.reduce((s, p) => s + p.maxDuration, 0);
      const isRange = petEstimates.some((p) => p.isRange);

      return {
        pets: petEstimates,
        visitFee,
        visitFeeLabel: VISIT_FEE.label,
        subtotalMin,
        subtotalMax,
        totalPriceMin: subtotalMin + visitFee,
        totalPriceMax: subtotalMax + visitFee,
        totalDurationMin,
        totalDurationMax,
        isRange,
        // Backward compat aliases
        subtotal: subtotalMin,
        totalPrice: subtotalMax,
        totalDuration: totalDurationMax,
      };
    } catch {
      return null;
    }
  }, [pets, waiveVisitFee, compareServices]);

  // Auto-save with debounce
  useEffect(() => {
    if (isEstimateEmpty(pets)) return;

    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, compareServices, estimate, true));
      setSaveStatus('saved');
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => setSaveStatus('idle'), 1500);
    }, 800);

    return () => clearTimeout(saveTimerRef.current);
  }, [pets, waiveVisitFee, compareServices, estimateId, estimate]);

  // Cleanup status timer on unmount
  useEffect(() => () => clearTimeout(statusTimerRef.current), []);

  function clearAndReset() {
    clearTimeout(saveTimerRef.current);
    if (!isEstimateEmpty(pets)) {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, compareServices, estimate, false));
    }
    setEstimateId(crypto.randomUUID());
    setPets([{ ...EMPTY_PET, id: nextId }]);
    setNextId((n) => n + 1);
    setWaiveVisitFee(false);
    setCompareServices(false);
    setSaveStatus('idle');
  }

  function loadEstimate(entry) {
    if (!entry.pets || entry.pets.length === 0) return;
    // Save current work before loading
    clearTimeout(saveTimerRef.current);
    if (!isEstimateEmpty(pets)) {
      upsertEstimate(buildEntry(estimateId, pets, waiveVisitFee, compareServices, estimate, true));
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
    setCompareServices(entry.compareServices ?? false);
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
          updated.weightMode = 'exact';
          updated.weightMin = '';
          updated.weightMax = '';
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
        {/* Compare all services toggle */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 px-4 py-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={compareServices}
              onChange={(e) => setCompareServices(e.target.checked)}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <div>
              <span className="text-sm font-medium text-gray-800">Compare all services</span>
              <span className="text-xs text-gray-500 ml-1.5">— Show pricing for every service</span>
            </div>
          </label>
        </div>

        {/* Pet cards */}
        {pets.map((pet, i) => (
          <PetCard
            key={pet.id}
            pet={pet}
            index={i}
            canRemove={pets.length > 1}
            compareServices={compareServices}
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
      {estimate && <EstimateSummary estimate={estimate} pets={pets} waiveVisitFee={waiveVisitFee} compareServices={compareServices} />}
    </div>
  );
}
