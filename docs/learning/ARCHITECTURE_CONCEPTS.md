# Architecture concepts

## Monolith vs modular monolith vs microservices

**What it is.** A *monolith* is one deployable application. A *modular monolith* is still one
deployable but split internally into feature modules with clear boundaries. *Microservices*
are separate deployables that talk over the network, each owning its own data.

**Why it matters here.** We chose a monolith ([TDR-001](../decisions/technical/TDR-001-architecture-style.md)).
With five developers and one product, microservices would add network failures, distributed
data and deployment work without solving a problem we have.

**When it would be different.** Separate teams needing to deploy independently, or one part of
the system needing very different scaling. Usually the first step is a modular monolith, not
microservices.

**Think about it.** If `estimate` later needed a reporting feature that is slow and CPU-heavy,
would you split it into a service? What simpler options exist first?

## Layered architecture

**What it is.** Code is organised by responsibility: presentation (controllers) → business
logic (services) → data access (repositories). Each layer only calls the one below it.

**Why it matters here.** It is our backend structure ([TDR-001](../decisions/technical/TDR-001-architecture-style.md)).
It keeps HTTP details out of business logic and lets us test services without a web server.

**Trade-off.** Organising by layer groups classes by technical role. As features grow, a single
feature is spread over many packages. *Package by feature* fixes that.

**When it would be different.** Many features → package by feature. Complex domain rules →
hexagonal/clean architecture.
