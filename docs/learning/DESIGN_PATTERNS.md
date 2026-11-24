# Design patterns and principles

## Dependency injection

**What it is.** Classes receive the objects they depend on (e.g. a service gets its repository)
instead of creating them. Spring creates the objects ("beans") and passes them in through the
constructor.

**Why it matters here.** Services can be tested with fake repositories, and implementations can
be swapped without changing callers. Prefer constructor injection over `@Autowired` fields.

## Single responsibility (the S in SOLID)

Each class has one reason to change. That is why `App.java` only starts the app, and the
endpoint moved to `HelloController` and CORS to `WebConfig` ([TDR-001](../decisions/technical/TDR-001-architecture-style.md)).

## Not yet introduced

Other patterns are added when the code uses them.
