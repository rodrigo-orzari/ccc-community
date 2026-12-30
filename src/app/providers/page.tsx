'use client';

import React from 'react';
import Link from 'next/link';
import { Sidebar, Footer, PRODUCT_TYPE_LABELS } from '@/components';
import { getProviderSummary, getCatalogMetadata } from '@/lib/catalog';
import type { ProductType } from '@/types';

export default function ProvidersPage() {
  const providers = getProviderSummary();
  const { total_records } = getCatalogMetadata();

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#000000] text-[#171717] dark:text-[#e5e7eb]">
      <Sidebar activeProductType="providers" />
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 px-6 py-8 max-w-6xl w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-black tracking-tight text-[#1a1a2e] dark:text-[#f7f8ff]">
              Core Cloud Providers
            </h1>
            <p className="text-sm text-[#737373] dark:text-[#a3a3a3] mt-1">
              {providers.length} core clouds · {total_records.toLocaleString()} total pricing rows in this community snapshot.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {providers.map((prov) => {
              const shownCats = prov.categories.slice(0, 6);
              const extraCats = prov.categories.length - shownCats.length;
              return (
                <div
                  key={prov.id}
                  className="min-w-0 border border-[#dde0f0] dark:border-[#1e1e38] rounded-lg p-4 bg-[#e8eaf8] dark:bg-[#10102a] hover:border-[#2563eb]/50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="mb-3">
                      <span
                        className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border"
                        style={{
                          color: prov.color,
                          borderColor: `${prov.color}40`,
                          backgroundColor: `${prov.color}12`,
                        }}
                      >
                        {prov.name}
                      </span>
                    </div>

                    <div className="text-xs text-[#737373] dark:text-[#a3a3a3] tabular-nums mb-3">
                      {prov.rowCount.toLocaleString()} SKUs across {prov.categoryCount} categories
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4 h-[52px] content-start overflow-hidden">
                      {shownCats.map((catId) => {
                        const productParam = catId === 'vm' ? 'compute' : catId;
                        return (
                          <Link
                            key={catId}
                            href={`/?product=${productParam}&provider=${prov.id}`}
                            className="text-[10px] font-medium px-2 py-0.5 rounded border border-[#dde0f0] dark:border-[#1e1e38] bg-[#f7f8ff] dark:bg-[#0c0c1e] text-[#525252] dark:text-[#d4d4d4] hover:border-[#2563eb] dark:hover:border-[#818cf8] transition-colors shrink-0"
                          >
                            {PRODUCT_TYPE_LABELS[catId as ProductType] || catId}
                          </Link>
                        );
                      })}
                      {extraCats > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded border border-[#dde0f0] dark:border-[#1e1e38] text-[#737373] dark:text-[#a3a3a3] shrink-0">
                          +{extraCats}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-[#dde0f0] dark:border-[#1e1e38] flex items-center justify-between">
                    <Link
                      href={`/?provider=${prov.id}`}
                      className="text-xs font-semibold text-[#2563eb] dark:text-[#818cf8] hover:underline"
                    >
                      Filter Provider →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          <div
            data-showing-bottom="true"
            data-showing-align="right"
            className="pt-3 mt-6 border-t border-[#dde0f0] dark:border-[#1e1e38] flex items-center justify-end"
          >
            <span
              data-testid="providers-bottom-showing"
              className="text-xs font-medium text-[var(--muted)] tabular-nums"
            >
              Showing {providers.length} of {providers.length} providers
            </span>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
