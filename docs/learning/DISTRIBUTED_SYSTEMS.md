# Distributed systems

Not a focus yet: the system is one backend and one frontend ([TDR-001](../decisions/technical/TDR-001-architecture-style.md)).

## Already relevant: two containers

Even our small Docker setup is two processes talking over a network (nginx → backend). That means:

- The backend may be down or still starting while the frontend is up. The frontend must
  handle failed requests (`App.jsx` shows an error message).
- `depends_on` in `docker-compose.yml` only waits for the container to start, not for Spring
  Boot to be ready.

Message queues, eventual consistency and the CAP theorem will be added when the project needs them.
