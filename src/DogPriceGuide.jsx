import { useId, useRef, useState } from 'react';
import { DOG_SERVICES, VISIT_FEE, WEIGHT_CLASSES } from './groomPricing.js';

export default function DogPriceGuide({ serviceKey, coatType }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [selectedKey, setSelectedKey] = useState('');
  const [coat, setCoat] = useState('short');
  const service = DOG_SERVICES.find((s) => s.key === selectedKey) ?? DOG_SERVICES[0];

  function openGuide() {
    setSelectedKey(serviceKey);
    setCoat(coatType === 'long' ? 'long' : 'short');
    dialog.current.showModal();
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={openGuide}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
      >
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M3 14.5h18M10 9v11" />
        </svg>
        Prices by weight
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}
        className="m-auto w-[calc(100%-1.5rem)] max-w-lg max-h-[95dvh] overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-xl backdrop:bg-gray-900/50"
      >
        <div className="sticky top-0 flex items-center justify-between bg-white pl-4 pr-2 py-1 border-b border-gray-100">
          <h2 id={titleId} className="text-lg font-bold text-gray-900">Dog prices by weight</h2>
          <button
            type="button"
            aria-label="Close price guide"
            onClick={() => dialog.current.close()}
            className="p-3 text-gray-500 hover:text-gray-900 rounded-full hover:bg-gray-100"
          >
            <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="px-3 min-[360px]:px-4 py-3">
          <select
            aria-label="Dog grooming service"
            value={service.key}
            onChange={(event) => setSelectedKey(event.target.value)}
            className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 font-medium text-gray-900"
          >
            {DOG_SERVICES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <div role="group" aria-label="Coat type" className="flex gap-2 mt-3 mb-4">
            {['short', 'long'].map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={coat === type}
                onClick={() => setCoat(type)}
                className="flex-1 rounded-lg bg-gray-100 py-2.5 text-sm font-medium capitalize text-gray-600 aria-pressed:bg-brand-700 aria-pressed:text-white"
              >
                {type} hair
              </button>
            ))}
          </div>

          <table className="w-full text-sm text-gray-700 tabular-nums">
            <caption className="sr-only">{service.label}, {coat} hair</caption>
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-600">
                <th scope="col" className="rounded-l-lg py-2 pl-2 text-left">Size</th>
                <th scope="col" className="text-left">Weight (lb)</th>
                <th scope="col" className="text-right">Base</th>
                <th scope="col" className="rounded-r-lg pr-2 text-right text-brand-800">With fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {WEIGHT_CLASSES.map(({ key, label, minLbs, maxLbs }) => {
                const base = service.sizing[key][coat].price;
                return (
                  <tr key={key}>
                    <th scope="row" className="py-3 [@media(max-height:650px)]:py-1.5 pl-2 text-left font-medium text-gray-900">{label}</th>
                    <td>{minLbs}–{maxLbs.toLocaleString('en-US')}</td>
                    <td className="text-right">${base}</td>
                    <td className="pr-2 text-right font-bold text-brand-700">${base + VISIT_FEE.price}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-[13px] leading-[18px] text-brand-800">
            The <strong>${VISIT_FEE.price} {VISIT_FEE.label}</strong> applies once per visit. Add-ons are extra.
          </p>
        </div>
      </dialog>
    </>
  );
}
