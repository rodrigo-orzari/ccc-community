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
            {providers.map((prov) => (
              <div
                key={prov.id}
                className="border border-[#dde0f0] dark:border-[#1e1e38] rounded-lg p-4 bg-white dark:bg-[#0a0a18] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: prov.color }}
                    />
                    <span className="font-bold text-base text-[#1a1a2e] dark:text-[#f7f8ff]">
                      {prov.name}
                    </span>
                  </div>
                  <Link
                    href={`/?provider=${prov.id}`}
                    className="text-xs font-semibold text-[#2563eb] dark:text-[#818cf8] hover:underline"
                  >
                    Filter →
                  </Link>
                </div>

                <div className="text-xs text-[#737373] dark:text-[#a3a3a3] tabular-nums">
                  {prov.rowCount.toLocaleString()} SKUs across {prov.categoryCount} categories
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {prov.categories.map((catId) => {
                    const productParam = catId === 'vm' ? 'compute' : catId;
                    return (
                      <Link
                        key={catId}
                        href={`/?product=${productParam}&provider=${prov.id}`}
                        className="text-[10px] font-medium px-2 py-0.5 rounded border border-[#dde0f0] dark:border-[#1e1e38] bg-[#f7f8ff] dark:bg-[#10102a] text-[#525252] dark:text-[#d4d4d4] hover:border-[#2563eb] dark:hover:border-[#818cf8] transition-colors"
                      >
                        {PRODUCT_TYPE_LABELS[catId as ProductType] || catId}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
