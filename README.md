# Sift Math and Entropy

A standalone web application for exact number-base conversion, user-led exploration of mathematical claims, and access to a documented quantum random-number provider.

## Features

- Exact conversions among bases 2, 10, 12, and 60, including arbitrary-precision integers and rational values.
- Inspectable conversion steps, round-trip verification, and repeating-fraction notation.
- A private Paradox Lab: the user's original wording, clarifications, assumptions, and interpretations remain in browser memory. Users can test exact numeric relationships without treating results as theological conclusions.
- A server-side QRNG integration with the Laboratory for Digitalisation (LfD), including provenance validation, a live connectivity probe, and no pseudorandom fallback.
- A Security Sandbox with directed access-graph analysis for routes, critical edges, and minimal vertex blockers, plus an inert text preview and live API/provider status.
- An Express/PostgreSQL API for account and verification workflows, alongside the standalone mathematical interface.

## Run locally

The math converter can run without the API:

```sh
npm ci
npm run dev
```

For the API, QRNG, and complete containerized stack:

1. Copy `.env.example` to `.env` and set a unique `SESSION_SECRET`. Set the database password and connection URL consistently. Keep `.env` private.
2. Follow [DEPLOYMENT.md](./DEPLOYMENT.md) to start PostgreSQL, apply migrations, and launch the services.
3. Open `http://localhost:8080`. The LfD endpoint is configured by default; live connectivity is verified when you request entropy.

## Verify

```sh
npm ci
npm test
npm run typecheck
npm run lint
npm run build
npm audit --audit-level=high

npm --prefix server ci
npm --prefix server test
npm --prefix server run test:migrations
npm --prefix server audit --audit-level=high
```

The migration test requires a disposable PostgreSQL database through `TEST_DATABASE_URL`. The live QRNG integration test makes a small request to LfD and requires network access. Set `RUN_LFD_QRNG_INTEGRATION=1` to enable it:

```sh
RUN_LFD_QRNG_INTEGRATION=1 npm --prefix server run test:qrng:integration
```

See [TEST_REPORT.md](./TEST_REPORT.md) for the verification record and test coverage.

## Release gates

| Gate | Required result | Current status |
|---|---|---|
| Mathematical correctness | All conversions and exact arithmetic tests pass | Passed locally; rerun against the release candidate |
| QRNG verification | A real provider request succeeds from staging | Direct live request passed from the development environment; staging verification is pending |
| Security | Independent review, access controls, backups, and recovery pass | Review and production backup/recovery verification are the remaining release activities |
| Production | HTTPS deployment, monitoring, database, and rollback are verified | Deployment verification is the next release milestone |

Keep the migration branch separate until its changes, including file deletions, have been reviewed. Deploy to staging and verify the live QRNG there; merge to `main` only after all four gates pass. See [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md) for the remaining release blockers.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — application boundaries and data flow
- [MATHEMATICAL_ENGINE.md](./MATHEMATICAL_ENGINE.md) — exact arithmetic and conversion behavior
- [BASE_REPRESENTATION.md](./BASE_REPRESENTATION.md) — digit alphabets and syntax
- [PARADOX_LAB.md](./PARADOX_LAB.md) — user-led workflow and mathematical boundaries
- [QRNG_INTEGRATION.md](./QRNG_INTEGRATION.md) — provider protocol, provenance, and limitations
- [SECURITY.md](./SECURITY.md) — security controls and remaining risks
- [MATHEMATICAL_SECURITY_MAPPING.md](./MATHEMATICAL_SECURITY_MAPPING.md) — graph-analysis definitions, HAMPATH research status, and security boundaries
- [DEPLOYMENT.md](./DEPLOYMENT.md) — local/container deployment and operations
- [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md) — release blockers and status
- [TEST_REPORT.md](./TEST_REPORT.md) — automated checks and unverified integrations

Release qualification covers deployment-specific security configuration and live-environment verification.
