// Reference auth stub.
//
// The production RenterShield deployment authenticates MCP callers against a
// Supabase-backed `mcp_api_keys` table and reserves rate-limit tokens via
// stored procedures. That is intentionally not published — swap it for your
// own store.
//
// What you need to provide:
//   - verifyMcpToken(req, bearerToken): resolve bearer → keyId + scopes
//   - reserveMcpCall(keyId, tool, inputChars): atomic rate-limit reservation
//   - finalizeMcpCall(reservationId, status, errorCode?)
//   - logRejectedCall(keyId, tool, inputChars, errorCode)
//
// The stub below accepts any bearer ≥16 chars and enforces an in-memory
// per-key rate limit. Fine for local dev; not fine for production.

import { randomInt } from 'crypto';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';

export const MCP_LIMITS = {
  MAX_TEXT_CHARS: 100_000,
  MIN_TEXT_CHARS: 50,
  HOURLY_CALLS: 20,
  DAILY_CALLS: 100,
} as const;

export interface McpAuthExtra extends Record<string, unknown> {
  keyId: string;
  ownerEmail: string;
}

export type ReservationResult =
  | { ok: true; reservationId: number }
  | { ok: false; reason: string };

type CallRecord = { ts: number };
const callLog = new Map<string, CallRecord[]>();

function windowCount(records: CallRecord[], windowMs: number, now: number): number {
  const cutoff = now - windowMs;
  return records.filter((r) => r.ts >= cutoff).length;
}

export async function verifyMcpToken(
  _req: Request,
  bearerToken?: string,
): Promise<AuthInfo | undefined> {
  if (!bearerToken || bearerToken.length < 16) return undefined;
  // In production, look up the token hash in your store and return undefined
  // if it is revoked / inactive / unknown. The stub accepts anything non-empty.
  return {
    token: bearerToken,
    scopes: ['analyze:lease'],
    clientId: `stub-${bearerToken.slice(0, 8)}`,
    extra: {
      keyId: `stub-${bearerToken.slice(0, 8)}`,
      ownerEmail: 'stub@example.com',
    } as McpAuthExtra,
  };
}

export async function reserveMcpCall(
  keyId: string,
  _tool: string,
  _inputChars: number,
): Promise<ReservationResult> {
  const now = Date.now();
  const records = callLog.get(keyId) ?? [];
  const hourCount = windowCount(records, 3600_000, now);
  const dayCount = windowCount(records, 86_400_000, now);
  if (hourCount >= MCP_LIMITS.HOURLY_CALLS) return { ok: false, reason: 'hourly_limit' };
  if (dayCount >= MCP_LIMITS.DAILY_CALLS) return { ok: false, reason: 'daily_limit' };
  records.push({ ts: now });
  callLog.set(keyId, records);
  return { ok: true, reservationId: randomInt(1, 2 ** 31 - 1) };
}

export async function finalizeMcpCall(
  _reservationId: number,
  _status: 'ok' | 'error',
  _errorCode?: string,
): Promise<void> {
  // No-op in the stub. In production, mark the reservation closed and log
  // the outcome for billing / analytics.
}

export async function logRejectedCall(
  _keyId: string,
  _tool: string,
  _inputChars: number,
  _errorCode: string,
): Promise<void> {
  // No-op in the stub.
}
