import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { InMemoryCatalogStore, createJsonSqlAdapter } from './json_sql_adapter';
import { PricingPipeline } from './pricing_pipeline';
import { DatabasePricingPipeline } from './database_pipeline';
import { ServerlessPricingPipeline } from './serverless_pipeline';
import { ContainersPricingPipeline } from './containers_pipeline';
import { ContainersRegistryPricingPipeline } from './containers_registry_pipeline';
import { DataAnalyticsPricingPipeline } from './data_analytics_pipeline';
import { NetworkingPricingPipeline } from './networking_pipeline';
import { StoragePricingPipeline } from './storage_pipeline';
import { AppHostingPricingPipeline } from './app_hosting_pipeline';
import { IntegrationPricingPipeline } from './integration_pipeline';
import { SecurityPricingPipeline } from './security_pipeline';
import { AIPricingPipeline, drainAIScrapeFailures } from './ai_pipeline';
import { PROVIDERS } from '../config/index';

const CATEGORIES = [
  { id: 'ai', label: 'Artificial Intelligence', service_category: 'ai' },
  { id: 'app-hosting', label: 'App Hosting', service_category: 'app-hosting' },
  { id: 'containers', label: 'Containers', service_category: 'containers' },
  { id: 'data-analytics', label: 'Data & Analytics', service_category: 'data_warehouse' },
  { id: 'database', label: 'Databases', service_category: 'database' },
  { id: 'gpu', label: 'GPU', service_category: 'compute' },
  { id: 'integration', label: 'Integration', service_category: 'integration' },
  { id: 'networking', label: 'Networking', service_category: 'networking' },
  { id: 'security', label: 'Security & Identity', service_category: 'security' },
  { id: 'serverless', label: 'Serverless', service_category: 'serverless' },
  { id: 'storage', label: 'Storage', service_category: 'storage' },
  { id: 'vm', label: 'Virtual Machines', service_category: 'compute' },
];

async function runPipeline(name: string, fn: () => Promise<any[]>) {
  console.log(`\n📊 Running ${name}...`);
  try {
    const results = await fn();
    for (const r of results || []) {
      const label = (r.provider || name).toUpperCase();
      if (r.status === 'success') {
        console.log(`  ✅ ${label}: ${r.count ?? r.recordsProcessed ?? 0} records`);
      } else {
        console.log(`  ⚠️  ${label}: ${r.message || 'failed'}`);
      }
    }
  } catch (err: any) {
    console.warn(`  ⚠️  ${name} threw: ${err?.message || err}`);
  }
}

async function main() {
  console.log('🚀 Refreshing src/data/catalog.json (6 core clouds, 12 categories)...');
  const store = new InMemoryCatalogStore();
  const sql = createJsonSqlAdapter(store);

  await runPipeline('VM / GPU Compute', () => new PricingPipeline(sql).run());
  await runPipeline('Database', () => new DatabasePricingPipeline(sql).run());
  await runPipeline('Serverless', () => new ServerlessPricingPipeline(sql).run());
  await runPipeline('Containers', () => new ContainersPricingPipeline(sql).run());
  await runPipeline('Container Registry', () => new ContainersRegistryPricingPipeline(sql).run());
  await runPipeline('Data & Analytics', () => new DataAnalyticsPricingPipeline(sql).run());
  await runPipeline('Networking', () => new NetworkingPricingPipeline(sql).run());
  await runPipeline('Storage', () => new StoragePricingPipeline(sql).run());
  await runPipeline('App Hosting', () => new AppHostingPricingPipeline(sql).run());
  await runPipeline('Integration', () => new IntegrationPricingPipeline(sql).run());
  await runPipeline('Security & Identity', () => new SecurityPricingPipeline(sql).run());
  await runPipeline('AI Models', () => new AIPricingPipeline(sql).run());

  const failures = drainAIScrapeFailures();
  if (failures.length > 0) {
    console.warn(`\n⚠️  ${failures.length} AI scraper(s) fell back to static config:`);
    for (const f of failures) {
      console.warn(`   ${f.provider}: ${f.reason}`);
    }
  }

  const records = store.exportCoreRecords();
  const catalog = {
    generated_at: new Date().toISOString(),
    providers: PROVIDERS.filter(p =>
      ['aws', 'azure', 'gcp', 'oracle', 'digitalocean', 'alibaba'].includes(p.id)
    ),
    categories: CATEGORIES,
    records,
  };

  const outPath = path.join(process.cwd(), 'src', 'data', 'catalog.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');

  console.log(`\n📦 Wrote ${records.length} records to ${outPath}`);
  for (const cat of CATEGORIES) {
    const matching = records.filter(r => {
      if (cat.id === 'gpu') return r.service_category === 'compute' && r.gpu_count > 0;
      if (cat.id === 'vm') return r.service_category === 'compute' && r.gpu_count === 0;
      return r.service_category === cat.service_category;
    });
    const provs = new Set(matching.map(r => r.provider_slug));
    console.log(`  - ${cat.id.padEnd(15)} ${String(matching.length).padStart(5)} rows across ${provs.size} providers`);
  }
}

main().catch(err => {
  console.error('❌ Fatal refresh error:', err);
  process.exit(1);
});
