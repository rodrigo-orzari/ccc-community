'use client';

import React, { useMemo } from 'react';
import type { PricingRecord, ProductType } from '@/types';
import * as staticConfig from '@/config';

interface CategorySummaryTableProps {
  data: PricingRecord[];
  activeProductType: ProductType;
  loading?: boolean;
}

// Compact per-provider price summary: one representative (cheapest) row per
// provider for the active category, condensed to Provider | Service | Price.
export default function CategorySummaryTable({ data, activeProductType, loading }: CategorySummaryTableProps) {
  // Hyperscalers first, then specialized providers, alphabetical within each —
  // see compareProvidersForDisplay. Copy before sorting: providersForType()
  // returns a filtered view over the shared PROVIDERS config.
  const providers = [...staticConfig.providersForType(activeProductType)]
    .sort(staticConfig.compareProvidersForDisplay);

  const rows = useMemo(() => {
    const cheapestByProvider = new Map<string, PricingRecord>();
    for (const record of data) {
      const price = parseFloat(record.price_per_unit);
      if (Number.isNaN(price)) continue;
      const key = (record as any).provider_slug || record.provider.toLowerCase();
      const existing = cheapestByProvider.get(key);
      if (!existing || price < parseFloat(existing.price_per_unit)) {
        cheapestByProvider.set(key, record);
      }
    }
    return providers
      .filter(p => !p.soon)
      .map(p => ({ provider: p, record: cheapestByProvider.get(p.id) || cheapestByProvider.get(p.name.toLowerCase()) }))
      .filter((r): r is { provider: (typeof providers)[number]; record: PricingRecord } => Boolean(r.record))
      .sort((a, b) => {
        const priceDiff = parseFloat(a.record.price_per_unit) - parseFloat(b.record.price_per_unit);
        if (Number.isFinite(priceDiff) && priceDiff !== 0) return priceDiff;
        return a.provider.name.localeCompare(b.provider.name);
      });
  }, [data, providers]);

  if (loading || rows.length === 0) return null;

  return (
    <div
      data-testid="cheapest-summary-table"
      className="mx-3 lg:mx-6 mt-3 mb-1 border border-[#dde0f0] dark:border-[#1e1e38] rounded overflow-hidden shrink-0"
    >
      <div className="px-3 py-2 bg-[#f8fafc] dark:bg-[#0c0c1e] border-b border-[#dde0f0] dark:border-[#1e1e38] flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#171717] dark:text-[#f7f8ff]">
          Lowest Starting List Price per Provider
        </span>
        <span className="text-[10px] italic text-[#737373] dark:text-[#a3a3a3]">
          Directional on-demand list prices only; excludes enterprise discounts, committed-use plans, and taxes.
        </span>
      </div>
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-[#eef0fc] dark:bg-[#0c0c1e] border-b border-[#dde0f0] dark:border-[#1e1e38]">
            <th className="text-left font-bold uppercase tracking-widest text-[10px] text-[#737373] px-3 py-2">Provider</th>
            <th className="text-left font-bold uppercase tracking-widest text-[10px] text-[#737373] px-3 py-2">Service</th>
            <th className="text-right font-bold uppercase tracking-widest text-[10px] text-[#737373] px-3 py-2">Starting Price</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ provider, record }) => (
            <tr key={provider.id} className="border-b last:border-b-0 border-[#dde0f0] dark:border-[#1e1e38]">
              <td className="px-3 py-1.5 font-bold flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: provider.color }} />
                {provider.name}
              </td>
              <td className="px-3 py-1.5 text-[#737373]">{record!.service}</td>
              <td className="px-3 py-1.5 text-right font-bold">
                ${parseFloat(record!.price_per_unit).toFixed(4)} <span className="text-[#737373] font-normal">/{record!.unit}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
