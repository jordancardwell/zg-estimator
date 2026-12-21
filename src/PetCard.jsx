import { useState } from 'react';
import DogPriceGuide from './DogPriceGuide.jsx';
import {
  listCatServices,
  listDogServices,
  listAddOns,
  listWeightClasses,
} from './groomPricing.js';

const weightClasses = listWeightClasses();

export default function PetCard({ pet, index, canRemove, compareServices, onUpdate, onRemove }) {
  const [addOnsOpen, setAddOnsOpen] = useState(pet.addOnKeys.length > 0);
  const services =
    pet.petType === 'cat' ? listCatServices() : listDogServices();
  const addOns = listAddOns({ petType: pet.petType }).filter(
    (a) => a.category !== 'fee',
  );

  function toggleAddOn(key) {
    const current = pet.addOnKeys;
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    onUpdate({ addOnKeys: next });
  }

  // Group add-ons by category for cleaner display
  const addOnsByCategory = {};
  addOns.forEach((a) => {
    if (!addOnsByCategory[a.category]) addOnsByCategory[a.category] = [];
    addOnsByCategory[a.category].push(a);
  });

  const categoryLabels = {
    bath: 'Bath',
    demat: 'De-Matting',
    nails: 'Nails',
    trim: 'Trim / Styling',
    deshed: 'Deshed',
    color: 'Color',
    health: 'Health / Hygiene',
    general: 'General',
    cat: 'Cat Extras',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 overflow-hidden">
      {/* Card header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-lg">{pet.petType === 'cat' ? '🐱' : '🐶'}</span>
          <input
            type="text"
            placeholder={`Pet ${index + 1} name`}
            value={pet.petName}
            onChange={(e) => onUpdate({ petName: e.target.value })}
            className="bg-transparent text-sm font-semibold text-gray-800 placeholder-gray-400 border-none outline-none w-32"
          />
        </div>
        {canRemove && (
          <button
            onClick={onRemove}
            className="text-xs text-red-400 hover:text-red-600 font-medium"
          >
            Remove
          </button>
        )}
      </div>

      <div className="px-4 py-3 space-y-4">
        {/* Pet type toggle */}
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Pet Type
          </label>
          <div className="flex gap-2">
            {['dog', 'cat'].map((t) => (
              <button
                key={t}
                onClick={() => onUpdate({ petType: t })}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pet.petType === t
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {t === 'dog' ? '🐶 Dog' : '🐱 Cat'}
              </button>
            ))}
          </div>
        </div>

        {/* Coat type */}
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Coat Type
          </label>
          <div className="flex gap-2">
            {['short', 'long', 'both'].map((c) => (
              <button
                key={c}
                onClick={() => onUpdate({ coatType: c })}
                className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                  pet.coatType === c
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {c === 'both' ? 'Unknown' : `${c} Hair`}
              </button>
            ))}
          </div>
        </div>

        {/* Weight (dogs only) */}
        {pet.petType === 'dog' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Weight (lbs)
              </span>
              <DogPriceGuide serviceKey={pet.serviceKey} coatType={pet.coatType} />
            </div>
            {/* Weight mode toggle */}
            <div className="flex gap-2 mb-2">
              {['exact', 'range'].map((m) => (
                <button
                  key={m}
                  onClick={() => onUpdate({ weightMode: m })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                    (pet.weightMode || 'exact') === m
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {(pet.weightMode || 'exact') === 'exact' ? (
              <>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="1000"
                  placeholder="e.g. 45"
                  value={pet.weightLbs}
                  onChange={(e) => onUpdate({ weightLbs: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
                {pet.weightLbs && Number(pet.weightLbs) > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    Size class:{' '}
                    {weightClasses.find(
                      (w) =>
                        Number(pet.weightLbs) >= w.minLbs &&
                        Number(pet.weightLbs) <= w.maxLbs,
                    )?.label || '—'}
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="1000"
                    placeholder="Min"
                    value={pet.weightMin || ''}
                    onChange={(e) => onUpdate({ weightMin: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  />
                  <span className="text-gray-400 text-sm">–</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="1000"
                    placeholder="Max"
                    value={pet.weightMax || ''}
                    onChange={(e) => onUpdate({ weightMax: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  />
                </div>
                {pet.weightMin && pet.weightMax && Number(pet.weightMin) > 0 && Number(pet.weightMax) > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    Size class:{' '}
                    {(() => {
                      const minClass = weightClasses.find(
                        (w) => Number(pet.weightMin) >= w.minLbs && Number(pet.weightMin) <= w.maxLbs,
                      );
                      const maxClass = weightClasses.find(
                        (w) => Number(pet.weightMax) >= w.minLbs && Number(pet.weightMax) <= w.maxLbs,
                      );
                      if (!minClass || !maxClass) return '—';
                      return minClass.key === maxClass.key
                        ? minClass.label
                        : `${minClass.label} – ${maxClass.label}`;
                    })()}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Service selection */}
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Service
          </label>
          <select
            value={compareServices ? '__compare__' : pet.serviceKey}
            onChange={(e) => onUpdate({ serviceKey: e.target.value })}
            disabled={compareServices}
            className={`w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none ${compareServices ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {compareServices ? (
              <option value="__compare__">Comparing all services</option>
            ) : (
              <>
                <option value="">Select a service…</option>
                {services.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        {/* Add-ons — collapsible */}
        <div>
          <button
            type="button"
            onClick={() => setAddOnsOpen((o) => !o)}
            className="flex items-center justify-between w-full text-left"
          >
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Add-Ons
              {pet.addOnKeys.length > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-brand-600 text-white text-[10px] font-bold align-middle">
                  {pet.addOnKeys.length}
                </span>
              )}
            </span>
            <span className="text-xs text-gray-400">{addOnsOpen ? '▲ Hide' : '▼ Show'}</span>
          </button>

          {addOnsOpen && (
            <div className="space-y-3 mt-2">
              {Object.entries(addOnsByCategory).map(([cat, items]) => (
                <div key={cat}>
                  <p className="text-xs font-semibold text-gray-400 mb-1">
                    {categoryLabels[cat] || cat}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((a) => {
                      const active = pet.addOnKeys.includes(a.key);
                      return (
                        <button
                          key={a.key}
                          onClick={() => toggleAddOn(a.key)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                            active
                              ? 'bg-brand-100 text-brand-700 ring-1 ring-brand-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {a.label}
                          {a.price > 0 && (
                            <span className="ml-1 opacity-60">${a.price}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
