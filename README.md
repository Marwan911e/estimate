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

**Run with Docker:**
```bash
docker compose up -d --build   # app on http://localhost:8080
PORT=3000 docker compose up -d --build   # other port
docker compose down            # stop
```
The frontend container (nginx) serves the React app and forwards `/api/*` to the Spring Boot backend.

**Run without Docker:** backend `cd java-project && mvn spring-boot:run` (port 8080), frontend `cd frontend && npm install && npm run dev` (Vite forwards `/api` to the backend).

**CI:** every push and merge request runs frontend lint, tests and build, and backend `mvn verify` (compile, JUnit tests, package).
