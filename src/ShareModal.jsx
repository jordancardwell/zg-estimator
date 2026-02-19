import { useState } from 'react';
import { buildShareUrl } from './shareUtils.js';
import { getWeightClassesInRange, WEIGHT_CLASSES } from './groomPricing.js';

// ─── Plain-text email builder ─────────────────────────────────────────────

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function fmtDurRange(min, max) {
  return min === max ? formatDuration(min) : `${formatDuration(min)} – ${formatDuration(max)}`;
}

function fmtPrice(v) {
  return `$${v.toFixed(2)}`;
}

function fmtPriceRange(min, max) {
  return min === max ? fmtPrice(min) : `$${Math.round(min)} – $${Math.round(max)}`;
}

function buildEmailBody(estimate, pets) {
  const lines = [];
  lines.push('Zoomin Groomin Lowcountry');
  lines.push('Your Grooming Estimate');
  lines.push('');

  // Determine ordering: dogs then cats
  const dogs = estimate.pets.filter((p) => pets[p.petIndex]?.petType === 'dog');
  const cats = estimate.pets.filter((p) => pets[p.petIndex]?.petType === 'cat');
  let dogNum = 0;
  let catNum = 0;
  const ordered = [...dogs, ...cats].map((pet) => {
    const isDog = pets[pet.petIndex]?.petType === 'dog';
    const num = isDog ? ++dogNum : ++catNum;
    const fallback = `${isDog ? 'Dog' : 'Cat'} ${num}`;
    const displayName =
      pet.petName && pet.petName !== `Pet ${pet.petIndex + 1}`
        ? pet.petName
        : fallback;
    return { ...pet, isDog, displayName };
  });

  for (const pet of ordered) {
    const emoji = pet.isDog ? '🐶' : '🐱';
    lines.push(`${emoji} ${pet.displayName}`);
    lines.push('─'.repeat(30));

    if (pet.isRange) {
      const petState = pets[pet.petIndex];
      const mode = petState?.weightMode || 'exact';
      const coatTypes = petState?.coatType === 'both' ? ['short', 'long'] : [petState?.coatType || 'short'];
      const multiCoat = coatTypes.length > 1;

      lines.push(`Service: ${pet.service}`);
      lines.push('');

      // Build weight class rows
      let weightClassRows = [];
      if (pet.isDog && mode === 'range') {
        weightClassRows = getWeightClassesInRange(Number(petState.weightMin), Number(petState.weightMax));
      } else if (pet.isDog) {
        const row = pet.matrix.rows[0];
        const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
        weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
      }

      // Build lookup
      const lookup = {};
      for (const row of pet.matrix.rows) {
        lookup[`${row.weightClass || 'cat'}_${row.coatType}`] = row.servicePrice;
      }

      if (weightClassRows.length > 0) {
        // Table header
        const sizeColWidth = Math.max(
          4,
          ...weightClassRows.map((wc) => {
            const lbl = wc.minLbs != null ? `${wc.label} (${wc.minLbs}–${wc.maxLbs} lbs)` : wc.label;
            return lbl.length;
          }),
        );
        const coatHeaders = multiCoat ? coatTypes : ['Price'];
        const header = `  ${'Size'.padEnd(sizeColWidth)}  ${coatHeaders.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).map((c) => c.padStart(8)).join('  ')}`;
        lines.push(header);

        for (const wc of weightClassRows) {
          const sizeLabel = wc.minLbs != null ? `${wc.label} (${wc.minLbs}–${wc.maxLbs} lbs)` : wc.label;
          const prices = coatTypes.map((c) => {
            const p = lookup[`${wc.key}_${c}`];
            return p != null ? `$${p}` : '—';
          });
          lines.push(`  ${sizeLabel.padEnd(sizeColWidth)}  ${prices.map((p) => p.padStart(8)).join('  ')}`);
        }
      } else {
        // Cat with both coats — no weight rows
        const coatHeaders = coatTypes.map((c) => c.charAt(0).toUpperCase() + c.slice(1));
        lines.push(`  ${coatHeaders.map((c) => c.padStart(8)).join('  ')}`);
        const prices = coatTypes.map((c) => {
          const p = lookup[`cat_${c}`];
          return p != null ? `$${p}` : '—';
        });
        lines.push(`  ${prices.map((p) => p.padStart(8)).join('  ')}`);
      }

      lines.push('');
      lines.push('Includes teeth cleaning, nail trimming & ear cleaning');

      if (pet.addOns.length > 0) {
        for (const a of pet.addOns) {
          lines.push(`  + ${a.label}${a.price > 0 ? `  ${fmtPrice(a.price)}` : ''}`);
        }
      }

      lines.push(`Est. time: ${fmtDurRange(pet.minDuration, pet.maxDuration)}`);
      lines.push(`Subtotal: ${fmtPriceRange(pet.minPrice, pet.maxPrice)}`);
    } else {
      // Exact pet
      const detail = pet.weightClass
        ? `${pet.weightLbs}lb · ${pet.weightClass} · ${pet.coatType} coat`
        : `${pet.coatType} coat`;
      lines.push(`${pet.service}  (${detail})  ${fmtPrice(pet.servicePrice)}`);
      lines.push('Includes teeth cleaning, nail trimming & ear cleaning');

      if (pet.addOns.length > 0) {
        for (const a of pet.addOns) {
          lines.push(`  + ${a.label}${a.price > 0 ? `  ${fmtPrice(a.price)}` : ''}`);
        }
      }

      lines.push(`Est. time: ${formatDuration(pet.totalDuration)}`);
      lines.push(`Subtotal: ${fmtPrice(pet.totalPrice)}`);
    }

    lines.push('');
  }

  // Totals
  lines.push('─'.repeat(30));
  if (estimate.isRange) {
    lines.push(`Subtotal:  ${fmtPriceRange(estimate.subtotalMin, estimate.subtotalMax)}`);
  } else {
    lines.push(`Subtotal:  ${fmtPrice(estimate.subtotalMin)}`);
  }
  if (estimate.visitFee > 0) {
    lines.push(`${estimate.visitFeeLabel}:  +${fmtPrice(estimate.visitFee)}`);
  }
  if (estimate.isRange) {
    lines.push(`Estimated Total:  ${fmtPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)}`);
    lines.push(`Est. time:  ${fmtDurRange(estimate.totalDurationMin, estimate.totalDurationMax)}`);

    const hasWeight = pets.some((p) => (p.weightMode || 'exact') === 'range');
    const hasCoat = pets.some((p) => p.coatType === 'both');
    const depends = hasWeight && hasCoat ? 'weight and coat type' : hasWeight ? 'weight' : 'coat type';
    lines.push(`(Range depends on ${depends})`);
  } else {
    lines.push(`Estimated Total:  ${fmtPrice(estimate.totalPriceMin)}`);
    lines.push(`Est. time:  ${formatDuration(estimate.totalDurationMin)}`);
  }

  lines.push('');
  lines.push('Please note: This is an estimate only and is subject to change based on your pet\'s condition, behavior, and specific grooming needs. Final pricing will be confirmed during booking.');

  return lines.join('\n');
}

// ─── Component ────────────────────────────────────────────────────────────

export default function ShareModal({ pets, waiveVisitFee, estimate, onClose }) {
  const [copied, setCopied] = useState(null); // 'groomer' | 'client' | 'email' | null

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

  async function handleEmailCopy() {
    const body = buildEmailBody(estimate, pets);
    try {
      await navigator.clipboard.writeText(body);
      setCopied('email');
      setTimeout(() => {
        setCopied(null);
        onClose();
      }, 1500);
    } catch {
      window.prompt('Copy this estimate:', body);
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

            {/* Email copy */}
            <button
              onClick={handleEmailCopy}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-left"
            >
              <span className="text-xl">📧</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">Copy for Email</p>
                <p className="text-xs text-gray-500">Formatted estimate text — paste into any email</p>
              </div>
              {copied === 'email' && (
                <span className="text-xs font-medium text-green-600 shrink-0">Copied!</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
