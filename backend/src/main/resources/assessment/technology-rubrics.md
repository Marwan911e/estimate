<!--
Starting rubrics per technology (TDR-006, backlog S20). DRAFT written by the AI assistant on the team's
request: the team should review them. The heading is the exact catalog name; the three bullets say what
answers at each band look like. They are added to the generic level list in default-rubric.md and are
shown to the evaluator only, never to the candidate or the interviewer.
A template that was edited by hand in the database is never overwritten by this file.
-->

## Java
- Junior: classes, interfaces, primitives vs objects, String immutability, collections (List, Map, Set), exceptions, basic OOP.
- Mid-level: equals/hashCode contract, generics and wildcards, streams and Optional, checked vs unchecked exceptions, memory model basics, garbage collection, try-with-resources, records and enums.
- Senior: JVM internals and tuning, memory visibility and the Java Memory Model, concurrency utilities and their pitfalls, API and class design trade-offs, performance diagnosis, backward compatibility.

## Spring Boot
- Junior: what dependency injection is, controllers, services and repositories, application.properties, starters, basic REST endpoints.
- Mid-level: bean scopes and lifecycle, @Transactional rules and pitfalls, Spring Data JPA basics, validation, exception handling, Spring Security basics, profiles and testing slices.
- Senior: auto-configuration and its conditions, transaction propagation and proxy limits (self-invocation), N+1 and lazy loading, security architecture, observability, startup and performance tuning, modular design.

## SQL
- Junior: SELECT with WHERE, ORDER BY and GROUP BY, joins (INNER vs LEFT), primary and foreign keys, INSERT/UPDATE/DELETE.
- Mid-level: aggregates with HAVING, subqueries and CTEs, indexes and when they help, normalization, transactions and ACID, NULL behaviour, window functions.
- Senior: query plans and index design, isolation levels and anomalies, locking and deadlocks, schema migration strategy, partitioning and denormalization trade-offs, performance diagnosis.

## REST APIs
- Junior: HTTP methods and status codes, resources and URLs, JSON, request vs response, what stateless means.
- Mid-level: idempotency and safe methods, pagination, filtering and versioning, error format, authentication (tokens, sessions), caching headers, validation.
- Senior: API evolution and breaking changes, rate limiting, idempotency keys, consistency in distributed calls, HATEOAS trade-offs, security (CSRF, CORS, authz), contract testing.

## Python
- Junior: basic types, lists, dicts, loops, functions, modules, exceptions, virtual environments.
- Mid-level: comprehensions and generators, decorators, context managers, classes and dunder methods, mutable default arguments, typing, testing with pytest, packaging.
- Senior: the GIL and concurrency options (threads, asyncio, multiprocessing), memory and performance profiling, metaclasses and descriptors, API design, dependency and packaging strategy.

## Node.js
- Junior: modules, npm, callbacks and promises, a simple HTTP server, JSON, environment variables.
- Mid-level: the event loop and why blocking it hurts, async/await error handling, streams, middleware (Express), file and process APIs, testing.
- Senior: event loop phases and libuv, worker threads and clustering, backpressure, memory leaks and profiling, security hardening, scaling and graceful shutdown.

## C#
- Junior: classes, value vs reference types, properties, collections, exceptions, basic LINQ.
- Mid-level: async/await and Task, LINQ deferred execution, IDisposable and using, generics and delegates/events, nullable reference types, dependency injection in ASP.NET Core.
- Senior: garbage collector and allocations, Span and performance work, async pitfalls (deadlocks, context capture), architecture and design trade-offs, concurrency primitives.

## Go
- Junior: types, slices and maps, functions and multiple returns, structs and methods, error values, packages.
- Mid-level: interfaces (implicit satisfaction), goroutines and channels, defer, context cancellation, error wrapping, testing and table-driven tests.
- Senior: the scheduler and memory model, race conditions and sync primitives, escape analysis and profiling, API design with interfaces, graceful shutdown and leaks.

## Kotlin
- Junior: val vs var, null safety, data classes, functions and lambdas, collections, when expressions.
- Mid-level: extension functions, sealed classes, scope functions, coroutines basics, delegation, interop with Java.
- Senior: coroutine structured concurrency, Flow and cancellation, inline and reified generics, DSL design, performance and bytecode implications, multiplatform trade-offs.

## PHP
- Junior: syntax and arrays, functions, forms and superglobals, sessions, basic OOP, includes.
- Mid-level: namespaces and Composer autoloading, PDO and prepared statements, type declarations, exceptions, PSR standards, a framework such as Laravel or Symfony.
- Senior: security (injection, XSS, session fixation), opcache and performance, dependency injection and architecture, testing strategy, deployment and upgrade paths.

## Rust
- Junior: variables and mutability, ownership and borrowing basics, structs and enums, Option and Result, cargo.
- Mid-level: lifetimes, traits and generics, pattern matching, error handling with ?, iterators, smart pointers (Box, Rc), testing.
- Senior: trait objects vs generics, Send/Sync and fearless concurrency, async runtimes, unsafe and its contracts, zero-cost abstractions, performance and API design.

## C++
- Junior: types, pointers and references, classes, functions, the standard library containers, header files.
- Mid-level: RAII and smart pointers, move semantics, templates, const correctness, STL algorithms, exception safety, undefined behaviour basics.
- Senior: object lifetime and memory model, template metaprogramming, concurrency and atomics, performance and cache effects, ABI and build concerns, modern C++ design.

## PostgreSQL
- Junior: creating tables and data types, basic queries, primary keys, psql basics, users.
- Mid-level: index types (B-tree, GIN), EXPLAIN, constraints, transactions, JSONB, views and functions, backups.
- Senior: MVCC, vacuum and bloat, query planner tuning, replication and failover, locking and isolation, partitioning, connection pooling and capacity.

## MongoDB
- Junior: documents and collections, CRUD, basic queries, _id.
- Mid-level: schema design (embedding vs referencing), indexes, aggregation pipeline, transactions, validation.
- Senior: sharding and shard keys, replica sets and write concerns, consistency trade-offs, index and query performance, data modelling for scale.

## GraphQL
- Junior: schema, queries vs mutations, types, how it differs from REST.
- Mid-level: resolvers, the N+1 problem and batching, input types, error handling, pagination, authentication in resolvers.
- Senior: schema evolution, query cost and depth limiting, caching, federation, subscriptions, security and observability.

## Kafka
- Junior: topics, producers and consumers, messages and offsets, why use a message queue.
- Mid-level: partitions and ordering, consumer groups, delivery guarantees, retention, serialization and schemas.
- Senior: exactly-once semantics, rebalancing, replication and ISR, backpressure and lag, partition design, failure and recovery scenarios.

## Microservices
- Junior: what a service is, monolith vs microservices, REST/messaging between services, independent deployment.
- Mid-level: service boundaries, API gateway, service discovery, resilience (timeouts, retries, circuit breaker), data per service, containerization.
- Senior: distributed transactions and sagas, eventual consistency, observability (tracing), versioning and contracts, when not to use microservices, organisational trade-offs.

## Security
- Junior: HTTPS, password hashing vs encryption, SQL injection and XSS basics, least privilege.
- Mid-level: OWASP Top 10, authentication vs authorization, sessions vs tokens, CSRF and CORS, secret management, input validation.
- Senior: threat modelling, secure design of auth flows, cryptography use and misuse, supply-chain and dependency risk, incident response, defence in depth.

## JavaScript
- Junior: variables (let/const), functions, arrays and objects, DOM basics, == vs ===, callbacks.
- Mid-level: closures, this binding, prototypes and classes, promises and async/await, the event loop, modules, destructuring and spread.
- Senior: event loop and microtasks in detail, memory leaks and performance, module systems and bundling, design of async flows, security (XSS, prototype pollution), language semantics edge cases.

## TypeScript
- Junior: basic types, interfaces, optional and union types, compiling, any vs unknown.
- Mid-level: generics, narrowing and type guards, utility types (Partial, Pick), enums vs unions, strict mode, typing async code.
- Senior: conditional and mapped types, type-level design, variance, declaration files, monorepo and build configuration, balancing type safety with usability.

## React
- Junior: components and props, JSX, state with useState, lists and keys, event handling, conditional rendering.
- Mid-level: useEffect and its dependencies, controlled forms, lifting state, context, custom hooks, memoization (useMemo, useCallback, memo), testing components.
- Senior: reconciliation and rendering behaviour, avoiding unnecessary renders, concurrent features and Suspense, state architecture, performance profiling, server rendering trade-offs.

## HTML & CSS
- Junior: semantic tags, forms, the box model, selectors, colours and fonts, basic layout.
- Mid-level: flexbox and grid, specificity and cascade, responsive design and media queries, positioning, accessibility basics, CSS variables.
- Senior: layout performance and rendering, scalable CSS architecture, advanced accessibility, animations and compositing, cross-browser strategy, design systems.

## Angular
- Junior: components and templates, modules, data binding, services, directives such as ngIf and ngFor.
- Mid-level: dependency injection, RxJS observables basics, routing and guards, reactive forms, change detection basics, HTTP client and interceptors.
- Senior: change detection strategies and performance, RxJS operator design and leaks, state management, standalone/signals architecture, lazy loading and bundle size, testing strategy.

## Vue
- Junior: templates and directives, reactive data, components and props, events, computed values.
- Mid-level: the Composition API, watchers vs computed, Vue Router, state management (Pinia), slots and provide/inject, lifecycle hooks.
- Senior: reactivity system internals, performance and rendering optimization, component architecture, SSR, testing, migration strategy.

## Next.js
- Junior: pages and file-based routing, linking, how it relates to React, static files.
- Mid-level: server vs client rendering, data fetching approaches, API routes, layouts, image and font optimization, environment variables.
- Senior: rendering strategies (SSG, SSR, ISR) and caching, server components and their boundaries, performance and Core Web Vitals, deployment and edge, security.

## Accessibility
- Junior: alt text, semantic HTML, keyboard navigation, colour contrast.
- Mid-level: ARIA roles and when not to use them, focus management, form labels and errors, screen readers, WCAG levels.
- Senior: accessible component design systems, dynamic content and live regions, testing with assistive technology, legal and process aspects, auditing and remediation strategy.

## Docker
- Junior: images vs containers, running and stopping containers, Dockerfile basics, port mapping, volumes.
- Mid-level: layers and build cache, multi-stage builds, docker compose, networking between containers, environment configuration, image size.
- Senior: container security (non-root, secrets, scanning), runtime isolation (namespaces, cgroups), registry and CI strategy, debugging production containers, resource limits.

## Git
- Junior: commit, branch, merge, push and pull, .gitignore, resolving a simple conflict.
- Mid-level: rebase vs merge, stash, cherry-pick, reset vs revert, pull requests and review flow, tags.
- Senior: branching strategies, history rewriting risks, reflog recovery, bisect, monorepo and large-repo practices, hooks and workflow automation.

## CI/CD
- Junior: what continuous integration is, running tests on push, build artifacts, deployment as a step.
- Mid-level: pipeline stages and caching, environments and promotion, secrets in pipelines, deployment strategies (blue/green, canary), test automation placement.
- Senior: pipeline design for speed and reliability, release and rollback strategy, supply-chain security, infrastructure as code in pipelines, measuring delivery (DORA), flaky test management.

## Linux
- Junior: file system layout, basic commands (ls, cd, grep), permissions, processes, package managers.
- Mid-level: shell scripting, pipes and redirection, users and groups, systemd services, cron, logs, ssh.
- Senior: process and memory management, networking and firewall tools, performance troubleshooting (top, strace, iostat), kernel and security hardening, automation at scale.

## Kubernetes
- Junior: pods, deployments and services, kubectl basics, why orchestration.
- Mid-level: ConfigMaps and Secrets, probes, resource requests and limits, ingress, rolling updates, namespaces, persistent volumes.
- Senior: scheduling and autoscaling, networking and policies, RBAC and security, operators and CRDs, cluster upgrades and failure scenarios, observability and cost.

## AWS
- Junior: core services (EC2, S3, RDS), regions and availability zones, IAM users, shared responsibility.
- Mid-level: VPC and security groups, IAM roles and policies, load balancers and auto scaling, managed databases, monitoring (CloudWatch), cost basics.
- Senior: multi-AZ and disaster recovery design, least-privilege IAM at scale, networking and hybrid design, cost optimisation, well-architected trade-offs, event-driven and serverless design.

## Azure
- Junior: core services (VMs, storage, App Service), resource groups and subscriptions, Azure Active Directory basics.
- Mid-level: networking (VNets, NSGs), identity and RBAC, managed databases, monitoring, deployment with pipelines or ARM/Bicep.
- Senior: landing zone and governance, high availability and DR, security posture and policy, cost management, hybrid and integration design.

## Terraform
- Junior: what infrastructure as code is, providers and resources, plan and apply, variables.
- Mid-level: state and remote backends, modules, data sources, workspaces/environments, lifecycle rules, drift.
- Senior: state management at scale and locking, module and repository design, safe refactoring and imports, testing and policy as code, multi-account strategies.

## Networking
- Junior: IP addresses and subnets, DNS, HTTP vs HTTPS, TCP vs UDP, ports.
- Mid-level: the TCP handshake, routing and NAT, load balancing, TLS basics, firewalls, troubleshooting with ping/curl/dig.
- Senior: TCP behaviour (congestion, retransmission), TLS and certificates in depth, CDN and caching, network design and segmentation, latency and packet-level debugging.

## Android
- Junior: activities and layouts, intents, basic UI components, the manifest, running on an emulator.
- Mid-level: activity and fragment lifecycle, ViewModel and LiveData/Flow, Room, permissions, background work (WorkManager), Jetpack Compose basics.
- Senior: architecture and modularization, memory and performance, process death and state restoration, threading and coroutines, testing and release strategy.

## iOS
- Junior: Swift basics, views and view controllers, optionals, Xcode, simple UI.
- Mid-level: SwiftUI or UIKit lifecycle, ARC and retain cycles, Codable and networking, Core Data, async/await, delegation.
- Senior: memory and performance profiling, concurrency (actors), app architecture, modularization, App Store and release process, accessibility and testing.

## Flutter
- Junior: widgets, stateless vs stateful, layouts, Dart basics, hot reload.
- Mid-level: state management approaches, navigation, async with Future and Stream, platform channels, packages, testing widgets.
- Senior: the rendering pipeline and performance, architecture and state at scale, isolates, platform integration, build and release, accessibility.

## OOP
- Junior: classes and objects, encapsulation, inheritance, polymorphism, abstraction.
- Mid-level: composition over inheritance, interfaces vs abstract classes, SOLID principles, coupling and cohesion, immutability, common pitfalls (deep hierarchies).
- Senior: design trade-offs and when OOP is not the answer, Liskov and contracts, API and domain modelling, evolving class designs without breaking users, comparison with functional approaches.

## Data structures
- Junior: arrays, linked lists, stacks and queues, hash maps, basic Big-O.
- Mid-level: trees and BSTs, heaps, graphs and representations, hash collisions, choosing a structure for a problem, amortized cost.
- Senior: balanced trees and B-trees, tries and union-find, cache behaviour, concurrent data structures, space/time trade-offs in production systems.

## Algorithms
- Junior: linear and binary search, simple sorting, Big-O, recursion basics.
- Mid-level: divide and conquer, dynamic programming basics, graph traversal (BFS/DFS), two-pointer and sliding window, shortest paths, complexity analysis.
- Senior: advanced DP and greedy proofs, graph algorithms at scale, approximation and trade-offs, amortized analysis, choosing algorithms under real constraints.

## Testing
- Junior: what a unit test is, assertions, test naming, running tests, why tests matter.
- Mid-level: mocks and stubs, test pyramid, arrange-act-assert, testing edge cases, integration tests, TDD cycle, flaky tests.
- Senior: test strategy and cost, contract and end-to-end testing, test design for legacy code, mutation testing, test infrastructure and CI speed, testability as a design driver.

## Design patterns
- Junior: what a pattern is, Singleton, Factory, Observer, a simple example of each.
- Mid-level: Strategy, Decorator, Adapter, Builder, when a pattern helps and when it is overkill, relation to SOLID.
- Senior: pattern trade-offs and anti-patterns, architectural patterns (CQRS, event sourcing, hexagonal), applying patterns to evolving systems, criticism and alternatives.

## System design
- Junior: client-server model, databases and caching at a basic level, what a load balancer does.
- Mid-level: horizontal vs vertical scaling, caching strategies, SQL vs NoSQL choice, message queues, API design, basic availability.
- Senior: capacity estimation, CAP and consistency trade-offs, sharding and replication, failure modes and graceful degradation, observability, cost and evolution of the design.

## Clean code
- Junior: meaningful names, small functions, comments vs self-explaining code, formatting.
- Mid-level: single responsibility, duplication (DRY) and its limits, refactoring safely with tests, code smells, readable error handling.
- Senior: design for change, deleting code, balancing abstraction with simplicity, team conventions and review culture, refactoring legacy systems incrementally.

## Concurrency
- Junior: threads and processes, race conditions, why shared state is risky, basic locks.
- Mid-level: mutexes and deadlock, thread pools, atomic operations, producer-consumer, async vs threads, thread-safe collections.
- Senior: memory models and visibility, lock-free design, deadlock/livelock diagnosis, backpressure and scheduling, designing for contention, testing concurrent code.
