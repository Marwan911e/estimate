# Database engineering

Decision: PostgreSQL with Spring Data JPA, see [TDR-002](../decisions/technical/TDR-002-database-selection.md).
Not implemented yet.

## Questions to think about before choosing

- What are our data relationships?
- Do we need transactions?
- What consistency guarantees do we need?
- How will the data be queried?

Normalization, indexing, migrations and JPA pitfalls (N+1 queries, lazy loading) will be
documented here when the first entities are built.
