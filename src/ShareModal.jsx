import { useState } from 'react';
import { buildShareUrl } from './shareUtils.js';
import { getWeightClassesInRange, WEIGHT_CLASSES } from './groomPricing.js';

// ─── Helpers ──────────────────────────────────────────────────────────────

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function fmtDurRange(min, max) {
  return min === max ? formatDuration(min) : `${formatDuration(min)} &ndash; ${formatDuration(max)}`;
}

function fmtPrice(v) {
  return `$${v.toFixed(2)}`;
}

function fmtPriceRange(min, max) {
  return min === max ? fmtPrice(min) : `$${Math.round(min)} &ndash; $${Math.round(max)}`;
}

// ─── Shared inline styles (email-safe) ────────────────────────────────────

const S = {
  wrapper: 'font-family:Arial,Helvetica,sans-serif;color:#1f2937;max-width:520px;width:100%;margin:0 auto;box-sizing:border-box;word-wrap:break-word;overflow-wrap:break-word;',
  header: 'background-color:#0081E2;padding:20px;text-align:center;border-radius:8px 8px 0 0;',
  headerTitle: 'color:#ffffff;font-size:18px;font-weight:700;margin:0;',
  headerSub: 'color:#bfdbfe;font-size:14px;margin:4px 0 0;',
  body: 'padding:16px;',
  card: 'background-color:#ffffff;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:12px;overflow:hidden;box-sizing:border-box;',
  cardHeader: 'background-color:#f9fafb;padding:10px 14px;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#111827;',
  cardBody: 'padding:12px 14px;',
  serviceName: 'font-size:14px;font-weight:600;color:#374151;margin:0 0 8px;',
  serviceRow: 'font-size:13px;color:#374151;',
  serviceDetail: 'font-size:11px;color:#9ca3af;',
  servicePrice: 'font-size:13px;font-weight:600;color:#111827;white-space:nowrap;',
  includes: 'font-size:12px;color:#0081E2;font-style:italic;margin:6px 0;',
  addOnLabel: 'font-size:13px;color:#6b7280;',
  addOnPrice: 'font-size:13px;color:#374151;white-space:nowrap;',
  subtotalRow: 'border-top:1px solid #f3f4f6;padding-top:8px;margin-top:8px;font-size:13px;',
  // pricing grid
  table: 'width:100%;table-layout:fixed;border-collapse:collapse;font-size:13px;margin-bottom:4px;',
  th: 'padding:4px 8px;font-weight:600;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #e5e7eb;',
  thLeft: 'text-align:left;',
  thRight: 'text-align:right;',
  td: 'padding:5px 8px;border-bottom:1px solid #f3f4f6;',
  tdSize: 'color:#374151;font-weight:500;',
  tdSizeSub: 'color:#9ca3af;font-weight:400;font-size:11px;',
  tdPrice: 'text-align:right;color:#111827;font-weight:600;white-space:nowrap;',
  // totals
  totalsCard: 'background-color:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:12px;box-sizing:border-box;',
  totalLabel: 'font-size:13px;color:#6b7280;',
  totalValue: 'font-size:13px;font-weight:600;color:#374151;white-space:nowrap;',
  grandLabel: 'font-size:15px;font-weight:700;color:#111827;',
  grandValue: 'font-size:15px;font-weight:700;color:#111827;white-space:nowrap;',
  depends: 'font-size:12px;color:#9ca3af;font-style:italic;text-align:right;padding-top:4px;',
  timeLabel: 'font-size:12px;color:#9ca3af;text-align:right;',
  disclaimer: 'background-color:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:12px;font-size:12px;color:#92400e;line-height:1.5;box-sizing:border-box;',
};

// ─── HTML email builder ───────────────────────────────────────────────────

function buildEmailHtml(estimate, pets) {
  if (estimate.isCompareMode) {
    return buildCompareEmailHtml(estimate, pets);
  }

  const h = []; // html fragments

  h.push(`<div style="${S.wrapper}">`);

  // Header
  h.push(`<div style="${S.header}">`);
  h.push(`<p style="${S.headerTitle}">Zoomin Groomin Lowcountry</p>`);
  h.push(`<p style="${S.headerSub}">Your Grooming Estimate</p>`);
  h.push(`</div>`);

  h.push(`<div style="${S.body}">`);

  // Ordered pets: dogs then cats
  const dogs = estimate.pets.filter((p) => pets[p.petIndex]?.petType === 'dog');
  const cats = estimate.pets.filter((p) => pets[p.petIndex]?.petType === 'cat');
  let dogNum = 0, catNum = 0;
  const ordered = [...dogs, ...cats].map((pet) => {
    const isDog = pets[pet.petIndex]?.petType === 'dog';
    const num = isDog ? ++dogNum : ++catNum;
    const fallback = `${isDog ? 'Dog' : 'Cat'} ${num}`;
    const displayName =
      pet.petName && pet.petName !== `Pet ${pet.petIndex + 1}` ? pet.petName : fallback;
    return { ...pet, isDog, displayName };
  });

  // Pet cards
  for (const pet of ordered) {
    const emoji = pet.isDog ? '&#128054;' : '&#128049;';
    h.push(`<div style="${S.card}">`);
    h.push(`<div style="${S.cardHeader}">${emoji}&nbsp; ${pet.displayName}</div>`);
    h.push(`<div style="${S.cardBody}">`);

    if (pet.isRange) {
      buildRangePetHtml(h, pet, pets);
    } else {
      buildExactPetHtml(h, pet);
    }

    h.push(`</div></div>`);
  }

  // Totals card
  buildTotalsHtml(h, estimate, pets);

  // Disclaimer
  h.push(`<div style="${S.disclaimer}">`);
  h.push(`<strong>Please note:</strong> This is an estimate only and is subject to change based on your pet&rsquo;s condition, behavior, and specific grooming needs. Final pricing will be confirmed during booking.`);
  h.push(`</div>`);

  h.push(`</div></div>`);
  return h.join('');
}

function buildExactPetHtml(h, pet) {
  // Service row
  const detail = pet.weightClass
    ? `${pet.weightLbs}lb &middot; ${pet.weightClass} &middot; ${pet.coatType} coat`
    : `${pet.coatType} coat`;
  h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;">`);
  h.push(`<tr><td style="${S.serviceRow};padding:2px 0;">${pet.service} <span style="${S.serviceDetail}">(${detail})</span></td><td style="${S.servicePrice};text-align:right;padding:2px 0;">${fmtPrice(pet.servicePrice)}</td></tr>`);
  h.push(`</table>`);

  h.push(`<p style="${S.includes}">Includes teeth cleaning, nail trimming &amp; ear cleaning</p>`);

  if (pet.addOns.length > 0) {
    h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;">`);
    for (const a of pet.addOns) {
      h.push(`<tr><td style="${S.addOnLabel};padding:2px 0;">+ ${a.label}</td><td style="${S.addOnPrice};text-align:right;padding:2px 0;">${fmtPrice(a.price)}</td></tr>`);
    }
    h.push(`</table>`);
  }

  // Subtotal + duration
  h.push(`<div style="${S.subtotalRow}">`);
  h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;"><tr>`);
  h.push(`<td style="${S.timeLabel};text-align:left;padding:0;">Est. time: ${formatDuration(pet.totalDuration)}</td>`);
  h.push(`<td style="${S.servicePrice};text-align:right;padding:0;">${fmtPrice(pet.totalPrice)}</td>`);
  h.push(`</tr></table></div>`);
}

function buildRangePetHtml(h, pet, pets) {
  const petState = pets[pet.petIndex];
  const mode = petState?.weightMode || 'exact';
  const coatTypes = petState?.coatType === 'both' ? ['short', 'long'] : [petState?.coatType || 'short'];
  const multiCoat = coatTypes.length > 1;

  // Service name
  h.push(`<p style="${S.serviceName}">${pet.service}</p>`);

  // Weight class rows
  let weightClassRows = [];
  if (pet.isDog && mode === 'range') {
    weightClassRows = getWeightClassesInRange(Number(petState.weightMin), Number(petState.weightMax));
  } else if (pet.isDog) {
    const row = pet.matrix.rows[0];
    const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
    weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
  }

  const hasWeightRows = weightClassRows.length > 0;

  // Build lookup
  const lookup = {};
  for (const row of pet.matrix.rows) {
    lookup[`${row.weightClass || 'cat'}_${row.coatType}`] = row.servicePrice;
  }

  // Pricing table
  buildPricingGridHtml(h, { hasWeightRows, weightClassRows, coatTypes, multiCoat, lookup });

  h.push(`<p style="${S.includes}">Includes teeth cleaning, nail trimming &amp; ear cleaning</p>`);

  if (pet.addOns.length > 0) {
    h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;">`);
    for (const a of pet.addOns) {
      h.push(`<tr><td style="${S.addOnLabel};padding:2px 0;">+ ${a.label}</td><td style="${S.addOnPrice};text-align:right;padding:2px 0;">${fmtPrice(a.price)}</td></tr>`);
    }
    h.push(`</table>`);
  }

  // Subtotal + duration
  h.push(`<div style="${S.subtotalRow}">`);
  h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;"><tr>`);
  h.push(`<td style="${S.timeLabel};text-align:left;padding:0;">Est. time: ${fmtDurRange(pet.minDuration, pet.maxDuration)}</td>`);
  h.push(`<td style="${S.servicePrice};text-align:right;padding:0;">${fmtPriceRange(pet.minPrice, pet.maxPrice)}</td>`);
  h.push(`</tr></table></div>`);
}

function buildPricingGridHtml(h, { hasWeightRows, weightClassRows, coatTypes, multiCoat, lookup }) {
  h.push(`<table style="${S.table}">`);
  h.push(`<thead><tr>`);
  if (hasWeightRows) {
    h.push(`<th style="${S.th}${S.thLeft}">Size</th>`);
  }
  if (multiCoat) {
    for (const c of coatTypes) {
      h.push(`<th style="${S.th}${S.thRight}">${c.charAt(0).toUpperCase() + c.slice(1)}</th>`);
    }
  } else {
    h.push(`<th style="${S.th}${S.thRight}">Price</th>`);
  }
  h.push(`</tr></thead><tbody>`);

  if (hasWeightRows) {
    for (const wc of weightClassRows) {
      h.push(`<tr>`);
      const lbsRange = wc.minLbs != null ? ` <span style="${S.tdSizeSub}">(${wc.minLbs}&ndash;${wc.maxLbs} lbs)</span>` : '';
      h.push(`<td style="${S.td}${S.tdSize}">${wc.label}${lbsRange}</td>`);
      for (const c of coatTypes) {
        const p = lookup[`${wc.key}_${c}`];
        h.push(`<td style="${S.td}${S.tdPrice}">${p != null ? `$${p}` : '&mdash;'}</td>`);
      }
      h.push(`</tr>`);
    }
  } else {
    // Cat with both coats
    h.push(`<tr>`);
    for (const c of coatTypes) {
      const p = lookup[`cat_${c}`];
      h.push(`<td style="${S.td}${S.tdPrice}">${p != null ? `$${p}` : '&mdash;'}</td>`);
    }
    h.push(`</tr>`);
  }
  h.push(`</tbody></table>`);
}

function buildTotalsHtml(h, estimate, pets) {
  h.push(`<div style="${S.totalsCard}">`);
  h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;">`);

  // Subtotal
  const subtotalVal = estimate.isRange
    ? fmtPriceRange(estimate.subtotalMin, estimate.subtotalMax)
    : fmtPrice(estimate.subtotalMin);
  h.push(`<tr><td style="${S.totalLabel};padding:3px 0;">Subtotal</td><td style="${S.totalValue};text-align:right;padding:3px 0;">${subtotalVal}</td></tr>`);

  // Visit fee
  if (estimate.visitFee > 0) {
    h.push(`<tr><td style="${S.totalLabel};padding:3px 0;">${estimate.visitFeeLabel}</td><td style="${S.totalValue};text-align:right;padding:3px 0;">+${fmtPrice(estimate.visitFee)}</td></tr>`);
  }

  // Grand total
  const totalVal = estimate.isRange
    ? fmtPriceRange(estimate.totalPriceMin, estimate.totalPriceMax)
    : fmtPrice(estimate.totalPriceMin);
  h.push(`<tr><td colspan="2" style="border-top:1px solid #e5e7eb;padding-top:8px;"></td></tr>`);
  const totalLabel = estimate.isCompareMode ? 'Price Range' : 'Estimated Total';
  h.push(`<tr><td style="${S.grandLabel};padding:3px 0;">${totalLabel}</td><td style="${S.grandValue};text-align:right;padding:3px 0;">${totalVal}</td></tr>`);

  // Est. time
  const timeVal = estimate.isRange
    ? fmtDurRange(estimate.totalDurationMin, estimate.totalDurationMax)
    : formatDuration(estimate.totalDurationMin);
  h.push(`<tr><td colspan="2" style="${S.timeLabel};padding:3px 0;">${timeVal}</td></tr>`);

  h.push(`</table>`);

  // Range depends on
  if (estimate.isRange) {
    const factors = [];
    if (estimate.isCompareMode) factors.push('service selection');
    if (pets.some((p) => (p.weightMode || 'exact') === 'range')) factors.push('weight');
    if (pets.some((p) => p.coatType === 'both')) factors.push('coat type');
    if (!estimate.isCompareMode && factors.length === 0) factors.push('coat type');
    h.push(`<p style="${S.depends}">Range depends on ${factors.join(', ')}</p>`);
  }

  h.push(`</div>`);
}

// ─── Compare mode email builder ──────────────────────────────────────────

function buildCompareEmailHtml(estimate, pets) {
  const h = [];
  const singleAnimal = estimate.pets.length === 1;

  h.push(`<div style="${S.wrapper}">`);

  // Header
  h.push(`<div style="${S.header}">`);
  h.push(`<p style="${S.headerTitle}">Zoomin Groomin Lowcountry</p>`);
  h.push(`<p style="${S.headerSub}">Service Comparison</p>`);
  h.push(`</div>`);

  h.push(`<div style="${S.body}">`);

  // Ordered pets: dogs then cats
  const dogs = estimate.pets.filter((p) => p.petType === 'dog');
  const cats = estimate.pets.filter((p) => p.petType === 'cat');
  let dogNum = 0, catNum = 0;
  const ordered = [...dogs, ...cats].map((pet) => {
    const isDog = pet.petType === 'dog';
    const num = isDog ? ++dogNum : ++catNum;
    const fallback = `${isDog ? 'Dog' : 'Cat'} ${num}`;
    const displayName =
      pet.petName && pet.petName !== `Pet ${pet.petIndex + 1}` ? pet.petName : fallback;
    return { ...pet, isDog, displayName };
  });

  for (const pet of ordered) {
    const emoji = pet.isDog ? '&#128054;' : '&#128049;';
    const petState = pets[pet.petIndex];
    const isSimple = pet.services.every((s) => !s.isRange);

    h.push(`<div style="${S.card}">`);
    h.push(`<div style="${S.cardHeader}">${emoji}&nbsp; ${pet.displayName}</div>`);
    h.push(`<div style="${S.cardBody}">`);

    if (isSimple) {
      // Flat service comparison table
      h.push(`<table style="${S.table}">`);
      h.push(`<thead><tr>`);
      h.push(`<th style="${S.th}${S.thLeft}">Service</th>`);
      h.push(`<th style="${S.th}${S.thRight}">Price</th>`);
      h.push(`<th style="${S.th}${S.thRight}">Duration</th>`);
      if (singleAnimal) {
        h.push(`<th style="${S.th}${S.thRight}">Total*</th>`);
      }
      h.push(`</tr></thead><tbody>`);

      for (const svc of pet.services) {
        const allIn = svc.servicePrice + pet.addOnsTotal + estimate.visitFee;
        h.push(`<tr>`);
        h.push(`<td style="${S.td}${S.tdSize}">${svc.serviceLabel}</td>`);
        h.push(`<td style="${S.td}${S.tdPrice}">$${svc.servicePrice}</td>`);
        h.push(`<td style="${S.td}text-align:right;color:#6b7280;">${formatDuration(svc.serviceDuration)}</td>`);
        if (singleAnimal) {
          h.push(`<td style="${S.td}${S.tdPrice}">$${allIn}</td>`);
        }
        h.push(`</tr>`);
      }
      h.push(`</tbody></table>`);

      if (singleAnimal) {
        h.push(`<p style="font-size:11px;color:#9ca3af;font-style:italic;margin:4px 0 0;">*Total includes add-ons + visit fee</p>`);
      }
    } else {
      // Per-service sub-tables for complex pets
      const mode = petState?.weightMode || 'exact';
      const coatTypes = petState?.coatType === 'both' ? ['short', 'long'] : [petState?.coatType || 'short'];
      const multiCoat = coatTypes.length > 1;

      for (const svc of pet.services) {
        h.push(`<p style="${S.serviceName}">${svc.serviceLabel} <span style="font-size:12px;color:#6b7280;font-weight:400;">${fmtPriceRange(svc.minServicePrice, svc.maxServicePrice)}</span></p>`);

        let weightClassRows = [];
        if (pet.isDog && mode === 'range') {
          weightClassRows = getWeightClassesInRange(Number(petState.weightMin), Number(petState.weightMax));
        } else if (pet.isDog) {
          const row = svc.matrix.rows[0];
          const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
          weightClassRows = [{ key: row.weightClass, label: wc?.label || row.weightClass, minLbs: wc?.minLbs, maxLbs: wc?.maxLbs }];
        }

        const hasWeightRows = weightClassRows.length > 0;
        const lookup = {};
        for (const row of svc.matrix.rows) {
          lookup[`${row.weightClass || 'cat'}_${row.coatType}`] = row.servicePrice;
        }

        buildPricingGridHtml(h, { hasWeightRows, weightClassRows, coatTypes, multiCoat, lookup });
      }
    }

    h.push(`<p style="${S.includes}">Includes teeth cleaning, nail trimming &amp; ear cleaning</p>`);

    // Add-ons
    if (pet.addOns.length > 0) {
      h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;">`);
      for (const a of pet.addOns) {
        h.push(`<tr><td style="${S.addOnLabel};padding:2px 0;">+ ${a.label}</td><td style="${S.addOnPrice};text-align:right;padding:2px 0;">${fmtPrice(a.price)}</td></tr>`);
      }
      h.push(`</table>`);
    }

    // Pet subtotal
    h.push(`<div style="${S.subtotalRow}">`);
    h.push(`<table style="width:100%;table-layout:fixed;border-collapse:collapse;"><tr>`);
    h.push(`<td style="${S.timeLabel};text-align:left;padding:0;">Est. time: ${fmtDurRange(pet.minDuration, pet.maxDuration)}</td>`);
    h.push(`<td style="${S.servicePrice};text-align:right;padding:0;">${fmtPriceRange(pet.minPrice, pet.maxPrice)}</td>`);
    h.push(`</tr></table></div>`);

    h.push(`</div></div>`);
  }

  // Totals card
  buildTotalsHtml(h, estimate, pets);

  // Disclaimer
  h.push(`<div style="${S.disclaimer}">`);
  h.push(`<strong>Please note:</strong> This is an estimate only and is subject to change based on your pet&rsquo;s condition, behavior, and specific grooming needs. Final pricing will be confirmed during booking.`);
  h.push(`</div>`);

  h.push(`</div></div>`);
  return h.join('');
}

// ─── Plain text builder (Yelp / SMS) ─────────────────────────────────────

function petNoun(pets) {
  const dogCount = pets.filter((p) => p.petType === 'dog').length;
  const catCount = pets.filter((p) => p.petType === 'cat').length;
  const parts = [];
  if (dogCount > 0) parts.push(dogCount === 1 ? 'pup' : 'pups');
  if (catCount > 0) parts.push(catCount === 1 ? 'kitty' : 'kitties');
  return parts.join(' and ');
}

const BOOKING_URL = 'https://www.zoomingroomin.com/locations/south-carolina/mount-pleasant-daniel-island/';

function buildPlainText(estimate, pets) {
  const lines = [];

  // Greeting
  lines.push('Thanks for reaching out! Here is an estimate based on the information provided:');
  lines.push('');

  // Estimate body
  lines.push('Cost Estimate Breakdown');
  lines.push('');

  const getPetType = (pet) =>
    estimate.isCompareMode ? pet.petType : pets[pet.petIndex]?.petType;

  const dogs = estimate.pets.filter((p) => getPetType(p) === 'dog');
  const cats = estimate.pets.filter((p) => getPetType(p) === 'cat');
  let dogNum = 0, catNum = 0;
  const ordered = [...dogs, ...cats].map((pet) => {
    const isDog = getPetType(pet) === 'dog';
    const num = isDog ? ++dogNum : ++catNum;
    const fallback = `${isDog ? 'Dog' : 'Cat'} ${num}`;
    const displayName =
      pet.petName && pet.petName !== `Pet ${pet.petIndex + 1}` ? pet.petName : fallback;
    return { ...pet, isDog, displayName };
  });

  for (const pet of ordered) {
    const petState = pets[pet.petIndex];

    if (estimate.isCompareMode) {
      lines.push(`${pet.displayName}`);
      for (const svc of pet.services) {
        if (svc.isRange) {
          lines.push(`  • ${svc.serviceLabel}: $${svc.minServicePrice}–$${svc.maxServicePrice}`);
        } else {
          lines.push(`  • ${svc.serviceLabel}: $${svc.servicePrice}`);
        }
      }
    } else if (pet.isRange) {
      lines.push(`${pet.displayName} — ${pet.service}`);
      const multiCoat = petState?.coatType === 'both';
      const weightRange = petState?.petType === 'dog' && (petState?.weightMode || 'exact') === 'range';

      for (const row of pet.matrix.rows) {
        const conds = [];
        if (weightRange && row.weightClass) {
          const wc = WEIGHT_CLASSES.find((w) => w.key === row.weightClass);
          if (wc) conds.push(`if ${wc.minLbs}–${wc.maxLbs}lbs`);
        }
        if (multiCoat) {
          conds.push(`${row.coatType} coat`);
        }
        const condStr = conds.length > 0 ? ` (${conds.join(', ')})` : '';
        lines.push(`  • $${row.servicePrice}${condStr}`);
      }
    } else {
      lines.push(`${pet.displayName} — ${pet.service}: $${pet.servicePrice}`);
    }

    if (pet.addOns && pet.addOns.length > 0) {
      lines.push('  Add-ons:');
      for (const a of pet.addOns) {
        lines.push(`    • ${a.label}: +$${a.price}`);
      }
    }
    lines.push('');
  }

  // Fees
  if (estimate.visitFee > 0) {
    lines.push('Fees:');
    lines.push(`  • ${estimate.visitFeeLabel}: +$${estimate.visitFee}`);
    lines.push('');
  }

  // Total
  if (estimate.isRange) {
    lines.push(`Est. Total: $${Math.round(estimate.totalPriceMin)}–$${Math.round(estimate.totalPriceMax)}`);
    const factors = [];
    if (estimate.isCompareMode) factors.push('service');
    if (pets.some((p) => (p.weightMode || 'exact') === 'range')) factors.push('weight');
    if (pets.some((p) => p.coatType === 'both')) factors.push('coat type');
    if (factors.length > 0) {
      lines.push(`Range depends on ${factors.join(' & ')}`);
    }
  } else {
    lines.push(`Est. Total: $${estimate.totalPriceMin}`);
  }

  // Sign-off
  const noun = petNoun(pets);
  lines.push('');
  lines.push(`If you'd like to book please visit this link and click "Make an Appointment" to fill out our quick intake form and we'd be happy to answer any other questions you may have!`);
  lines.push(BOOKING_URL);
  lines.push('');
  lines.push(`Thanks again, we look forward to serving you and your ${noun}!`);
  lines.push('');
  lines.push('- Zoomin Groomin Lowcountry');
  lines.push('843-891-9298');

  return lines.join('\n');
}

// ─── Component ────────────────────────────────────────────────────────────

export default function ShareModal({ pets, waiveVisitFee, compareServices, estimate, onClose }) {
  const [copied, setCopied] = useState(null); // 'groomer' | 'client' | 'email' | 'yelp' | null
  const [yelpChars, setYelpChars] = useState(null);

  async function handleShare(isClient) {
    const url = buildShareUrl(pets, waiveVisitFee, isClient, compareServices);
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
      window.prompt('Copy this link:', url);
      onClose();
    }
  }

  async function handleEmailCopy() {
    const html = buildEmailHtml(estimate, pets);
    try {
      // Copy as rich text (HTML) so it pastes formatted in email clients
      const blob = new Blob([html], { type: 'text/html' });
      const item = new ClipboardItem({ 'text/html': blob });
      await navigator.clipboard.write([item]);
      setCopied('email');
      setTimeout(() => {
        setCopied(null);
        onClose();
      }, 1500);
    } catch {
      // Fallback: copy as plain HTML source
      try {
        await navigator.clipboard.writeText(html);
        setCopied('email');
        setTimeout(() => {
          setCopied(null);
          onClose();
        }, 1500);
      } catch {
        window.prompt('Copy this HTML into your email:', html);
        onClose();
      }
    }
  }

  async function handleYelpCopy() {
    const text = buildPlainText(estimate, pets);
    setYelpChars(text.length);
    try {
      await navigator.clipboard.writeText(text);
      setCopied('yelp');
      setTimeout(() => {
        setCopied(null);
        setYelpChars(null);
        onClose();
      }, 1500);
    } catch {
      window.prompt('Copy this text:', text);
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
                <p className="text-xs text-gray-500">Rich HTML estimate — paste into any email</p>
              </div>
              {copied === 'email' && (
                <span className="text-xs font-medium text-green-600 shrink-0">Copied!</span>
              )}
            </button>

            {/* Yelp / plain text copy */}
            <button
              onClick={handleYelpCopy}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-left"
            >
              <span className="text-xl">💬</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">Copy for Yelp</p>
                <p className="text-xs text-gray-500">Plain text estimate — 10,000 char limit</p>
              </div>
              {copied === 'yelp' && (
                <span className={`text-xs font-medium shrink-0 ${yelpChars > 10000 ? 'text-amber-600' : 'text-green-600'}`}>
                  Copied! ({yelpChars} chars)
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
