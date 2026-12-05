import catalogJson from '@/data/catalog.json';
import { DB_FAMILY_MAPPINGS } from '@/config';
import { normalizeTier } from '@/utils/tier_normalization';

export interface CatalogRecord {
  provider: string;
  provider_slug: string;
  service: string;
  service_category: string;
  region: string;
  instance_type: string;
  vcpus: number;
  memory_gb: number;
  arch: string;
  os: string;
  cpu_vendor: string;
  gpu_count: number;
  geography: string;
  category: string;
  price_per_unit: string;
  unit: string;
  data_source: string;
  updated_at: string;
  attributes: Record<string, any> | null;
}

export interface CatalogFile {
  generated_at: string;
  providers: { id: string; name: string; color: string; providerType: 'hyperscaler' | 'specialized' }[];
  categories: { id: string; label: string; service_category: string }[];
  records: CatalogRecord[];
}

const catalog = catalogJson as CatalogFile;

const VALID_PRODUCT_TYPES = [
  'compute', 'gpu', 'database', 'serverless', 'networking', 'containers',
  'data-analytics', 'ai', 'storage', 'app-hosting', 'security', 'integration',
];

function parseList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw.split(',').map(s => s.trim()).filter(Boolean);
}

function boolAttr(val: any): string {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'true') return 'yes';
  if (s === 'false') return 'no';
  return s;
}

function matchesIn(val: any, items: string[], extra: string[] = []): boolean {
  if (items.length === 0) return true;
  const v = String(val ?? '').trim().toLowerCase();
  return items.includes(v) || extra.includes(v);
}

function matchesFilter(r: CatalogRecord, query: Record<string, string | undefined>): boolean {
  const resolvedProduct =
    query.product && VALID_PRODUCT_TYPES.includes(query.product)
      ? query.product
      : 'compute';

  const expectedSvcCat =
    resolvedProduct === 'data-analytics'
      ? 'data_warehouse'
      : resolvedProduct === 'gpu'
        ? 'compute'
        : resolvedProduct;

  if (r.service_category !== expectedSvcCat) return false;
  if (resolvedProduct === 'gpu' && !(r.gpu_count > 0)) return false;
  if (resolvedProduct === 'compute' && r.gpu_count !== 0) return false;

  const providers = parseList(query.provider).map(s => s.toLowerCase());
  if (providers.length > 0 && !providers.includes(r.provider_slug.toLowerCase())) return false;

  const geographies = parseList(query.geography).map(s => s.toLowerCase());
  if (geographies.length > 0) {
    const allowed = new Set([...geographies, 'global']);
    if (allowed.has('n. america')) {
      ['us east', 'us west', 'us central', 'us south', 'us-east', 'us-west', 'canada', 'north america', 'us'].forEach(g => allowed.add(g));
    }
    if (allowed.has('w. europe') || allowed.has('n. europe')) {
      ['europe', 'eu-west', 'eu-central', 'eu-north', 'uk', 'ireland', 'frankfurt', 'london', 'paris', 'eu'].forEach(g => allowed.add(g));
    }
    if (allowed.has('asia pacific')) {
      ['asia', 'apac', 'tokyo', 'singapore', 'sydney', 'mumbai', 'seoul', 'osaka', 'hong kong'].forEach(g => allowed.add(g));
    }
    if (allowed.has('s. america')) {
      ['south america', 'sa-east', 'sao paulo'].forEach(g => allowed.add(g));
    }
    if (!allowed.has((r.geography || '').toLowerCase())) return false;
  }

  const attrs = r.attributes ?? {};

  if (resolvedProduct === 'compute' || resolvedProduct === 'gpu') {
    const osList = parseList(query.os).map(s => s.toLowerCase());
    if (!matchesIn(r.os, osList)) return false;

    const archList = parseList(query.arch).map(a => (a === 'x86' ? 'x86 64' : a).toLowerCase());
    if (!matchesIn(r.arch, archList)) return false;

    const cpuList = parseList(query.cpuVendor).map(s => s.toLowerCase());
    if (!matchesIn(r.cpu_vendor, cpuList)) return false;
  }

  if (resolvedProduct === 'compute') {
    const catList = parseList(query.category).map(s => s.toLowerCase());
    if (!matchesIn(r.category, catList)) return false;
  }

  if (resolvedProduct === 'gpu') {
    const gpuModels = parseList(query.gpuModel).map(s => s.toLowerCase());
    if (!matchesIn(attrs.gpu_model, gpuModels)) return false;

    const gpuVendors = parseList(query.gpuVendor).map(s => s.toLowerCase());
    if (!matchesIn(attrs.gpu_vendor, gpuVendors)) return false;
  }

  if (resolvedProduct === 'database' || resolvedProduct === 'data-analytics') {
    const rawEngine = resolvedProduct === 'data-analytics' ? query.analyticsEngines : query.engines;
    const engineList = parseList(rawEngine).map(s => s.toLowerCase());
    if (engineList.length > 0) {
      const expanded = new Set(engineList);
      if (expanded.has('native')) {
        expanded.delete('native');
        [
          'redshift', 'bigquery', 'synapse', 'maxcompute', 'e-mapreduce', 'hologres',
          'analyticdb for mysql', 'oracle analytics cloud', 'oracle autonomous data warehouse',
          'opensearch', 'kafka',
        ].forEach(e => expanded.add(e));
      }
      if (!expanded.has(String(attrs.engine ?? '').toLowerCase())) return false;
    }

    const rawDeploy = resolvedProduct === 'data-analytics' ? query.analyticsDeploymentTypes : query.deploymentTypes;
    const deployList = parseList(rawDeploy).map(s => s.toLowerCase());
    if (!matchesIn(attrs.deployment_type, deployList)) return false;

    if (resolvedProduct === 'database') {
      const famList = parseList(query.dbFamilies).filter(f => !['database', 'databases'].includes(f.toLowerCase()));
      if (famList.length > 0) {
        const matched = famList.some(family => {
          const mapped = Object.keys(DB_FAMILY_MAPPINGS).find(k => k.toLowerCase() === family.toLowerCase());
          if (mapped && DB_FAMILY_MAPPINGS[mapped].length > 0) {
            return DB_FAMILY_MAPPINGS[mapped].map(e => e.toLowerCase()).includes(String(attrs.engine ?? '').toLowerCase());
          }
          return (r.category || '').toLowerCase() === family.toLowerCase();
        });
        if (!matched) return false;
      }

      const haList = parseList(query.haModes).map(s => s.toLowerCase());
      if (!matchesIn(attrs.ha_mode, haList)) return false;
    }

    if (resolvedProduct === 'data-analytics') {
      const tierList = parseList(query.analyticsTiers).map(s => s.toLowerCase());
      if (!matchesIn(attrs.tier, tierList)) return false;
    }
  }

  if (resolvedProduct === 'ai') {
    const svcTypes = parseList(query.aiServiceTypes).map(s => s.toLowerCase());
    if (!matchesIn(r.service, svcTypes)) return false;

    const modelTiers = parseList(query.aiModelTiers).map(s => s.toLowerCase());
    if (!matchesIn(attrs.modelTier, modelTiers)) return false;

    const modalities = parseList(query.aiModalities).map(s => s.toLowerCase());
    if (!matchesIn(attrs.modality, modalities)) return false;

    const multimodal = parseList(query.aiMultimodalOptions).map(s => s.toLowerCase());
    if (multimodal.length > 0 && !multimodal.includes(boolAttr(attrs.multimodal))) return false;

    const cwOpts = parseList(query.aiContextWindows);
    if (cwOpts.length > 0) {
      const cw = Number(attrs.contextWindowK);
      const ok = Number.isFinite(cw) && cwOpts.some(opt => {
        if (opt === '< 32K') return cw < 32;
        if (opt === '32K - 128K') return cw >= 32 && cw <= 128;
        if (opt === '> 128K') return cw > 128;
        if (opt === '1M+') return cw >= 1000;
        return false;
      });
      if (!ok) return false;
    }
  }

  if (resolvedProduct === 'serverless') {
    const svcTypes = parseList(query.serverlessServiceTypes).map(s => s.toLowerCase());
    if (!matchesIn(attrs.service_type, svcTypes)) return false;

    const langs = parseList(query.serverlessLanguages);
    if (langs.length > 0) {
      const supported: string[] = Array.isArray(attrs.supportedLanguages) ? attrs.supportedLanguages : [];
      if (!langs.some(l => supported.includes(l))) return false;
    }

    const coldOpts = parseList(query.serverlessColdStart);
    if (coldOpts.length > 0) {
      const ms = Number(attrs.cold_start_overhead_ms);
      const ok = Number.isFinite(ms) && coldOpts.some(opt => {
        if (opt.includes('<100')) return ms < 100;
        if (opt.includes('100-200')) return ms >= 100 && ms <= 200;
        if (opt.includes('>200')) return ms > 200;
        return false;
      });
      if (!ok) return false;
    }

    if (query.minTimeout && Number(attrs.timeout_seconds) < Number(query.minTimeout)) return false;
    if (query.maxTimeout && Number(attrs.timeout_seconds) > Number(query.maxTimeout)) return false;

    const archList = parseList(query.serverlessArchitectures).map(a => (a === 'x86' ? 'x86 64' : a).toLowerCase());
    if (!matchesIn(r.arch, archList)) return false;

    const memCfg = parseList(query.serverlessMemoryConfig);
    if (memCfg.length > 0) {
      const mc = String(attrs.memory_configuration ?? '');
      const ok = memCfg.some(opt =>
        (opt.includes('Configurable') && mc === 'user-configurable') ||
        (opt.includes('Tiers') && mc === 'fixed-tiers') ||
        (opt.includes('Automatic') && mc === 'automatic')
      );
      if (!ok) return false;
    }

    const freeTier = parseList(query.serverlessFreeTier);
    if (freeTier.length > 0) {
      const freeInv = Number(attrs.free_invocations_per_month || 0);
      const ok = freeTier.some(opt =>
        ((opt === 'Included' || opt === 'Yes') && freeInv > 0) ||
        ((opt === 'Not included' || opt === 'No') && freeInv === 0)
      );
      if (!ok) return false;
    }

    const execModels = parseList(query.serverlessExecutionModel);
    if (execModels.length > 0) {
      const em = String(attrs.execution_model ?? '');
      const ok = execModels.some(opt =>
        (opt === 'Both' && em === 'Both') ||
        (opt === 'Code (ZIP)' && (em === 'Both' || em === 'Code (ZIP)')) ||
        (opt === 'Container Image' && (em === 'Both' || em === 'Container Image'))
      );
      if (!ok) return false;
    }

    const gran = parseList(query.serverlessGranularity).map(s => s.replace('ms', ''));
    if (gran.length > 0 && !gran.includes(String(attrs.billing_granularity_ms ?? ''))) return false;

    const provConc = parseList(query.serverlessProvisionedConcurrency);
    if (provConc.length > 0 && !provConc.includes(String(attrs.provisioned_concurrency_support ?? ''))) return false;

    const ephem = parseList(query.serverlessEphemeralStorage);
    if (ephem.length > 0) {
      const gb = Number(attrs.max_ephemeral_storage_gb);
      const ok = Number.isFinite(gb) && ephem.some(opt => {
        if (opt === '< 1') return gb < 1;
        if (opt === '1 - 5') return gb >= 1 && gb <= 5;
        if (opt === '> 5') return gb > 5;
        return false;
      });
      if (!ok) return false;
    }
  }

  if (resolvedProduct === 'networking') {
    const netSvc = parseList(query.networkingService);
    if (netSvc.length > 0 && !netSvc.includes(r.service)) return false;

    const na = ['n/a', 'none'];
    if (!matchesIn(attrs.connection_type, parseList(query.networkingConnectionTypes).map(s => s.toLowerCase()), na)) return false;
    if (!matchesIn(attrs.routing_type, parseList(query.networkingRoutingTypes).map(s => s.toLowerCase()), na)) return false;
    if (!matchesIn(attrs.ha_support, parseList(query.networkingHaSupport).map(s => s.toLowerCase()), na)) return false;
    if (!matchesIn(attrs.vpc_support, parseList(query.networkingVpcSupport).map(s => s.toLowerCase()), na)) return false;
    if (!matchesIn(attrs.transfer_direction, parseList(query.networkingTransferDirections).map(s => s.toLowerCase()), na)) return false;
    if (!matchesIn(attrs.billing_model, parseList(query.networkingBillingModels).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.usage_tier, parseList(query.networkingUsageTiers).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.port_capacity, parseList(query.networkingPortCapacities).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.transfer_scope, parseList(query.networkingTransferScopes).map(s => s.toLowerCase()))) return false;
  }

  if (resolvedProduct === 'security') {
    const secSvc = parseList(query.securityService);
    if (secSvc.length > 0 && !secSvc.includes(r.service)) return false;
  }

  if (resolvedProduct === 'containers') {
    if (!matchesIn(attrs.orchestrator, parseList(query.containersOrchestrators).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.compute_type, parseList(query.containersComputeTypes).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.architecture, parseList(query.containersArchitectures).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.billing_granularity, parseList(query.containersBillingGranularity).map(s => s.toLowerCase()))) return false;

    const svcTypes: string[] = parseList(query.containersServiceTypes).map(s => s === 'Container Registry' ? 'registry' : 'containers');
    if (svcTypes.length > 0 && !svcTypes.includes((r.category || '').toLowerCase())) return false;

    if (!matchesIn(attrs.pricing_component, parseList(query.registryPricingComponent).map(s => s.toLowerCase()))) return false;
  }

  if (resolvedProduct === 'storage') {
    if (!matchesIn(attrs.storage_type, parseList(query.storageTypes).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.tier, parseList(query.storageTiers).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.redundancy, parseList(query.storageRedundancy).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.media, parseList(query.storageMedia).map(s => s.toLowerCase()))) return false;
  }

  if (resolvedProduct === 'app-hosting') {
    if (!matchesIn(attrs.tier, parseList(query.appHostingTiers).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.compute_type, parseList(query.appHostingComputeTypes).map(s => s.toLowerCase()))) return false;
  }

  if (resolvedProduct === 'integration') {
    if (!matchesIn(attrs.service_type, parseList(query.integrationServices).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.tier, parseList(query.integrationTiers).map(s => s.toLowerCase()))) return false;
    if (!matchesIn(attrs.pricing_model, parseList(query.integrationPricingModels).map(s => s.toLowerCase()))) return false;

    const sizeOpts = parseList(query.integrationSizes);
    if (sizeOpts.length > 0) {
      const kb = Number(attrs.max_message_size_kb);
      const ok = Number.isFinite(kb) && sizeOpts.some(opt => {
        if (opt === '256 KB') return kb <= 256;
        if (opt === '1 MB') return kb >= 257 && kb <= 1024;
        if (opt === '4 MB') return kb >= 1025 && kb <= 4096;
        if (opt === '10 MB') return kb >= 4097 && kb <= 10240;
        if (opt === '100 MB') return kb > 10240;
        return false;
      });
      if (!ok) return false;
    }

    const protos = parseList(query.integrationProtocols).map(s => s.toLowerCase());
    if (protos.length > 0) {
      const pStr = String(attrs.protocols ?? '').toLowerCase();
      if (!protos.some(p => pStr.includes(p))) return false;
    }
  }

  const noComputeSliders = ['networking', 'serverless', 'ai', 'storage', 'app-hosting', 'integration'];
  if (!noComputeSliders.includes(resolvedProduct)) {
    if (query.minVcpu && r.vcpus < Number(query.minVcpu)) return false;
    if (query.maxVcpu && r.vcpus > Number(query.maxVcpu)) return false;
    if (query.minMemory && r.memory_gb < Number(query.minMemory)) return false;
    if (query.maxMemory && r.memory_gb > Number(query.maxMemory)) return false;
  }

  if (resolvedProduct === 'gpu') {
    if (query.minGpuCount && r.gpu_count < Number(query.minGpuCount)) return false;
    if (query.maxGpuCount && r.gpu_count > Number(query.maxGpuCount)) return false;
  }

  const price = parseFloat(r.price_per_unit);
  if (query.minPrice && price < Number(query.minPrice)) return false;
  if (query.maxPrice && price > Number(query.maxPrice)) return false;

  if (resolvedProduct === 'ai') {
    if (query.minOutputPrice && Number(attrs.outputPricePer1M) < Number(query.minOutputPrice)) return false;
    if (query.maxOutputPrice && Number(attrs.outputPricePer1M) > Number(query.maxOutputPrice)) return false;
  }

  if (query.search) {
    const q = query.search.toLowerCase();
    const haystack = [
      r.instance_type,
      r.provider,
      r.region,
      r.service,
      r.category,
      attrs ? JSON.stringify(attrs) : '',
    ].join(' ').toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  return true;
}

export function getCatalogMetadata() {
  return {
    generated_at: catalog.generated_at,
    providers: catalog.providers,
    categories: catalog.categories,
    total_records: catalog.records.length,
  };
}

export function getCategorySummary() {
  return catalog.categories.map(cat => {
    const matching = catalog.records.filter(r => {
      if (cat.id === 'gpu') return r.service_category === 'compute' && r.gpu_count > 0;
      if (cat.id === 'vm') return r.service_category === 'compute' && r.gpu_count === 0;
      return r.service_category === cat.service_category;
    });
    const providers = new Set(matching.map(r => r.provider_slug));
    return {
      ...cat,
      rowCount: matching.length,
      providerCount: providers.size,
    };
  });
}

export function getProviderSummary() {
  return catalog.providers.map(prov => {
    const matching = catalog.records.filter(r => r.provider_slug === prov.id);
    const categories = new Set(
      catalog.categories
        .filter(cat =>
          matching.some(r => {
            if (cat.id === 'gpu') return r.service_category === 'compute' && r.gpu_count > 0;
            if (cat.id === 'vm') return r.service_category === 'compute' && r.gpu_count === 0;
            return r.service_category === cat.service_category;
          })
        )
        .map(c => c.id)
    );
    return {
      ...prov,
      rowCount: matching.length,
      categoryCount: categories.size,
      categories: [...categories],
    };
  });
}

export function queryPricingRecords(query: Record<string, string | undefined>) {
  const isAggregated = query.aggregate === 'true';
  const rawLimit = query.limit ? parseInt(query.limit, 10) : 5000;
  const limit = Math.min(Math.max(rawLimit, 1), 5000);

  const filtered = catalog.records.filter(r => matchesFilter(r, query));

  if (!isAggregated) {
    return filtered
      .sort((a, b) => parseFloat(a.price_per_unit) - parseFloat(b.price_per_unit))
      .slice(0, limit)
      .map(r => ({
        ...r,
        attributes: r.attributes
          ? {
              ...r.attributes,
              tier: r.attributes.tier ? normalizeTier(r.attributes.tier) : r.attributes.tier,
            }
          : r.attributes,
      }));
  }

  const groups = new Map<string, { sample: CatalogRecord; prices: number[] }>();
  for (const r of filtered) {
    const key = [
      r.provider, r.instance_type, r.vcpus, r.memory_gb,
      r.arch, r.os, r.cpu_vendor, r.gpu_count, r.category, r.unit,
    ].join('|');
    const p = parseFloat(r.price_per_unit);
    if (!Number.isFinite(p)) continue;
    const g = groups.get(key);
    if (g) {
      g.prices.push(p);
    } else {
      groups.set(key, { sample: r, prices: [p] });
    }
  }

  return Array.from(groups.values())
    .map(({ sample, prices }) => {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
      return {
        ...sample,
        service: 'Various',
        region: 'Various',
        geography: 'Various',
        min_price: String(min),
        avg_price: String(avg),
        max_price: String(max),
        price_per_unit: String(min),
        attributes: sample.attributes
          ? {
              ...sample.attributes,
              tier: sample.attributes.tier ? normalizeTier(sample.attributes.tier) : sample.attributes.tier,
            }
          : sample.attributes,
      };
    })
    .sort((a, b) => parseFloat(a.avg_price) - parseFloat(b.avg_price))
    .slice(0, limit);
}

export function queryPricingCounts(query: Record<string, string | undefined>): { slug: string; count: number }[] {
  const filtered = catalog.records.filter(r => matchesFilter(r, query));
  const counts = new Map<string, number>();
  for (const r of filtered) {
    counts.set(r.provider_slug, (counts.get(r.provider_slug) ?? 0) + 1);
  }
  return catalog.providers
    .map(p => ({ slug: p.id, count: counts.get(p.id) ?? 0 }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

const FACETS: Record<string, { param: string; getVal: (r: CatalogRecord) => any }> = {
  provider:  { param: 'provider',  getVal: r => r.provider_slug },
  geography: { param: 'geography', getVal: r => r.geography },
  os:        { param: 'os',        getVal: r => r.os },
  arch:      { param: 'arch',      getVal: r => r.arch },
  cpuVendor: { param: 'cpuVendor', getVal: r => r.cpu_vendor },
  category:  { param: 'category',  getVal: r => r.category },
  gpuModel:  { param: 'gpuModel',  getVal: r => r.attributes?.gpu_model },
  gpuVendor: { param: 'gpuVendor', getVal: r => r.attributes?.gpu_vendor },
  engines:   { param: 'engines',   getVal: r => r.attributes?.engine },
  haModes:   { param: 'haModes',   getVal: r => r.attributes?.ha_mode },
};

export function queryFacetCounts(query: Record<string, string | undefined>): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [key, { param, getVal }] of Object.entries(FACETS)) {
    const { [param]: _omit, ...rest } = query;
    const counts: Record<string, number> = {};
    for (const r of catalog.records) {
      if (!matchesFilter(r, rest)) continue;
      const val = getVal(r);
      if (val === null || val === undefined || val === '') continue;
      const s = String(val);
      counts[s] = (counts[s] ?? 0) + 1;
    }
    out[key] = counts;
  }
  return out;
}

export function queryHealthSnapshot(query: Record<string, string | undefined>) {
  const filtered = catalog.records.filter(r => matchesFilter(r, query));
  const counts = new Map<string, number>();
  for (const r of filtered) {
    counts.set(r.provider_slug, (counts.get(r.provider_slug) ?? 0) + 1);
  }
  return {
    total_records: filtered.length,
    by_provider: catalog.providers.map(p => ({ slug: p.id, count: counts.get(p.id) ?? 0 })),
    last_updated: catalog.generated_at,
  };
}

export function getDynamicFiltersFromCatalog(): Record<string, any> {
  const uniq = (vals: any[]) => [...new Set(vals.filter(v => v !== null && v !== undefined && v !== '' && v !== 'N/A' && v !== 'n/a'))];
  const normalizeArr = (vals: any[]) => [...new Set(uniq(vals).map(t => normalizeTier(String(t)) as string))].sort();

  const recs = catalog.records;
  const nonGlobal = (v: string) => v && v !== 'N/A' && v !== 'n/a' && v !== 'Global';

  return {
    geographies: uniq(recs.map(r => r.geography).filter(nonGlobal)),
    geographies_security: uniq(recs.filter(r => r.service_category === 'security').map(r => r.geography).filter(nonGlobal)),
    geographies_analytics: uniq(recs.filter(r => r.service_category === 'data_warehouse').map(r => r.geography).filter(nonGlobal)),
    os_types: uniq(recs.map(r => r.os)),
    architectures: uniq(recs.map(r => r.arch)),
    cpu_vendors: uniq(recs.map(r => r.cpu_vendor)),
    categories: uniq(recs.filter(r => r.service_category === 'compute' && r.gpu_count === 0).map(r => r.category)),
    gpu_models: uniq(recs.filter(r => r.service_category === 'compute' && r.gpu_count > 0).map(r => r.attributes?.gpu_model)),
    gpu_vendors: uniq(recs.filter(r => r.service_category === 'compute' && r.gpu_count > 0).map(r => r.attributes?.gpu_vendor)),
    db_families: uniq(recs.filter(r => r.service_category === 'database' && !['database', 'databases'].includes((r.category || '').toLowerCase())).map(r => r.category)),
    networking_services: uniq(recs.filter(r => r.service_category === 'networking').map(r => r.category)),
    storage_categories: uniq(recs.filter(r => r.service_category === 'storage').map(r => r.category)),
    serverless_service_types: uniq(recs.filter(r => r.service_category === 'serverless').map(r => r.attributes?.service_type)),
    storage_redundancies: uniq(recs.filter(r => r.service_category === 'storage').map(r => r.attributes?.redundancy)),
    storage_media: uniq(recs.filter(r => r.service_category === 'storage').map(r => r.attributes?.media)),
    storage_tiers: normalizeArr(recs.filter(r => r.service_category === 'storage').map(r => r.attributes?.tier)),
    app_hosting_tiers: normalizeArr(recs.filter(r => r.service_category === 'app-hosting').map(r => r.attributes?.tier)),
    app_hosting_compute_types: uniq(recs.filter(r => r.service_category === 'app-hosting').map(r => r.attributes?.compute_type)),
    engines: uniq(recs.map(r => r.attributes?.engine)),
    deployment_types: uniq(recs.map(r => r.attributes?.deployment_type)),
    ha_modes: uniq(recs.map(r => r.attributes?.ha_mode)),
    tiers: normalizeArr(recs.filter(r => r.service_category === 'data_warehouse').map(r => r.attributes?.tier)),
    ai_model_tiers: uniq(recs.map(r => r.attributes?.modelTier)),
    ai_modalities: uniq(recs.map(r => r.attributes?.modality)),
    ai_multimodal: uniq(recs.filter(r => r.attributes?.multimodal != null).map(r => {
      const b = boolAttr(r.attributes?.multimodal);
      return b === 'yes' ? 'Yes' : b === 'no' ? 'No' : b;
    })),
    orchestrators: uniq(recs.map(r => r.attributes?.orchestrator)),
    container_compute_types: uniq(recs.map(r => r.attributes?.compute_type)),
    container_architectures: uniq(recs.map(r => r.attributes?.architecture)),
    billing_granularities: uniq(recs.map(r => r.attributes?.billing_granularity)),
    execution_models: uniq(recs.map(r => r.attributes?.execution_model)),
    provisioned_concurrency: uniq(recs.map(r => r.attributes?.provisioned_concurrency_support)),
    usage_tiers: uniq(recs.map(r => r.attributes?.usage_tier)),
    transfer_scopes: uniq(recs.map(r => r.attributes?.transfer_scope)),
    serverless_languages: uniq(recs.flatMap(r => Array.isArray(r.attributes?.supportedLanguages) ? r.attributes!.supportedLanguages : [])),
  };
}
