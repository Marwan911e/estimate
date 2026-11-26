# Backend engineering

## Spring Boot layers in this project

| Package | Responsibility | Example |
| ------- | -------------- | ------- |
| `controller/` | HTTP: map URLs to methods, read request, return response | `HelloController` |
| `service/` | Business logic and rules, transactions | (empty) |
| `repository/` | Database access (Spring Data interfaces) | (empty) |
| `model/` | Domain / persistence classes | (empty) |
| `dto/` | Shapes of request and response bodies | (empty) |
| `config/` | Framework setup: CORS, security, beans | `WebConfig` |

**Request flow (once filled in):** HTTP request → `Controller` (validates input, converts DTO)
→ `Service` (business rules) → `Repository` (SQL) → back up, and the controller returns a DTO as JSON.

Related: [TDR-001](../decisions/technical/TDR-001-architecture-style.md).

## DTOs vs entities

**What it is.** A DTO (data transfer object) is a class that describes exactly what the API
sends or receives. An entity describes how data is stored.

**Why it matters.** Returning entities directly leaks internal fields (e.g. password hashes),
couples the API to the database schema, and can trigger lazy-loading errors in JPA.

## REST basics

- Resources are nouns, plural: `/api/estimates`, `/api/estimates/{id}`.
- Methods carry the action: GET reads, POST creates, PUT/PATCH updates, DELETE removes.
- Status codes carry the outcome: 200 OK, 201 Created, 400 Bad Request, 404 Not Found, 500 error.

Related: [TDR-004](../decisions/technical/TDR-004-api-design.md).

## Same-origin and CORS

**What it is.** Browsers block JavaScript from reading responses from another *origin*
(scheme + host + port) unless that server allows it with CORS headers.

**Why it matters here.** `localhost:5173` (Vite) and `localhost:8080` (Spring) are different
origins. We avoid the problem by proxying `/api` so the browser sees one origin
([TDR-004](../decisions/technical/TDR-004-api-design.md)). `WebConfig` keeps CORS for `localhost:5173`
only as a fallback.

**Common misconception.** CORS is not a security feature for the server. It stops the browser
from reading responses, but any non-browser client (curl, a script) can still call the API.
Real protection comes from authentication and authorization.
