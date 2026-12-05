import { PROVIDERS } from '../config/index.ts';

export interface InMemoryProvider {
  id: number;
  slug: string;
  name: string;
}

export interface InMemoryRegion {
  id: number;
  provider_id: number;
  slug: string;
}

export interface InMemoryService {
  id: number;
  provider_id: number;
  name: string;
  category: string;
}

export interface CatalogPricingRow {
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

const CORE_PROVIDER_SLUGS = new Set(['aws', 'azure', 'gcp', 'oracle', 'digitalocean', 'alibaba']);

export class InMemoryCatalogStore {
  private providers: InMemoryProvider[] = [];
  private regions: InMemoryRegion[] = [];
  private services: InMemoryService[] = [];
  private records: Array<{
    service_id: number;
    region_id: number | null;
    instance_type: string;
    vcpus: number;
    memory_gb: number;
    arch: string;
    os: string;
    cpu_vendor: string;
    gpu_count: number;
    geography: string;
    category: string;
    price_per_unit: number | string;
    unit: string;
    attributes: Record<string, any> | null;
    data_source: string;
    updated_at: string;
  }> = [];

  private nextProviderId = 1;
  private nextRegionId = 1;
  private nextServiceId = 1;

  constructor() {
    for (const p of PROVIDERS) {
      if (CORE_PROVIDER_SLUGS.has(p.id)) {
        this.providers.push({ id: this.nextProviderId++, slug: p.id, name: p.name });
      }
    }
  }

  ensureProvider(slug: string, name?: string): InMemoryProvider {
    const existing = this.providers.find(p => p.slug === slug);
    if (existing) return existing;
    const resolvedName =
      name ||
      PROVIDERS.find(p => p.id === slug)?.name ||
      slug.charAt(0).toUpperCase() + slug.slice(1);
    const created: InMemoryProvider = { id: this.nextProviderId++, slug, name: resolvedName };
    this.providers.push(created);
    return created;
  }

  ensureRegion(providerId: number, slug: string): InMemoryRegion {
    const existing = this.regions.find(r => r.provider_id === providerId && r.slug === slug);
    if (existing) return existing;
    const created: InMemoryRegion = { id: this.nextRegionId++, provider_id: providerId, slug };
    this.regions.push(created);
    return created;
  }

  ensureService(providerId: number, name: string, category: string): InMemoryService {
    const existing = this.services.find(s => s.provider_id === providerId && s.name === name);
    if (existing) {
      existing.category = category;
      return existing;
    }
    const created: InMemoryService = { id: this.nextServiceId++, provider_id: providerId, name, category };
    this.services.push(created);
    return created;
  }

  addBatch(rows: any[]) {
    const now = new Date().toISOString();
    for (const row of rows) {
      const attrs = row.attributes && typeof row.attributes === 'object' && '__json' in row.attributes
        ? row.attributes.__json
        : row.attributes ?? null;
      this.records.push({
        service_id: Number(row.service_id),
        region_id: row.region_id != null ? Number(row.region_id) : null,
        instance_type: String(row.instance_type ?? ''),
        vcpus: Number(row.vcpus ?? 0),
        memory_gb: Number(row.memory_gb ?? 0),
        arch: String(row.arch ?? ''),
        os: String(row.os ?? ''),
        cpu_vendor: String(row.cpu_vendor ?? ''),
        gpu_count: Number(row.gpu_count ?? 0),
        geography: String(row.geography ?? 'Global'),
        category: String(row.category ?? ''),
        price_per_unit: row.price_per_unit ?? 0,
        unit: String(row.unit ?? ''),
        attributes: attrs,
        data_source: String(row.data_source ?? 'static_config'),
        updated_at: now,
      });
    }
  }

  deleteByServiceId(serviceId: number) {
    this.records = this.records.filter(r => r.service_id !== serviceId);
  }

  deleteStaticByCategory(category: string) {
    const svcIds = new Set(this.services.filter(s => s.category === category).map(s => s.id));
    this.records = this.records.filter(r => !(r.data_source === 'static_config' && svcIds.has(r.service_id)));
  }

  getAllServices() {
    return this.services;
  }

  getAllProviders() {
    return this.providers;
  }

  exportCoreRecords(): CatalogPricingRow[] {
    const providerById = new Map(this.providers.map(p => [p.id, p]));
    const serviceById = new Map(this.services.map(s => [s.id, s]));
    const regionById = new Map(this.regions.map(r => [r.id, r]));

    const out: CatalogPricingRow[] = [];
    for (const r of this.records) {
      const svc = serviceById.get(r.service_id);
      if (!svc) continue;
      const prov = providerById.get(svc.provider_id);
      if (!prov || !CORE_PROVIDER_SLUGS.has(prov.slug)) continue;
      const reg = r.region_id != null ? regionById.get(r.region_id) : undefined;

      const priceNum = typeof r.price_per_unit === 'number'
        ? r.price_per_unit
        : parseFloat(String(r.price_per_unit));
      const priceStr = Number.isFinite(priceNum) ? String(priceNum) : String(r.price_per_unit);

      out.push({
        provider: prov.name,
        provider_slug: prov.slug,
        service: svc.name,
        service_category: svc.category,
        region: reg?.slug ?? 'global',
        instance_type: r.instance_type,
        vcpus: r.vcpus,
        memory_gb: r.memory_gb,
        arch: r.arch,
        os: r.os,
        cpu_vendor: r.cpu_vendor,
        gpu_count: r.gpu_count,
        geography: r.geography,
        category: r.category,
        price_per_unit: priceStr,
        unit: r.unit,
        data_source: r.data_source,
        updated_at: r.updated_at,
        attributes: r.attributes,
      });
    }
    return out;
  }
}

export function createJsonSqlAdapter(store: InMemoryCatalogStore): any {
  const executeQuery = async (strings: TemplateStringsArray, values: any[]) => {
    const query = strings.join('?').replace(/\s+/g, ' ').trim();

    if (query.startsWith('SELECT id FROM providers WHERE slug =')) {
      const slug = String(values[0]);
      const found = store.getAllProviders().find(p => p.slug === slug);
      return found ? [{ id: found.id }] : [];
    }

    if (query.startsWith('INSERT INTO providers')) {
      const slug = String(values[0]);
      const name = values[1] ? String(values[1]) : undefined;
      const p = store.ensureProvider(slug, name);
      return [{ id: p.id }];
    }

    if (query.startsWith('INSERT INTO regions')) {
      const providerId = Number(values[0]);
      const slug = String(values[1]);
      const r = store.ensureRegion(providerId, slug);
      return [{ id: r.id }];
    }

    if (query.startsWith('SELECT id FROM services WHERE provider_id =')) {
      const providerId = Number(values[0]);
      const name = String(values[1]);
      const found = store.getAllServices().find(s => s.provider_id === providerId && s.name === name);
      return found ? [{ id: found.id }] : [];
    }

    if (query.startsWith('INSERT INTO services') && query.includes('SELECT id,')) {
      const serviceName = String(values[0]);
      const categoryMatch = query.match(/'([^']+)' FROM providers/);
      const category = categoryMatch ? categoryMatch[1] : 'networking';
      for (const p of store.getAllProviders()) {
        store.ensureService(p.id, serviceName, category);
      }
      return [];
    }

    if (query.startsWith('INSERT INTO services')) {
      const providerId = Number(values[0]);
      const name = String(values[1]);
      const category = values[2] ? String(values[2]) : (query.match(/'([^']+)'\)\s*RETURNING/)?.[1] ?? 'compute');
      const s = store.ensureService(providerId, name, category);
      return [{ id: s.id }];
    }

    if (query.startsWith('SELECT reg.slug AS region_slug')) {
      return [];
    }

    if (query.startsWith('DELETE FROM pricing_records WHERE service_id =')) {
      store.deleteByServiceId(Number(values[0]));
      return [];
    }

    if (query.startsWith("DELETE FROM pricing_records WHERE data_source = 'static_config'")) {
      const catMatch = query.match(/category = '([^']+)'/);
      if (catMatch) store.deleteStaticByCategory(catMatch[1]);
      return [];
    }

    if (query.startsWith('INSERT INTO pricing_records') && values[0] && typeof values[0] === 'object' && '__batch' in values[0]) {
      store.addBatch(values[0].__batch);
      return [];
    }

    if (query.startsWith('INSERT INTO pricing_records (')) {
      // Positional insert from networking_pipeline / security_pipeline:
      // (service_id, instance_type, category, geography, price_per_unit, unit, attributes, data_source, updated_at)
      const [service_id, instance_type, category, geography, price_per_unit, unit, attributes] = values;
      store.addBatch([{
        service_id,
        region_id: null,
        instance_type,
        vcpus: 0,
        memory_gb: 0,
        arch: '',
        os: '',
        cpu_vendor: '',
        gpu_count: 0,
        geography,
        category,
        price_per_unit,
        unit,
        attributes,
        data_source: 'static_config',
      }]);
      return [];
    }

    if (query.startsWith('SELECT id FROM regions WHERE provider_id =')) {
      return [];
    }

    return [];
  };

  const sqlFn: any = (stringsOrBatch: TemplateStringsArray | any[], ...values: any[]) => {
    if (Array.isArray(stringsOrBatch) && !('raw' in stringsOrBatch)) {
      return { __batch: stringsOrBatch };
    }
    return executeQuery(stringsOrBatch as TemplateStringsArray, values);
  };

  sqlFn.json = (val: any) => ({ __json: val });
  sqlFn.begin = async (fn: (tx: any) => Promise<any>) => fn(sqlFn);
  sqlFn.unsafe = async () => [];
  sqlFn.end = async () => {};

  return sqlFn;
}
