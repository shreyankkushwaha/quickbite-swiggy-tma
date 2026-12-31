import { useState } from 'react';
import { Check, MapPin, Plus, X } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function AddressSheet() {
  const {
    addresses,
    selectedAddress,
    selectAddress,
    addAddress,
    isAddressSheetOpen,
    setAddressSheetOpen,
  } = useApp();

  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Bengaluru');

  if (!isAddressSheetOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !addressLine.trim() || !area.trim()) return;
    addAddress({
      label: label.trim(),
      addressLine: addressLine.trim(),
      area: area.trim(),
      city: city.trim() || 'India',
    });
    setLabel('');
    setAddressLine('');
    setArea('');
    setAdding(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Select delivery address"
      onClick={() => setAddressSheetOpen(false)}
    >
      <div
        className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
              Delivery location
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Sample addresses stored locally for Development Mode
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddressSheetOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            aria-label="Close address selector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!adding ? (
          <>
            <div className="max-h-[45vh] space-y-2.5 overflow-y-auto pr-0.5">
              {addresses.map((addr) => {
                const selected = addr.id === selectedAddress.id;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => selectAddress(addr.id)}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <MapPin
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        selected ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-[var(--text-primary)]">
                          {addr.label}
                        </span>
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-[#92400E]">
                          Sample
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                        {addr.addressLine}, {addr.area}, {addr.city}
                      </p>
                    </div>
                    {selected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] py-3 text-[13.5px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-canvas)]"
            >
              <Plus className="h-4 w-4 text-[var(--accent)]" />
              Add sample address
            </button>
          </>
        ) : (
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]">
                Label (e.g. Home, Hostel, Office)
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Home"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]">
                House / Flat / Street
              </label>
              <input
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Flat 101, Example Street"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  Area
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Indiranagar"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
            <p className="text-[11.5px] text-[var(--text-tertiary)]">
              Saved only in this device&apos;s browser storage for testing. Never synced to Swiggy.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="flex-1 rounded-xl border border-[var(--border-strong)] py-2.5 text-[14px] font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[var(--accent)] py-2.5 text-[14px] font-semibold text-white"
              >
                Save locally
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
