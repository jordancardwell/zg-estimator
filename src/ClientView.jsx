import { useMemo } from 'react';
import { estimateVisit } from './groomPricing.js';

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export default function ClientView({ pets, waiveVisitFee }) {
  const estimate = useMemo(() => {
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

  const groupedPets = useMemo(() => {
    if (!estimate) return [];
    const dogs = estimate.pets.filter((p) => p.weightClass != null);
    const cats = estimate.pets.filter((p) => p.weightClass == null);
    let dogNum = 0;
    let catNum = 0;
    return [...dogs, ...cats].map((pet) => {
      const isDog = pet.weightClass != null;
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
            </div>
          </div>
        ))}

        {/* Totals card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-4 space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Subtotal</span>
            <span className="font-medium">${estimate.subtotal.toFixed(2)}</span>
          </div>
          {estimate.visitFee > 0 && (
            <div className="flex justify-between text-sm text-gray-600">
              <span>{estimate.visitFeeLabel}</span>
              <span className="font-medium">+${estimate.visitFee.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
            <span>Estimated Total</span>
            <span>${estimate.totalPrice.toFixed(2)}</span>
          </div>
          <div className="text-xs text-gray-400 text-right">
            Est. time: {formatDuration(estimate.totalDuration)}
          </div>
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
