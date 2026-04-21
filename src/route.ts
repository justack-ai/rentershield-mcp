// RenterShield MCP route — reference implementation.
//
// Drop this into a Next.js app under `app/api/mcp/[transport]/route.ts` and
// you have a public MCP endpoint exposing two tools:
//
//   - list_jurisdictions: enumerate supported regimes (free, rate-limited)
//   - analyze_lease: analyze a lease against tenancy law for a jurisdiction
//
// The route itself is the canonical published piece. The auth store, rate
// limiter, and analyzer are stubs you must replace for a production deploy.

import { z } from 'zod';
import { createMcpHandler, withMcpAuth } from 'mcp-handler';
import { analyzeLease } from './analyze-stub';
import { JURISDICTIONS, JURISDICTION_INFO, type Jurisdiction } from './jurisdictions';
import {
  verifyMcpToken,
  reserveMcpCall,
  finalizeMcpCall,
  logRejectedCall,
  MCP_LIMITS,
  type McpAuthExtra,
} from './auth-stub';

const handler = createMcpHandler(
  (server) => {
    server.tool(
      'list_jurisdictions',
      'List jurisdictions supported by analyze_lease, with their governing legislation and applicable unit types. Free (no model call, but counts against rate limit to prevent enumeration abuse).',
      {},
      async (_args, extra) => {
        const auth = extra?.authInfo?.extra as McpAuthExtra | undefined;
        if (!auth?.keyId) {
          return {
            isError: true,
            content: [{ type: 'text', text: 'Unauthorized' }],
          };
        }
        const reservation = await reserveMcpCall(auth.keyId, 'list_jurisdictions', 0);
        if (!reservation.ok) {
          return {
            isError: true,
            content: [{ type: 'text', text: `Rate limit: ${reservation.reason}` }],
          };
        }
        await finalizeMcpCall(reservation.reservationId, 'ok');
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                Object.entries(JURISDICTION_INFO).map(([id, info]) => ({
                  id,
                  ...info,
                })),
                null,
                2,
              ),
            },
          ],
        };
      },
    );

    server.tool(
      'analyze_lease',
      'Analyze a residential lease for clauses that may conflict with applicable tenancy law. Returns red flags with legal citations. Neutral, factual — not legal advice.',
      {
        text: z.string(),
        jurisdiction: z.string(),
        unitType: z.string().optional(),
      },
      async ({ text, jurisdiction, unitType }, extra) => {
        const auth = extra?.authInfo?.extra as McpAuthExtra | undefined;
        if (!auth?.keyId) {
          return {
            isError: true,
            content: [{ type: 'text', text: 'Unauthorized' }],
          };
        }
        const keyId = auth.keyId;
        const inputChars = typeof text === 'string' ? text.length : 0;

        if (!JURISDICTIONS.includes(jurisdiction as Jurisdiction)) {
          await logRejectedCall(keyId, 'analyze_lease', inputChars, 'bad_jurisdiction');
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: `jurisdiction must be one of: ${JURISDICTIONS.join(', ')}`,
              },
            ],
          };
        }

        if (inputChars < MCP_LIMITS.MIN_TEXT_CHARS) {
          await logRejectedCall(keyId, 'analyze_lease', inputChars, 'too_short');
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: `text must be at least ${MCP_LIMITS.MIN_TEXT_CHARS} characters`,
              },
            ],
          };
        }

        if (inputChars > MCP_LIMITS.MAX_TEXT_CHARS) {
          await logRejectedCall(keyId, 'analyze_lease', inputChars, 'too_long');
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: `text exceeds ${MCP_LIMITS.MAX_TEXT_CHARS} char limit`,
              },
            ],
          };
        }

        const reservation = await reserveMcpCall(keyId, 'analyze_lease', inputChars);
        if (!reservation.ok) {
          return {
            isError: true,
            content: [{ type: 'text', text: `Rate limit: ${reservation.reason}` }],
          };
        }

        try {
          const result = await analyzeLease({
            text,
            jurisdiction: jurisdiction as Jurisdiction,
            unitType,
          });
          await finalizeMcpCall(reservation.reservationId, 'ok');
          return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'unknown error';
          await finalizeMcpCall(reservation.reservationId, 'error', msg.slice(0, 200));
          return {
            isError: true,
            content: [{ type: 'text', text: `Analysis failed: ${msg}` }],
          };
        }
      },
    );
  },
  {},
  { basePath: '/api/mcp' },
);

const authHandler = withMcpAuth(handler, verifyMcpToken, {
  required: true,
  requiredScopes: ['analyze:lease'],
  resourceMetadataPath: '/.well-known/oauth-protected-resource',
});

export { authHandler as GET, authHandler as POST, authHandler as DELETE };
