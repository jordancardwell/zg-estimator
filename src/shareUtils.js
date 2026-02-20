import { DOG_SERVICES, CAT_SERVICES, ADD_ONS } from './groomPricing.js';

// ─── Index lookup maps (built once at module load) ─────────────────────────

const DOG_SERVICE_KEY_TO_IDX = new Map(DOG_SERVICES.map((s, i) => [s.key, i]));
const CAT_SERVICE_KEY_TO_IDX = new Map(CAT_SERVICES.map((s, i) => [s.key, i]));
const ADDON_KEY_TO_IDX = new Map(ADD_ONS.map((a, i) => [a.key, i]));

const DOG_SERVICE_IDX_TO_KEY = DOG_SERVICES.map((s) => s.key);
const CAT_SERVICE_IDX_TO_KEY = CAT_SERVICES.map((s) => s.key);
const ADDON_IDX_TO_KEY = ADD_ONS.map((a) => a.key);

// ─── Base64url helpers ─────────────────────────────────────────────────────

function toBase64Url(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(b64) {
  let s = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return decodeURIComponent(escape(atob(s)));
}

// ─── Encode / Decode ───────────────────────────────────────────────────────

/**
 * Encode pets + waiveVisitFee into a compact base64url string.
 *
 * Compact format per pet:
 *   t = petType ("d"/"c"), s = service index, c = coat ("s"/"l")
 *   w = weightLbs (omitted for cats), a = add-on indices, n = name (omitted if empty)
 *
 * Top-level: { p: [...pets], v: 1|omitted }
 */
export function encodeEstimate(pets, waiveVisitFee, compareServices = false) {
  const compact = {
    p: pets.map((pet) => {
      const isDog = pet.petType === 'dog';
      const serviceMap = isDog ? DOG_SERVICE_KEY_TO_IDX : CAT_SERVICE_KEY_TO_IDX;
      const entry = {
        t: isDog ? 'd' : 'c',
        s: serviceMap.get(pet.serviceKey) ?? 0,
        c: pet.coatType === 'both' ? 'b' : pet.coatType === 'long' ? 'l' : 's',
      };
      if (pet.weightMode === 'range') {
        entry.m = 'r';
        if (pet.weightMin !== '' && pet.weightMin != null) entry.wn = Number(pet.weightMin);
        if (pet.weightMax !== '' && pet.weightMax != null) entry.wx = Number(pet.weightMax);
      } else if (isDog && pet.weightLbs !== '' && pet.weightLbs != null) {
        entry.w = Number(pet.weightLbs);
      }
      if (pet.addOnKeys && pet.addOnKeys.length > 0) {
        entry.a = pet.addOnKeys.map((k) => ADDON_KEY_TO_IDX.get(k)).filter((i) => i != null);
      }
      if (pet.petName) {
        entry.n = pet.petName;
      }
      return entry;
    }),
  };
  if (waiveVisitFee) compact.v = 1;
  if (compareServices) compact.cmp = 1;
  return toBase64Url(JSON.stringify(compact));
}

/**
 * Decode a base64url string back into { pets, waiveVisitFee }.
 * Returns null if the string is invalid.
 */
export function decodeEstimate(encoded) {
  try {
    const json = fromBase64Url(encoded);
    const data = JSON.parse(json);
    if (!data.p || !Array.isArray(data.p)) return null;

    const pets = data.p.map((entry) => {
      const isDog = entry.t === 'd';
      const serviceKeys = isDog ? DOG_SERVICE_IDX_TO_KEY : CAT_SERVICE_IDX_TO_KEY;
      const isRange = entry.m === 'r';
      return {
        petName: entry.n || '',
        petType: isDog ? 'dog' : 'cat',
        serviceKey: serviceKeys[entry.s] || '',
        coatType: entry.c === 'b' ? 'both' : entry.c === 'l' ? 'long' : 'short',
        weightMode: isRange ? 'range' : 'exact',
        weightLbs: isDog && !isRange ? (entry.w != null ? String(entry.w) : '') : '',
        weightMin: isRange && entry.wn != null ? String(entry.wn) : '',
        weightMax: isRange && entry.wx != null ? String(entry.wx) : '',
        addOnKeys: (entry.a || []).map((i) => ADDON_IDX_TO_KEY[i]).filter(Boolean),
      };
    });

    return { pets, waiveVisitFee: data.v === 1, compareServices: data.cmp === 1 };
  } catch {
    return null;
  }
}

// ─── URL builders ──────────────────────────────────────────────────────────

/**
 * Build a full shareable URL.
 * @param {Array}   pets
 * @param {boolean} waiveVisitFee
 * @param {boolean} isClient - true for read-only client link
 */
export function buildShareUrl(pets, waiveVisitFee, isClient = false, compareServices = false) {
  const encoded = encodeEstimate(pets, waiveVisitFee, compareServices);
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('estimate', encoded);
  if (isClient) url.searchParams.set('client', 'true');
  return url.toString();
}

/**
 * Parse the current URL for a shared estimate.
 * @returns {{ pets, waiveVisitFee, isClient } | null}
 */
export function parseShareUrl() {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get('estimate');
  if (!encoded) return null;

  const result = decodeEstimate(encoded);
  if (!result) return null;

  return {
    ...result,
    isClient: params.get('client') === 'true',
    compareServices: result.compareServices ?? false,
  };
}
