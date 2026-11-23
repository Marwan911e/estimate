Team Beta Project – **esti*mate***

**Team Members:**
|      Name      |   Surname   | Matr.N. |
| -------------- | ----------- | ------- |
| Illia          | Parkhomenko | 7219649 |
| Nasim          | Abhari      | 7226039 |
| Oluwatimilehin | Ogunme      | 7226705 |
| Marwan         | Ahmed       | 7226233 |
| Anastasiia     | Shovkova    | 7219229 |

**Confluence with artifacts:**
https://scrumproj.atlassian.net/wiki/x/rwDb

## Project structure

```
backend/    Spring Boot 3 (Java 21) REST API
  src/main/java/com/idse/beta/
    config/       web/security configuration (CORS, ...)
    controller/   REST endpoints
    service/      business logic
    repository/   data access
    model/        domain classes
    dto/          request/response objects
frontend/   React + Vite app
  src/
    api/          calls to the backend
    components/   reusable UI pieces
    pages/        one component per screen
    hooks/        custom React hooks
```

## Requirements

- JDK 21 (make sure `JAVA_HOME` points to it)
- Maven 3.9+
- Node.js 20+ and npm

## Running locally

Backend (http://localhost:8080):

```
cd backend
mvn spring-boot:run
```

If port 8080 is taken, use `mvn spring-boot:run "-Dspring-boot.run.arguments=--server.port=8081"`
and set `VITE_API_URL=http://localhost:8081` in `frontend/.env`.

Frontend (http://localhost:5173):

```
cd frontend
npm install
npm run dev
```

## Tests

```
cd backend && mvn verify
cd frontend && npm run lint && npm run build
```
