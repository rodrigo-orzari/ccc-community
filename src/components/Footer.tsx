'use client';

import React from 'react';
import Link from 'next/link';
import { getCatalogMetadata } from '@/lib/catalog';

export default function Footer() {
  const { generated_at } = getCatalogMetadata();
  const snapshotDate = generated_at ? generated_at.slice(0, 10) : 'unknown';

  return (
    <footer className="border-t border-[#e5e5e5] dark:border-[#262626] bg-[#fcfcfc] dark:bg-[#050505] py-3 px-4 shrink-0 z-20 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-1.5 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] font-medium text-[#737373] dark:text-[#a3a3a3]">
          <Link href="/categories" className="hover:text-black dark:hover:text-white transition-colors">
            Categories
          </Link>
          <Link href="/providers" className="hover:text-black dark:hover:text-white transition-colors">
            Providers
          </Link>
          <a
            href="https://github.com/rodrigo-orzari/ccc-community"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-black dark:hover:text-white transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://comparecloudcosts.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-black dark:hover:text-white transition-colors"
          >
            comparecloudcosts.com
          </a>
        </div>
        <div className="text-[10px] text-[#737373] dark:text-[#a3a3a3]">
          Community edition of Compare Cloud Costs — the full product lives at{' '}
          <a
            href="https://comparecloudcosts.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-black dark:hover:text-white"
          >
            comparecloudcosts.com
          </a>
          {' · '}Designed for deployment on AWS Amplify
        </div>
        <div className="text-[9px] text-[#a3a3a3] dark:text-[#737373]">
          Prices are directional and provided for comparison only; verify at the source before committing. Only generally available (GA) products are priced. · Catalog snapshot: {snapshotDate}
        </div>
      </div>
    </footer>
  );
}
