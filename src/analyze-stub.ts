// Reference analyze_lease stub.
//
// The production analyzer performs a Claude-backed review of residential
// lease text against jurisdiction-specific tenancy law and returns an array
// of red flags with citations. The prompt design and citation database are
// the core IP of RenterShield and are intentionally not published.
//
// To adapt this reference implementation to your own analyzer:
//   1. Implement `analyzeLease()` below against your model / rule engine.
//   2. Keep the output shape stable so MCP clients can rely on it.
//   3. Wire your own citations / rule sources.

import type { Jurisdiction } from './jurisdictions';

export type RedFlag = {
  clause: string;
  severity: 'high' | 'medium' | 'low';
  issue: string;
  citation?: string;
  recommendation?: string;
};

export type AnalyzeLeaseInput = {
  text: string;
  jurisdiction: Jurisdiction;
  unitType?: string;
};

export type AnalyzeLeaseOutput = {
  jurisdiction: Jurisdiction;
  unitType?: string;
  flagCount: number;
  redFlags: RedFlag[];
  summary: string;
  disclaimer: string;
};

const DISCLAIMER =
  'This analysis is neutral and factual. It is not legal advice. Consult a lawyer for advice on your specific situation.';

export async function analyzeLease(
  input: AnalyzeLeaseInput,
): Promise<AnalyzeLeaseOutput> {
  // Replace with your real analyzer. The stub simply echoes the shape so
  // MCP clients can exercise the route end-to-end.
  void input; // suppress unused warning
  throw new Error(
    'analyzeLease() is a stub. Implement your own analyzer — the public ' +
      'reference ships without prompts or rule data. See README.md.',
  );

  // Unreachable. Shown so TypeScript knows the return type.
  // eslint-disable-next-line no-unreachable
  return {
    jurisdiction: input.jurisdiction,
    unitType: input.unitType,
    flagCount: 0,
    redFlags: [],
    summary: '',
    disclaimer: DISCLAIMER,
  };
}
