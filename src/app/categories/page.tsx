'use client';

import React from 'react';
import Link from 'next/link';
import { Sidebar, Footer, PRODUCT_TYPE_ICONS } from '@/components';
import { getCategorySummary, getCatalogMetadata } from '@/lib/catalog';
import type { ProductType } from '@/types';

export default function CategoriesPage() {
  const categories = getCategorySummary();
  const { total_records, providers } = getCatalogMetadata();

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#000000] text-[#171717] dark:text-[#e5e7eb]">
      <Sidebar activeProductType="categories" />
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 px-6 py-8 max-w-6xl w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-black tracking-tight text-[#1a1a2e] dark:text-[#f7f8ff]">
              Cloud Pricing Categories
            </h1>
            <p className="text-sm text-[#737373] dark:text-[#a3a3a3] mt-1">
              {categories.length} core categories · {total_records.toLocaleString()} pricing rows across {providers.length} core cloud providers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const Icon = PRODUCT_TYPE_ICONS[cat.id as ProductType];
              const productParam = cat.id === 'vm' ? 'compute' : cat.id;
              return (
                <Link
                  key={cat.id}
                  href={`/?product=${productParam}`}
                  className="group min-w-0 border border-[#dde0f0] dark:border-[#1e1e38] rounded-lg p-4 bg-[#e8eaf8] dark:bg-[#10102a] hover:border-[#2563eb]/50 transition-colors flex flex-col justify-between"
                  style={{ textDecoration: 'none' }}
                >
                  <div>
                    <div className="flex items-center gap-2 font-bold text-sm text-[#1a1a2e] dark:text-[#f7f8ff] mb-2">
                      {Icon && <Icon size={16} className="text-[#1a1a2e] dark:text-[#f7f8ff] shrink-0" />}
                      <span className="line-clamp-2 leading-snug">{cat.label}</span>
                    </div>
                    <div className="text-xs text-[#737373] dark:text-[#a3a3a3] tabular-nums mb-4">
                      {cat.rowCount.toLocaleString()} SKUs · {cat.providerCount} providers
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-[#dde0f0] dark:border-[#1e1e38] flex items-center justify-between text-xs font-semibold text-[#2563eb] dark:text-[#818cf8]">
                    <span>Explore Category →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
