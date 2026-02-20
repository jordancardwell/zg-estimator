import { useState } from 'react';
import ShareModal from './ShareModal.jsx';

import { getWeightClassesInRange, WEIGHT_CLASSES } from './groomPricing.js';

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

function PricingTable({ pet, petsState }) {
  const petState = petsState[pet.petIndex];
  const isDog = petState?.petType === 'dog';
  const mode = petState?.weightMode || 'exact';
  const coatTypes = petState?.coatType === 'both' ? ['short', 'long'] : [petState?.coatType || 'short'];
  const multiCoat = coatTypes.length > 1;

  // Build weight classes for rows
  let weightClassRows = [];
  if (isDog && mode === 'range') {
    weightClassRows = getWeightClassesInRange(Number(petState.weightMin), Number(petState.weightMax));
  } else if (isDog) {
    // Single weight → derive a single weight-class row
    const row = pet.matrix.rows[0];
    const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
    weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
  }
  // For cats, no weight rows

  const hasWeightRows = weightClassRows.length > 0;

  // Build lookup: weightClass+coatType → servicePrice
  const lookup = {};
  for (const row of pet.matrix.rows) {
    const k = `${row.weightClass || 'cat'}_${row.coatType}`;
    lookup[k] = row.servicePrice;
  }

  return (
    <div className="my-1">
      <p className="text-xs text-gray-500 mb-1">{pet.service} — service pricing</p>
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="text-gray-400">
            {hasWeightRows && <th className="text-left font-medium pr-2 pb-0.5">Size</th>}
            {multiCoat ? (
              coatTypes.map((c) => (
                <th key={c} className="text-right font-medium pb-0.5 capitalize">{c}</th>
              ))
            ) : (
              <th className="text-right font-medium pb-0.5">Price</th>
            )}
          </tr>
        </thead>
        <tbody>
          {hasWeightRows ? (
            weightClassRows.map((wc) => (
              <tr key={wc.key} className="border-t border-gray-50">
                <td className="pr-2 py-0.5 text-gray-500">
                  {wc.label}
                  {wc.minLbs != null && (
                    <span className="text-gray-400 ml-1">({wc.minLbs}–{wc.maxLbs} lbs)</span>
                  )}
                </td>
                {coatTypes.map((c) => (
                  <td key={c} className="text-right py-0.5 text-gray-700">
                    ${lookup[`${wc.key}_${c}`]?.toFixed(0) ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            // Cat with both coats — single row
            <tr className="border-t border-gray-50">
              {coatTypes.map((c) => (
                <td key={c} className="text-right py-0.5 text-gray-700">
                  ${lookup[`cat_${c}`]?.toFixed(0) ?? '—'}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─── Compare mode: service pricing sub-table (for complex pets) ──────────

function CompareServiceSubTable({ svc, petState }) {
  const isDog = petState?.petType === 'dog';
  const mode = petState?.weightMode || 'exact';
  const coatTypes = petState?.coatType === 'both' ? ['short', 'long'] : [petState?.coatType || 'short'];
  const multiCoat = coatTypes.length > 1;

  let weightClassRows = [];
  if (isDog && mode === 'range') {
    weightClassRows = getWeightClassesInRange(Number(petState.weightMin), Number(petState.weightMax));
  } else if (isDog) {
    const row = svc.matrix.rows[0];
    const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
    weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
  }

  const hasWeightRows = weightClassRows.length > 0;
  const lookup = {};
  for (const row of svc.matrix.rows) {
    lookup[`${row.weightClass || 'cat'}_${row.coatType}`] = row.servicePrice;
  }

  return (
    <table className="w-full text-xs border-collapse mt-1">
      <thead>
        <tr className="text-gray-400">
          {hasWeightRows && <th className="text-left font-medium pr-2 pb-0.5">Size</th>}
          {multiCoat ? (
            coatTypes.map((c) => (
              <th key={c} className="text-right font-medium pb-0.5 capitalize">{c}</th>
            ))
          ) : (
            <th className="text-right font-medium pb-0.5">Price</th>
          )}
        </tr>
      </thead>
      <tbody>
        {hasWeightRows ? (
          weightClassRows.map((wc) => (
            <tr key={wc.key} className="border-t border-gray-50">
              <td className="pr-2 py-0.5 text-gray-500">
                {wc.label}
                <span className="text-gray-400 ml-1">({wc.minLbs}–{wc.maxLbs} lbs)</span>
              </td>
              {coatTypes.map((c) => (
                <td key={c} className="text-right py-0.5 text-gray-700">
                  ${lookup[`${wc.key}_${c}`]?.toFixed(0) ?? '—'}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr className="border-t border-gray-50">
            {coatTypes.map((c) => (
              <td key={c} className="text-right py-0.5 text-gray-700">
                ${lookup[`cat_${c}`]?.toFixed(0) ?? '—'}
              </td>
            ))}
          </tr>
        )}
      </tbody>
    </table>
  );
}

export default function EstimateSummary({ estimate, pets, waiveVisitFee, compareServices }) {
  const [expanded, setExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const isCompare = estimate.isCompareMode;
  const singleAnimal = estimate.pets.length === 1;

  return (
    <div className="fixed bottom-0 inset-x-0 z-30">
      {/* Expandable breakdown panel */}
      {expanded && (
        <div className="bg-white border-t border-gray-200 max-w-lg mx-auto px-4 pt-4 pb-2 max-h-[60vh] overflow-y-auto shadow-2xl rounded-t-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">
              {isCompare ? 'Service Comparison' : 'Estimate Breakdown'}
            </h3>
            <button
              onClick={() => setExpanded(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Close
            </button>
          </div>

          {isCompare ? (
            <>
              {/* ── Compare mode breakdown ── */}
              {estimate.pets.map((pet) => {
                const petState = pets[pet.petIndex];
                const isSimple = pet.services.every((s) => !s.isRange);

                return (
                  <div
                    key={pet.petIndex}
                    className="mb-3 pb-3 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-sm font-semibold text-gray-800">
                        {pet.petName}
                      </span>
                      <span className="text-sm font-bold text-gray-900">
                        {formatPriceRange(pet.minPrice, pet.maxPrice)}
                      </span>
                    </div>

                    {isSimple ? (
                      /* ── Simple pet: flat service table ── */
                      <div className="ml-2">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="text-gray-400">
                              <th className="text-left font-medium pr-2 pb-0.5">Service</th>
                              <th className="text-right font-medium pb-0.5">Price</th>
                              <th className="text-right font-medium pb-0.5">Duration</th>
                              {singleAnimal && (
                                <th className="text-right font-medium pb-0.5">Total*</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {pet.services.map((svc) => {
                              const allIn = svc.servicePrice + pet.addOnsTotal + estimate.visitFee;
                              return (
                                <tr key={svc.serviceKey} className="border-t border-gray-50">
                                  <td className="pr-2 py-0.5 text-gray-600">{svc.serviceLabel}</td>
                                  <td className="text-right py-0.5 text-gray-700">${svc.servicePrice}</td>
                                  <td className="text-right py-0.5 text-gray-500">{formatDuration(svc.serviceDuration)}</td>
                                  {singleAnimal && (
                                    <td className="text-right py-0.5 text-gray-900 font-semibold">${allIn}</td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {/* Add-ons */}
                        {pet.addOns.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {pet.addOns.map((a, j) => (
                              <div key={j} className="flex justify-between text-xs">
                                <span className="text-gray-400">+ {a.label}</span>
                                <span className="text-gray-500">${a.price.toFixed(2)}</span>
                              </div>
                            ))}
                            <div className="text-xs text-gray-400">
                              Add-ons subtotal: ${pet.addOnsTotal.toFixed(2)}
                            </div>
                          </div>
                        )}
                        {singleAnimal && (
                          <p className="text-[10px] text-gray-400 italic mt-1">
                            *Total includes add-ons + visit fee
                          </p>
                        )}
                      </div>
                    ) : (
                      /* ── Complex pet: per-service sub-tables ── */
                      <div className="ml-2 space-y-2">
                        {pet.services.map((svc) => (
                          <div key={svc.serviceKey}>
                            <div className="flex justify-between items-baseline">
                              <span className="text-xs font-medium text-gray-600">{svc.serviceLabel}</span>
                              <span className="text-xs text-gray-500">
                                {formatPriceRange(svc.minServicePrice, svc.maxServicePrice)}
                              </span>
                            </div>
                            <CompareServiceSubTable svc={svc} petState={petState} />
                          </div>
                        ))}
                        {/* Add-ons */}
                        {pet.addOns.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {pet.addOns.map((a, j) => (
                              <div key={j} className="flex justify-between text-xs">
                                <span className="text-gray-400">+ {a.label}</span>
                                <span className="text-gray-500">${a.price.toFixed(2)}</span>
                              </div>
                            ))}
                            <div className="text-xs text-gray-400">
                              Add-ons subtotal: ${pet.addOnsTotal.toFixed(2)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* ── Compare mode totals ── */}
              <div className="space-y-1.5 pt-1">
                {estimate.visitFee > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{estimate.visitFeeLabel}</span>
                    <span className="font-semibold">+{formatPrice(estimate.visitFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 pt-1.5 border-t border-gray-200">
                  <span>Price Range</span>
                  <span>{formatPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)}</span>
                </div>
                <p className="text-xs text-gray-400 italic text-right pt-0.5">
                  Range depends on service selection
                  {pets.some((p) => (p.weightMode || 'exact') === 'range') ? ', weight' : ''}
                  {pets.some((p) => p.coatType === 'both') ? ', coat type' : ''}
                </p>
              </div>
            </>
          ) : (
            <>
              {/* ── Normal mode breakdown ── */}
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
                      {formatPriceRange(pet.minPrice, pet.maxPrice)}
                    </span>
                  </div>

                  {pet.isRange ? (
                    <div className="text-xs text-gray-500 space-y-1 ml-2">
                      {/* Pricing table */}
                      <PricingTable pet={pet} petsState={pets} />
                      {/* Add-ons */}
                      {pet.addOns.map((a, j) => (
                        <div key={j} className="flex justify-between">
                          <span className="text-gray-400">+ {a.label}</span>
                          <span>${a.price.toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="text-gray-400">
                        Est. time: {formatDurationRange(pet.minDuration, pet.maxDuration)}
                      </div>
                    </div>
                  ) : (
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
                  )}
                </div>
              ))}

              {/* ── Normal mode totals ── */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Services + Add-Ons</span>
                  <span className="font-semibold">
                    {estimate.isRange
                      ? formatPriceRange(estimate.subtotalMin, estimate.subtotalMax)
                      : formatPrice(estimate.subtotalMin)}
                  </span>
                </div>
                {estimate.visitFee > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{estimate.visitFeeLabel}</span>
                    <span className="font-semibold">+{formatPrice(estimate.visitFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 pt-1.5 border-t border-gray-200">
                  <span>Total</span>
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
            </>
          )}
        </div>
      )}

      {/* Bottom bar */}
      <div
        onClick={() => setExpanded((e) => !e)}
        className="bg-brand-600 cursor-pointer select-none"
      >
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              {isCompare ? (
                <>
                  <p className="text-brand-200 text-xs font-medium">
                    Comparing all services &middot; {estimate.pets.length} pet{estimate.pets.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-white text-sm font-medium mt-0.5">
                    Tap for comparison {expanded ? '↓' : '↑'}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-brand-200 text-xs font-medium">
                    {estimate.pets.length} pet{estimate.pets.length > 1 ? 's' : ''}{' '}
                    &middot;{' '}
                    {estimate.isRange
                      ? formatDurationRange(estimate.totalDurationMin, estimate.totalDurationMax)
                      : formatDuration(estimate.totalDurationMin)}
                  </p>
                  <p className="text-white text-sm font-medium mt-0.5">
                    Tap for breakdown {expanded ? '↓' : '↑'}
                  </p>
                </>
              )}
            </div>
            {/* Share button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShareOpen(true);
              }}
              className="p-2 rounded-lg bg-brand-500 hover:bg-brand-400 transition-colors"
              aria-label="Share estimate"
            >
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
            </button>
          </div>
          <div className="text-right">
            {isCompare ? (
              <>
                <p className="text-brand-200 text-xs">Price range</p>
                <p className="text-white text-2xl font-bold">
                  {formatPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)}
                </p>
              </>
            ) : (
              <>
                <p className="text-brand-200 text-xs">
                  Before fee:{' '}
                  {estimate.isRange
                    ? formatPriceRange(estimate.subtotalMin, estimate.subtotalMax)
                    : formatPrice(estimate.subtotalMin)}
                </p>
                <p className="text-white text-2xl font-bold">
                  {estimate.isRange
                    ? formatPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)
                    : formatPrice(estimate.totalPriceMin)}
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Share modal */}
      {shareOpen && (
        <ShareModal
          pets={pets}
          waiveVisitFee={waiveVisitFee}
          compareServices={compareServices}
          estimate={estimate}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
