// Jurisdiction registry for analyze_lease. Add or adjust to match the
// regimes your analyzer supports.

export const JURISDICTIONS = ['ontario', 'bc', 'nyc', 'texas', 'general'] as const;
export type Jurisdiction = (typeof JURISDICTIONS)[number];

export const JURISDICTION_INFO: Record<
  Jurisdiction,
  { name: string; governingLaw: string; unitTypes?: string[] }
> = {
  ontario: {
    name: 'Ontario, Canada',
    governingLaw: 'Residential Tenancies Act, 2006 (RTA)',
  },
  bc: {
    name: 'British Columbia, Canada',
    governingLaw: 'Residential Tenancy Act (RTA BC)',
  },
  nyc: {
    name: 'New York City, USA',
    governingLaw: 'NYC Rent Stabilization Law + NY Real Property Law',
    unitTypes: ['rent-stabilized', 'rent-controlled', 'market-rate'],
  },
  texas: {
    name: 'Texas, USA',
    governingLaw: 'Texas Property Code, Chapter 92',
  },
  general: {
    name: 'Generic / unknown jurisdiction',
    governingLaw: 'Common tenancy principles (non-binding)',
  },
};
