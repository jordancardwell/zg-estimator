// ZG Mobile Grooming — Pricing Estimator
// Designed for use in a Lovable (React) app

// ─── Weight size categories ─────────────────────────────────────────────────
const WEIGHT_CLASSES = [
  { key: "XXSM", label: "Toy",         minLbs: 0,   maxLbs: 9   },
  { key: "XSM",  label: "Extra Small",  minLbs: 10,  maxLbs: 19  },
  { key: "SM",   label: "Small",         minLbs: 20,  maxLbs: 39  },
  { key: "MD",   label: "Medium",        minLbs: 40,  maxLbs: 59  },
  { key: "LG",   label: "Large",         minLbs: 60,  maxLbs: 79  },
  { key: "XLG",  label: "Extra Large",   minLbs: 80,  maxLbs: 99  },
  { key: "XXLG", label: "Giant",         minLbs: 100, maxLbs: 1000 },
];

// ─── Cat services ───────────────────────────────────────────────────────────
const CAT_SERVICES = [
  {
    key: "cat_bath_only",
    label: "Bath Only",
    coatPricing: {
      short: { price: 100, duration: 50 },
      long:  { price: 120, duration: 40 },
    },
  },
  {
    key: "cat_bath_tidy_trim",
    label: "Bath and Tidy Trim",
    coatPricing: {
      short: { price: 159, duration: 60 },
      long:  { price: 180, duration: 90 },
    },
  },
  {
    key: "cat_bath_brush_deshed",
    label: "Bath and Brush with Deshed",
    coatPricing: {
      short: { price: 155, duration: 60 },
      long:  { price: 180, duration: 90 },
    },
  },
  {
    key: "cat_bath_brush_full_trim",
    label: "Bath, Brush Out and Full Trim",
    coatPricing: {
      short: { price: 179, duration: 90 },
      long:  { price: 209, duration: 90 },
    },
  },
  {
    key: "cat_sanitary_trim_bath",
    label: "Sanitary Trim and Bath",
    coatPricing: {
      any: { price: 134, duration: 75 },
    },
  },
  {
    key: "cat_maine_coon_cut",
    label: "The Maine Coon Cut",
    coatPricing: {
      any: { price: 230, duration: 90 },
    },
  },
  {
    key: "cat_lion_cut",
    label: "Lion Cut",
    coatPricing: {
      any: { price: 240, duration: 90 },
    },
  },
];

// ─── Dog services (price varies by weight class + coat type) ────────────────
//
// Each entry maps weightClass → { short: {price, duration}, long: {price, duration} }
//
const DOG_SERVICES = [
  {
    key: "dog_bath_brush",
    label: "Bath and Brush",
    sizing: {
      XXSM: { short: { price: 45,  duration: 40 }, long: { price: 54,  duration: 50  } },
      XSM:  { short: { price: 49,  duration: 45 }, long: { price: 59,  duration: 60  } },
      SM:   { short: { price: 49,  duration: 45 }, long: { price: 59,  duration: 60  } },
      MD:   { short: { price: 59,  duration: 60 }, long: { price: 84,  duration: 60  } },
      LG:   { short: { price: 69,  duration: 60 }, long: { price: 89,  duration: 75  } },
      XLG:  { short: { price: 79,  duration: 60 }, long: { price: 99,  duration: 90  } },
      XXLG: { short: { price: 89,  duration: 60 }, long: { price: 109, duration: 90  } },
    },
  },
  {
    key: "dog_bath_tidy_trim",
    label: "Bath and Tidy Trim",
    sizing: {
      XXSM: { short: { price: 55,  duration: 50  }, long: { price: 64,  duration: 60  } },
      XSM:  { short: { price: 65,  duration: 90  }, long: { price: 69,  duration: 70  } },
      SM:   { short: { price: 70,  duration: 60  }, long: { price: 79,  duration: 75  } },
      MD:   { short: { price: 79,  duration: 75  }, long: { price: 99,  duration: 90  } },
      LG:   { short: { price: 89,  duration: 90  }, long: { price: 109, duration: 90  } },
      XLG:  { short: { price: 104, duration: 90  }, long: { price: 119, duration: 90  } },
      XXLG: { short: { price: 114, duration: 90  }, long: { price: 134, duration: 105 } },
    },
  },
  {
    key: "dog_bath_all_over_trim",
    label: "Bath with All Over Trim",
    sizing: {
      XXSM: { short: { price: 65,  duration: 60  }, long: { price: 79,  duration: 75  } },
      XSM:  { short: { price: 69,  duration: 70  }, long: { price: 89,  duration: 90  } },
      SM:   { short: { price: 79,  duration: 80  }, long: { price: 99,  duration: 90  } },
      MD:   { short: { price: 109, duration: 90  }, long: { price: 114, duration: 120 } },
      LG:   { short: { price: 109, duration: 90  }, long: { price: 129, duration: 120 } },
      XLG:  { short: { price: 119, duration: 90  }, long: { price: 159, duration: 120 } },
      XXLG: { short: { price: 139, duration: 120 }, long: { price: 169, duration: 150 } },
    },
  },
];

// ─── Visit fee — flat fee, once per house call ──────────────────────────────
const VISIT_FEE = { label: "Supplies and Operations", price: 35 };

// ─── Add-ons ────────────────────────────────────────────────────────────────
// petType: null = any pet, "dog" = dog only, "cat" = cat only
const ADD_ONS = [
  // ── Bath / Wash ───────────────────────────────────────────────────────
  { key: "bath_standalone",       label: "Bath (standalone)",               price: 70,  duration: 35, petType: null,  category: "bath" },
  { key: "pit_bath",             label: "Pit Bath",                         price: 70,  duration: 10, petType: null,  category: "bath" },
  { key: "additional_large_bath", label: "Additional Pet Large Breed Bath", price: 70,  duration: 10, petType: "dog", category: "bath" },
  { key: "flea_bath",            label: "Flea Bath",                        price: 30,  duration: 0,  petType: null,  category: "bath" },

  // ── De-matting (severity tiers) ───────────────────────────────────────
  { key: "de_matt",              label: "De-Matt (minor)",                  price: 10,  duration: 10, petType: null,  category: "demat" },
  { key: "matting",              label: "Matting (moderate)",                price: 30,  duration: 15, petType: null,  category: "demat" },
  { key: "de_matt_pelt",        label: "De-Matt Pelt (severe)",             price: 60,  duration: 50, petType: null,  category: "demat" },
  { key: "dematting_extreme",    label: "Dematting (extreme)",               price: 150, duration: 15, petType: null,  category: "demat" },

  // ── Nail services ─────────────────────────────────────────────────────
  { key: "nail_trim",                label: "Nail Trim",                             price: 35, duration: 10, petType: "dog", category: "nails" },
  { key: "nail_trim_2nd",            label: "2nd Nail Trim",                         price: 25, duration: 10, petType: null,  category: "nails" },
  { key: "nail_trim_additional_pet", label: "Nail Trimming Only (additional pet)",   price: 25, duration: 10, petType: null,  category: "nails" },
  { key: "large_breed_nail_trim",    label: "Large Breed Nail Trimming",             price: 35, duration: 0,  petType: "dog", category: "nails" },
  { key: "nail_painting",            label: "Nail Painting",                         price: 10, duration: 15, petType: null,  category: "nails" },

  // ── Trim / Styling ────────────────────────────────────────────────────
  { key: "face_trim",           label: "Face Trim",                         price: 15, duration: 10, petType: null, category: "trim" },
  { key: "sanitary_trim",       label: "Sanitary Trim",                     price: 5,  duration: 5,  petType: null, category: "trim" },
  { key: "feet_trim",           label: "Feet Trim",                         price: 10, duration: 5,  petType: null, category: "trim" },
  { key: "belly_trim",          label: "Belly Trim",                        price: 10, duration: 10, petType: null, category: "trim" },
  { key: "thinning_coat",       label: "Thinning Coat",                     price: 15, duration: 15, petType: null, category: "trim" },

  // ── Deshed ────────────────────────────────────────────────────────────
  { key: "deshed",              label: "Deshed",                             price: 30, duration: 15, petType: null, category: "deshed" },

  // ── Color ─────────────────────────────────────────────────────────────
  { key: "all_over_color",      label: "All Over Color",                     price: 100, duration: 60, petType: null, category: "color" },
  { key: "light_color",         label: "Light Color",                        price: 30,  duration: 20, petType: null, category: "color" },
  { key: "highlights",          label: "Highlights",                         price: 0,   duration: 0,  petType: null, category: "color" },

  // ── Health / Hygiene ──────────────────────────────────────────────────
  { key: "teeth_brushing",      label: "Teeth Brushing",                     price: 10, duration: 10, petType: null, category: "health" },
  { key: "ear_cleaning",        label: "Ear Cleaning",                       price: 10, duration: 0,  petType: null, category: "health" },
  { key: "ear_plucking",        label: "Ear Plucking",                       price: 20, duration: 10, petType: null, category: "health" },
  { key: "gland_expression",    label: "Gland Expression",                   price: 15, duration: 10, petType: null, category: "health" },

  // ── General ───────────────────────────────────────────────────────────
  { key: "extra_care",          label: "Extra Care",                         price: 15, duration: 15, petType: null, category: "general" },

  // ── Cat-specific add-ons ──────────────────────────────────────────────
  { key: "cat_deshed_short",    label: "Cat Deshed (Short Hair)",            price: 40, duration: 15, petType: "cat", category: "cat" },
  { key: "cat_deshed_long",     label: "Cat Deshed (Long Hair)",             price: 60, duration: 15, petType: "cat", category: "cat" },
  { key: "cat_dematting",       label: "Cat Dematting",                      price: 50, duration: 30, petType: "cat", category: "cat" },
  { key: "cat_demat_severe",    label: "Cat Demat (Severe)",                 price: 70, duration: 45, petType: "cat", category: "cat" },
  { key: "cat_belly_shave",     label: "Cat Belly Shave",                    price: 30, duration: 20, petType: "cat", category: "cat" },
  { key: "cat_nail_trim",       label: "Cat Nail Trim",                      price: 15, duration: 10, petType: "cat", category: "cat" },

  // ── Fees ──────────────────────────────────────────────────────────────
  { key: "oops_small",          label: "Oops Fee (minor)",                   price: 20, duration: 10, petType: null, category: "fee" },
  { key: "oops_medium",         label: "Oops Fee (30 min)",                  price: 30, duration: 30, petType: null, category: "fee" },
  { key: "oops_large",          label: "Oops Fee (60 min)",                  price: 60, duration: 60, petType: null, category: "fee" },
  { key: "cancellation_fee",    label: "Cancellation Fee",                   price: 30, duration: 0,  petType: null, category: "fee" },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Return all weight classes that overlap with [minLbs, maxLbs].
 */
function getWeightClassesInRange(minLbs, maxLbs) {
  return WEIGHT_CLASSES.filter((w) => w.maxLbs >= minLbs && w.minLbs <= maxLbs)
    .map((w) => ({ key: w.key, label: w.label, minLbs: w.minLbs, maxLbs: w.maxLbs }));
}

/**
 * Produce a pricing matrix for variable-pricing quotes.
 *
 * @param {Object} opts
 * @param {"dog"|"cat"} opts.petType
 * @param {string}      opts.serviceKey
 * @param {string[]}    opts.coatTypes  - ['short'], ['long'], or ['short','long']
 * @param {number}      [opts.weightMin] - min weight (dogs)
 * @param {number}      [opts.weightMax] - max weight (dogs)
 * @param {string[]}    [opts.addOnKeys]
 *
 * @returns {{ rows: Object[], minPrice: number, maxPrice: number,
 *             minDuration: number, maxDuration: number }}
 */
function estimateGroomMatrix({ petType, serviceKey, coatTypes, weightMin, weightMax, addOnKeys = [] }) {
  const rows = [];

  if (petType === 'dog') {
    const wcs = getWeightClassesInRange(weightMin, weightMax);
    for (const wc of wcs) {
      for (const coat of coatTypes) {
        rows.push(
          estimateGroom({
            petType,
            serviceKey,
            coatType: coat,
            weightLbs: Math.max(wc.minLbs, 1),
            addOnKeys,
          }),
        );
      }
    }
  } else {
    // Cats: no weight dimension
    for (const coat of coatTypes) {
      rows.push(
        estimateGroom({ petType, serviceKey, coatType: coat, addOnKeys }),
      );
    }
  }

  return {
    rows,
    minPrice: Math.min(...rows.map((r) => r.totalPrice)),
    maxPrice: Math.max(...rows.map((r) => r.totalPrice)),
    minDuration: Math.min(...rows.map((r) => r.totalDuration)),
    maxDuration: Math.max(...rows.map((r) => r.totalDuration)),
  };
}

function getWeightClass(weightLbs) {
  const cls = WEIGHT_CLASSES.find(
    (w) => weightLbs >= w.minLbs && weightLbs <= w.maxLbs
  );
  if (!cls) {
    throw new Error(`Weight ${weightLbs} lbs is out of range (0–1000)`);
  }
  return cls.key;
}

function findService(petType, serviceKey) {
  const list = petType === "cat" ? CAT_SERVICES : DOG_SERVICES;
  const svc = list.find((s) => s.key === serviceKey);
  if (!svc) {
    throw new Error(`Unknown ${petType} service: "${serviceKey}"`);
  }
  return svc;
}

function findAddOn(addOnKey) {
  const ao = ADD_ONS.find((a) => a.key === addOnKey);
  if (!ao) {
    throw new Error(`Unknown add-on: "${addOnKey}"`);
  }
  return ao;
}

// ─── Main estimator ─────────────────────────────────────────────────────────
/**
 * Estimate the price for a grooming appointment.
 *
 * @param {Object} opts
 * @param {"dog"|"cat"}  opts.petType      - "dog" or "cat"
 * @param {string}       opts.serviceKey   - key from DOG_SERVICES or CAT_SERVICES
 * @param {"short"|"long"} opts.coatType   - coat length
 * @param {number}       [opts.weightLbs]  - required for dogs (determines size class)
 * @param {string[]}     [opts.addOnKeys]  - array of ADD_ON keys to include
 *
 * @returns {{ service: string, servicePrice: number, serviceDuration: number,
 *             weightClass: string|null, coatType: string,
 *             addOns: {label: string, price: number, duration: number}[],
 *             addOnsTotal: number, totalPrice: number, totalDuration: number }}
 */
function estimateGroom({ petType, serviceKey, coatType, weightLbs, addOnKeys = [] }) {
  if (!petType || !serviceKey) {
    throw new Error("petType and serviceKey are required");
  }

  const svc = findService(petType, serviceKey);
  let servicePrice, serviceDuration, weightClass = null;

  if (petType === "cat") {
    // Cat services use coatPricing keyed by "short", "long", or "any"
    const tier = svc.coatPricing[coatType] || svc.coatPricing.any;
    if (!tier) {
      throw new Error(
        `Service "${svc.label}" doesn't support coat type "${coatType}". ` +
        `Available: ${Object.keys(svc.coatPricing).join(", ")}`
      );
    }
    servicePrice = tier.price;
    serviceDuration = tier.duration;
  } else {
    // Dog services require weight
    if (weightLbs == null) {
      throw new Error("weightLbs is required for dog services");
    }
    weightClass = getWeightClass(weightLbs);
    const sizeGroup = svc.sizing[weightClass];
    if (!sizeGroup) {
      throw new Error(`No pricing for weight class "${weightClass}" in "${svc.label}"`);
    }
    const tier = sizeGroup[coatType];
    if (!tier) {
      throw new Error(
        `No pricing for coat type "${coatType}" at weight class "${weightClass}" in "${svc.label}"`
      );
    }
    servicePrice = tier.price;
    serviceDuration = tier.duration;
  }

  // Resolve add-ons
  const resolvedAddOns = addOnKeys.map((key) => {
    const ao = findAddOn(key);
    return { label: ao.label, price: ao.price, duration: ao.duration };
  });

  const addOnsTotal = resolvedAddOns.reduce((sum, a) => sum + a.price, 0);
  const addOnsDuration = resolvedAddOns.reduce((sum, a) => sum + a.duration, 0);

  return {
    service: svc.label,
    servicePrice,
    serviceDuration,
    weightClass,
    weightLbs: weightLbs ?? null,
    coatType: coatType || "any",
    addOns: resolvedAddOns,
    addOnsTotal,
    totalPrice: servicePrice + addOnsTotal,
    totalDuration: serviceDuration + addOnsDuration,
  };
}

// ─── All-services estimator (compare mode) ──────────────────────────────────

/**
 * Estimate pricing for ALL services available for a given pet type.
 * Used by "Compare all services" mode.
 *
 * @param {Object} opts
 * @param {"dog"|"cat"} opts.petType
 * @param {"short"|"long"|"both"} opts.coatType
 * @param {"exact"|"range"} [opts.weightMode="exact"]
 * @param {number} [opts.weightLbs]
 * @param {number} [opts.weightMin]
 * @param {number} [opts.weightMax]
 * @param {string[]} [opts.addOnKeys]
 *
 * @returns {{ services: Object[], addOns: Object[], addOnsTotal: number, addOnsDuration: number }}
 */
function estimateAllServices({ petType, coatType, weightMode = 'exact', weightLbs, weightMin, weightMax, addOnKeys = [] }) {
  const serviceList = petType === 'cat' ? CAT_SERVICES : DOG_SERVICES;
  const coatTypes = coatType === 'both' ? ['short', 'long'] : [coatType];
  const needsMatrix = (petType === 'dog' && weightMode === 'range') || coatType === 'both';

  const services = serviceList.map((svc) => {
    if (needsMatrix) {
      const wMin = petType === 'dog' && weightMode === 'range' ? Number(weightMin) : (petType === 'dog' ? Number(weightLbs) : undefined);
      const wMax = petType === 'dog' && weightMode === 'range' ? Number(weightMax) : (petType === 'dog' ? Number(weightLbs) : undefined);
      const matrix = estimateGroomMatrix({
        petType,
        serviceKey: svc.key,
        coatTypes,
        weightMin: wMin,
        weightMax: wMax,
        addOnKeys: [],
      });
      return {
        serviceKey: svc.key,
        serviceLabel: svc.label,
        isRange: true,
        matrix,
        minServicePrice: Math.min(...matrix.rows.map((r) => r.servicePrice)),
        maxServicePrice: Math.max(...matrix.rows.map((r) => r.servicePrice)),
        minDuration: Math.min(...matrix.rows.map((r) => r.serviceDuration)),
        maxDuration: Math.max(...matrix.rows.map((r) => r.serviceDuration)),
      };
    }

    // Exact weight + known coat → single estimate (no add-ons for service row)
    const est = estimateGroom({
      petType,
      serviceKey: svc.key,
      coatType,
      weightLbs: petType === 'dog' ? Number(weightLbs) : undefined,
      addOnKeys: [],
    });
    return {
      serviceKey: svc.key,
      serviceLabel: svc.label,
      isRange: false,
      servicePrice: est.servicePrice,
      serviceDuration: est.serviceDuration,
      weightClass: est.weightClass,
    };
  });

  // Resolve add-ons once (they're service-independent)
  const resolvedAddOns = addOnKeys.map((key) => {
    const ao = findAddOn(key);
    return { label: ao.label, price: ao.price, duration: ao.duration };
  });
  const addOnsTotal = resolvedAddOns.reduce((sum, a) => sum + a.price, 0);
  const addOnsDuration = resolvedAddOns.reduce((sum, a) => sum + a.duration, 0);

  return { services, addOns: resolvedAddOns, addOnsTotal, addOnsDuration };
}

// ─── Visit estimator (multiple pets + flat visit fee) ───────────────────────
/**
 * Estimate the total cost for a mobile grooming visit with one or more pets.
 * Applies the flat $35 "Supplies and Operations" fee once for the visit.
 *
 * @param {Object[]} pets - array of pet option objects (same shape as estimateGroom args)
 * @param {Object}   [opts]
 * @param {boolean}  [opts.waiveVisitFee=false] - set true to skip the visit fee
 *
 * @returns {{ pets: Object[], visitFee: number, visitFeeLabel: string,
 *             subtotal: number, totalPrice: number, totalDuration: number }}
 */
function estimateVisit(pets, { waiveVisitFee = false } = {}) {
  if (!Array.isArray(pets) || pets.length === 0) {
    throw new Error("Provide at least one pet");
  }

  const petEstimates = pets.map((pet, i) => {
    const est = estimateGroom(pet);
    return { ...est, petIndex: i, petName: pet.petName || `Pet ${i + 1}` };
  });

  const subtotal = petEstimates.reduce((sum, p) => sum + p.totalPrice, 0);
  const totalDuration = petEstimates.reduce((sum, p) => sum + p.totalDuration, 0);
  const visitFee = waiveVisitFee ? 0 : VISIT_FEE.price;

  return {
    pets: petEstimates,
    visitFee,
    visitFeeLabel: VISIT_FEE.label,
    subtotal,
    totalPrice: subtotal + visitFee,
    totalDuration,
  };
}

// ─── Listing helpers (useful for building UI dropdowns) ─────────────────────

function listCatServices() {
  return CAT_SERVICES.map((s) => ({ key: s.key, label: s.label }));
}

function listDogServices() {
  return DOG_SERVICES.map((s) => ({ key: s.key, label: s.label }));
}

/**
 * List add-ons, optionally filtered by petType and/or category.
 * @param {Object}       [opts]
 * @param {"dog"|"cat"}  [opts.petType]  - only show add-ons for this pet type (+ universal ones)
 * @param {string}       [opts.category] - only show add-ons in this category
 */
function listAddOns({ petType, category } = {}) {
  let list = ADD_ONS;
  if (petType) {
    list = list.filter((a) => a.petType === null || a.petType === petType);
  }
  if (category) {
    list = list.filter((a) => a.category === category);
  }
  return list.map((a) => ({
    key: a.key, label: a.label, price: a.price,
    duration: a.duration, petType: a.petType, category: a.category,
  }));
}

function listAddOnCategories() {
  return [...new Set(ADD_ONS.map((a) => a.category))];
}

function listWeightClasses() {
  return WEIGHT_CLASSES.map((w) => ({
    key: w.key,
    label: `${w.label} (${w.minLbs}–${w.maxLbs} lbs)`,
    minLbs: w.minLbs,
    maxLbs: w.maxLbs,
  }));
}

export {
  estimateGroom,
  estimateGroomMatrix,
  estimateAllServices,
  estimateVisit,
  getWeightClassesInRange,
  listCatServices,
  listDogServices,
  listAddOns,
  listAddOnCategories,
  listWeightClasses,
  WEIGHT_CLASSES,
  CAT_SERVICES,
  DOG_SERVICES,
  ADD_ONS,
  VISIT_FEE,
};
