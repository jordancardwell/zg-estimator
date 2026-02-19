import { useMemo } from 'react';
import {
  estimateGroom,
  estimateGroomMatrix,
  getWeightClassesInRange,
  WEIGHT_CLASSES,
  VISIT_FEE,
} from './groomPricing.js';

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function formatDurationRange(minMins, maxMins) {
  if (minMins === maxMins) return formatDuration(minMins);
  return `${formatDuration(minMins)} – ${formatDuration(maxMins)}`;
}

function formatPriceRange(min, max) {
  if (min === max) return `$${min.toFixed(2)}`;
  return `$${Math.round(min)} – $${Math.round(max)}`;
}

function formatPrice(v) {
  return `$${v.toFixed(2)}`;
}

export default function ClientView({ pets, waiveVisitFee }) {
  const estimate = useMemo(() => {
    try {
      const ready = pets.every((p) => {
        if (!p.serviceKey) return false;
        if (p.petType === 'cat') return true;
        const mode = p.weightMode || 'exact';
        if (mode === 'range') {
          const mn = Number(p.weightMin), mx = Number(p.weightMax);
          return p.weightMin !== '' && p.weightMax !== '' && mn > 0 && mx > 0 && mn <= mx;
        }
        return p.weightLbs !== '' && Number(p.weightLbs) > 0;
      });
      if (!ready) return null;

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
          const first = matrix.rows[0];
          return {
            isRange: true,
            petIndex: i,
            petName: p.petName || `Pet ${i + 1}`,
            petType: p.petType,
            matrix,
            service: first.service,
            addOns: first.addOns,
            addOnsTotal: first.addOnsTotal,
            minPrice: matrix.minPrice,
            maxPrice: matrix.maxPrice,
            minDuration: matrix.minDuration,
            maxDuration: matrix.maxDuration,
            // state for building table
            _coatTypes: coatTypes,
            _weightMode: mode,
            _weightMin: p.weightMin,
            _weightMax: p.weightMax,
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
          petType: p.petType,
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
        subtotal: subtotalMin,
        totalPrice: subtotalMax,
        totalDuration: totalDurationMax,
      };
    } catch {
      return null;
    }
  }, [pets, waiveVisitFee]);

  const groupedPets = useMemo(() => {
    if (!estimate) return [];
    const dogs = estimate.pets.filter((p) => p.petType === 'dog');
    const cats = estimate.pets.filter((p) => p.petType === 'cat');
    let dogNum = 0;
    let catNum = 0;
    return [...dogs, ...cats].map((pet) => {
      const isDog = pet.petType === 'dog';
      const num = isDog ? ++dogNum : ++catNum;
      const typeLabel = isDog ? 'Dog' : 'Cat';
      const fallback = `${typeLabel} ${num}`;
      return {
        ...pet,
        isDog,
        displayName: pet.petName && pet.petName !== `Pet ${pet.petIndex + 1}` ? pet.petName : fallback,
      };
    });
  }, [estimate]);

  if (!estimate) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-gray-500 text-sm">Unable to load estimate. The link may be invalid.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Branded header */}
      <header className="bg-brand-600">
        <div className="max-w-lg mx-auto px-4 py-5 text-center">
          <h1 className="text-white text-lg font-bold">Zoomin Groomin Lowcountry</h1>
          <p className="text-brand-200 text-sm mt-0.5">Your Grooming Estimate</p>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Per-pet cards — grouped by type */}
        {groupedPets.map((pet) => (
          <div
            key={pet.petIndex}
            className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
          >
            {/* Pet header */}
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-100 flex items-center gap-2">
              <span className="text-lg">{pet.isDog ? '🐶' : '🐱'}</span>
              <h2 className="font-semibold text-gray-900 text-sm">{pet.displayName}</h2>
            </div>

            <div className="px-4 py-3 space-y-2">
              {pet.isRange ? (
                <>
                  {/* Service label */}
                  <p className="text-sm text-gray-700 font-medium">{pet.service}</p>

                  {/* Pricing table */}
                  <ClientPricingTable pet={pet} />

                  {/* Included with groom */}
                  <p className="text-xs text-brand-600 italic">
                    Includes teeth cleaning, nail trimming &amp; ear cleaning
                  </p>

                  {/* Add-ons */}
                  {pet.addOns.map((a, j) => (
                    <div key={j} className="flex justify-between text-sm">
                      <span className="text-gray-500">+ {a.label}</span>
                      <span className="text-gray-700">${a.price.toFixed(2)}</span>
                    </div>
                  ))}

                  {/* Pet subtotal + duration */}
                  <div className="pt-2 border-t border-gray-100 flex justify-between text-sm">
                    <span className="text-gray-500">
                      Est. time: {formatDurationRange(pet.minDuration, pet.maxDuration)}
                    </span>
                    <span className="font-semibold text-gray-900">
                      {formatPriceRange(pet.minPrice, pet.maxPrice)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  {/* Service */}
                  <div className="flex justify-between text-sm">
                    <div>
                      <span className="text-gray-700">{pet.service}</span>
                      {pet.weightClass && (
                        <span className="text-gray-400 text-xs ml-1">
                          {pet.weightLbs}lb &middot; {pet.weightClass} &middot; {pet.coatType} coat
                        </span>
                      )}
                      {!pet.weightClass && (
                        <span className="text-gray-400 text-xs ml-1">{pet.coatType} coat</span>
                      )}
                    </div>
                    <span className="font-medium text-gray-900">${pet.servicePrice.toFixed(2)}</span>
                  </div>

                  {/* Included with groom */}
                  <p className="text-xs text-brand-600 italic">
                    Includes teeth cleaning, nail trimming &amp; ear cleaning
                  </p>

                  {/* Add-ons */}
                  {pet.addOns.map((a, j) => (
                    <div key={j} className="flex justify-between text-sm">
                      <span className="text-gray-500">+ {a.label}</span>
                      <span className="text-gray-700">${a.price.toFixed(2)}</span>
                    </div>
                  ))}

                  {/* Pet subtotal + duration */}
                  <div className="pt-2 border-t border-gray-100 flex justify-between text-sm">
                    <span className="text-gray-500">Est. time: {formatDuration(pet.totalDuration)}</span>
                    <span className="font-semibold text-gray-900">${pet.totalPrice.toFixed(2)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {/* Totals card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-4 space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Subtotal</span>
            <span className="font-medium">
              {estimate.isRange
                ? formatPriceRange(estimate.subtotalMin, estimate.subtotalMax)
                : formatPrice(estimate.subtotalMin)}
            </span>
          </div>
          {estimate.visitFee > 0 && (
            <div className="flex justify-between text-sm text-gray-600">
              <span>{estimate.visitFeeLabel}</span>
              <span className="font-medium">+{formatPrice(estimate.visitFee)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
            <span>Estimated Total</span>
            <span>
              {estimate.isRange
                ? formatPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)
                : formatPrice(estimate.totalPriceMin)}
            </span>
          </div>
          <div className="text-xs text-gray-400 text-right">
            Est. time:{' '}
            {estimate.isRange
              ? formatDurationRange(estimate.totalDurationMin, estimate.totalDurationMax)
              : formatDuration(estimate.totalDurationMin)}
          </div>
          {estimate.isRange && (
            <p className="text-xs text-gray-400 italic text-right pt-0.5">
              Range depends on{' '}
              {(() => {
                const hasWeight = pets.some((p) => (p.weightMode || 'exact') === 'range');
                const hasCoat = pets.some((p) => p.coatType === 'both');
                if (hasWeight && hasCoat) return 'weight and coat type';
                if (hasWeight) return 'weight';
                return 'coat type';
              })()}
            </p>
          )}
        </div>

        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-amber-800 text-xs leading-relaxed">
            <span className="font-semibold">Please note:</span> This is an estimate only and is
            subject to change based on your pet's condition, behavior, and specific grooming needs.
            Final pricing will be confirmed during booking.
          </p>
        </div>
      </main>
    </div>
  );
}

function ClientPricingTable({ pet }) {
  const coatTypes = pet._coatTypes || ['short'];
  const multiCoat = coatTypes.length > 1;
  const isDog = pet.petType === 'dog';
  const mode = pet._weightMode || 'exact';

  let weightClassRows = [];
  if (isDog && mode === 'range') {
    weightClassRows = getWeightClassesInRange(Number(pet._weightMin), Number(pet._weightMax));
  } else if (isDog) {
    const row = pet.matrix.rows[0];
    const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
    weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
  }

  const hasWeightRows = weightClassRows.length > 0;

  // Build lookup: weightClass+coatType → servicePrice
  const lookup = {};
  for (const row of pet.matrix.rows) {
    const k = `${row.weightClass || 'cat'}_${row.coatType}`;
    lookup[k] = row.servicePrice;
  }

  return (
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr className="text-gray-400 text-xs">
          {hasWeightRows && <th className="text-left font-medium pr-2 pb-1">Size</th>}
          {multiCoat ? (
            coatTypes.map((c) => (
              <th key={c} className="text-right font-medium pb-1 capitalize">{c} coat</th>
            ))
          ) : (
            <th className="text-right font-medium pb-1">Price</th>
          )}
        </tr>
      </thead>
      <tbody>
        {hasWeightRows ? (
          weightClassRows.map((wc) => (
            <tr key={wc.key} className="border-t border-gray-100">
              <td className="pr-2 py-1 text-gray-500">
                {wc.label}
                {wc.minLbs != null && (
                  <span className="text-gray-400 text-xs ml-1">({wc.minLbs}–{wc.maxLbs} lbs)</span>
                )}
              </td>
              {coatTypes.map((c) => (
                <td key={c} className="text-right py-1 text-gray-800 font-medium">
                  ${lookup[`${wc.key}_${c}`]?.toFixed(0) ?? '—'}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr className="border-t border-gray-100">
            {coatTypes.map((c) => (
              <td key={c} className="text-right py-1 text-gray-800 font-medium">
                ${lookup[`cat_${c}`]?.toFixed(0) ?? '—'}
              </td>
            ))}
          </tr>
        )}
      </tbody>
    </table>
  );
}
