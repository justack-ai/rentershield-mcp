# rentershield-mcp

A reference implementation of the [Model Context Protocol](https://modelcontextprotocol.io) server behind [RenterShield](https://rentershield.justack.ai) — the lease-review and tenant-rights tool at [justack.ai](https://justack.ai).

The **live** MCP endpoint is at `https://rentershield.justack.ai/api/mcp/mcp`. It exposes two tools:

| Tool | Purpose | Rate-limited |
|------|---------|--------------|
| `list_jurisdictions` | List supported tenancy regimes (Ontario, BC, NYC, Texas, Generic) and their governing legislation | ✓ |
| `analyze_lease` | Analyze residential lease text for clauses that may conflict with applicable tenancy law; returns red flags with citations | ✓ |

This repository publishes the **route structure** — how the tools are declared, typed, auth-gated, and rate-limited. It intentionally **does not publish**:

- The production auth store (Supabase-backed API-key table)
- The production rate limiter (atomic stored procedures)
- The analyzer prompt and citation database

Those three pieces are the core IP and stay in the private RenterShield repo. Everything else is here, MPL-2.0, so you can lift the pattern into your own MCP server.

## What's in the repo

```
src/
  route.ts            ← the MCP handler (the canonical published piece)
  jurisdictions.ts    ← jurisdiction registry and types
  auth-stub.ts        ← in-memory auth + rate limit (replace for production)
  analyze-stub.ts     ← analyzer stub that throws — bring your own analyzer
```

## Adapting the pattern

1. **Auth.** Replace `src/auth-stub.ts` with a lookup against your own API-key store. The public contract is the four exports: `verifyMcpToken`, `reserveMcpCall`, `finalizeMcpCall`, `logRejectedCall`. Keep the signatures; swap the implementations.
2. **Analyzer.** Replace `src/analyze-stub.ts` with your own implementation. The output shape (`AnalyzeLeaseOutput`) is stable so MCP clients do not have to change when you swap analyzers.
3. **Route.** Drop `src/route.ts` into a Next.js App Router path like `app/api/mcp/[transport]/route.ts`. Adjust the `basePath` if you mount it elsewhere.
4. **Scopes.** The route enforces `analyze:lease` scope on every call. Customize `requiredScopes` for your tool set.

## Why publish it?

Because **access-to-justice MCP servers are a small, young field**, and the RenterShield route has already answered a bunch of production questions — rate-limit strategy, jurisdiction validation, auth shape, error conventions — that are otherwise hidden inside proprietary tools. Publishing the scaffolding under MPL-2.0 means anyone building a similar tool does not have to re-derive the pattern from scratch.

## Related

- [justack.ai](https://justack.ai) — the umbrella: open-source legal help tools
- [rentershield.justack.ai](https://rentershield.justack.ai) — the live tenant-tools product
- [Model Context Protocol](https://modelcontextprotocol.io) — the protocol spec
- [mcp-handler](https://www.npmjs.com/package/mcp-handler) — the library this server is built on

## License

[MPL-2.0](./LICENSE)
