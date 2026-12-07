// Scripted questions for the demo build. In the real app the AI interviewer writes each question.
const choice = (topic, difficulty, text, options, correct, learn) => ({
  topic, difficulty, text, options, correct, learn, sample: options[correct], keywords: [],
})
const written = (topic, difficulty, text, keywords, sample, learn) => ({ topic, difficulty, text, keywords, sample, learn })

export const QUESTIONS = {
  Java: [
    choice('collections', 'Junior', 'Which collection keeps insertion order and allows duplicates?', ['HashSet', 'ArrayList', 'TreeMap', 'HashMap'], 1, 'Review the guarantees of List, Set and Map.'),
    written('equality', 'Mid-level', 'You override equals() in a class used as a HashMap key. What else must you do, and why?', ['hashcode', 'bucket', 'contract', 'same hash'], 'Override hashCode(): equal objects must return the same hash, or the map looks in the wrong bucket.', 'Study the equals/hashCode contract.'),
    choice('exceptions', 'Junior', 'Which of these is an unchecked exception?', ['IOException', 'SQLException', 'IllegalStateException', 'InterruptedException'], 2, 'Compare checked and unchecked exceptions.'),
    written('concurrency', 'Senior', 'Two threads increment a shared int. What can go wrong and how do you fix it?', ['race', 'atomic', 'synchronized', 'lock', 'visibility'], 'count++ is not atomic, so updates are lost in a race. Use AtomicInteger or a lock.', 'Practise race conditions and java.util.concurrent.'),
    written('streams', 'Mid-level', 'When would you choose a plain loop over a stream?', ['readab', 'debug', 'exception', 'performance', 'break', 'state'], 'When the loop is easier to read or debug, needs early exit with state, or handles checked exceptions.', 'Learn where streams help and where they hurt.'),
  ],
  SQL: [
    choice('joins', 'Junior', 'Which join returns every row of the left table, even without a match?', ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'], 1, 'Draw the result of each join type on two small tables.'),
    written('indexes', 'Mid-level', 'A query filtering on email is slow. What do you check first?', ['index', 'explain', 'plan', 'scan'], 'Read the query plan with EXPLAIN; if it scans the table, add an index on email.', 'Learn to read an execution plan.'),
    choice('grouping', 'Junior', 'Which clause filters groups after aggregation?', ['WHERE', 'ORDER BY', 'HAVING', 'LIMIT'], 2, 'Review the logical order of a SELECT.'),
    written('transactions', 'Senior', 'Why is a transaction needed when moving money between two accounts?', ['atomic', 'rollback', 'consisten', 'isolation', 'both'], 'Both updates must commit together or roll back, and others must not see the half-done state.', 'Study ACID and isolation levels.'),
    written('modelling', 'Mid-level', 'How do you model a many-to-many relationship between students and courses?', ['join table', 'junction', 'foreign key', 'composite'], 'A junction table with a foreign key to each side and a composite primary key.', 'Practise relational modelling.'),
  ],
  React: [
    choice('state', 'Junior', 'What makes a component re-render?', ['Changing a local variable', 'Calling a state setter with a new value', 'Editing a ref', 'Writing to localStorage'], 1, 'Review how state drives rendering.'),
    written('keys', 'Mid-level', 'Why should list items have a stable key, not the array index?', ['identity', 'reorder', 'state', 'reconcil', 'insert'], 'Keys give items identity during reconciliation; with indexes, state sticks to the wrong row after reordering.', 'Learn how reconciliation uses keys.'),
    choice('effects', 'Mid-level', 'An effect with an empty dependency array runs:', ['On every render', 'After the first mount', 'Before rendering', 'Only on unmount'], 1, 'Study the effect lifecycle and cleanup.'),
    written('performance', 'Senior', 'A large list lags while typing in a filter box. What do you try?', ['memo', 'virtual', 'defer', 'debounce', 'transition', 'profil'], 'Profile first, then defer or debounce the filter, memoise rows, or virtualise the list.', 'Practise profiling React apps.'),
    written('data flow', 'Mid-level', 'Two sibling components need the same value. Where does it live?', ['parent', 'lift', 'context', 'store'], 'Lift it to the closest common parent, or use context if many levels need it.', 'Review lifting state and context.'),
  ],
  Docker: [
    choice('images', 'Junior', 'What is the difference between an image and a container?', ['They are the same', 'A container is a running instance of an image', 'An image runs inside a container registry', 'A container is a compressed image'], 1, 'Review images, layers and containers.'),
    written('layers', 'Mid-level', 'Why copy package.json and install before copying the rest of the source?', ['cache', 'layer', 'rebuild', 'depend'], 'Layer caching: dependencies are reinstalled only when package.json changes.', 'Learn how the build cache works.'),
    choice('volumes', 'Junior', 'Where should a database in a container keep its data?', ['In the container filesystem', 'In a volume', 'In the image', 'In an environment variable'], 1, 'Practise volumes and bind mounts.'),
    written('image size', 'Mid-level', 'How would you make a Java service image smaller and safer?', ['multi-stage', 'multistage', 'jre', 'non-root', 'alpine', 'distroless'], 'A multi-stage build that ships only the JRE and the jar, running as a non-root user.', 'Build a multi-stage Dockerfile.'),
    written('networking', 'Senior', 'In Compose, how does the backend reach the database, and why not localhost?', ['service name', 'network', 'dns', 'own'], 'By the service name on the Compose network; localhost means the backend container itself.', 'Study Docker networking.'),
  ],
  'Spring Boot': [
    choice('dependency injection', 'Junior', 'What is the recommended way to inject a required dependency into a Spring bean?', ['Field injection', 'Constructor injection', 'A static setter', 'Calling new inside the bean'], 1, 'Review constructor injection and bean wiring.'),
    written('transactions', 'Mid-level', 'You call a @Transactional method from another method of the same class and no transaction starts. Why?', ['proxy', 'self', 'aop', 'bypass'], 'Spring applies @Transactional through a proxy; a call inside the same object bypasses it.', 'Study how Spring proxies work.'),
    choice('web layer', 'Junior', 'Which annotation makes a class return response bodies from its request handlers?', ['@Service', '@Repository', '@RestController', '@Configuration'], 2, 'Review the stereotype annotations.'),
    written('data access', 'Senior', 'A list endpoint runs one query per row. What is this and how do you fix it?', ['n+1', 'n + 1', 'join fetch', 'entity graph', 'lazy', 'batch'], 'The N+1 problem from lazy loading; fetch the relation with a join fetch or an entity graph.', 'Learn to spot N+1 queries.'),
    written('configuration', 'Mid-level', 'How do you keep a database password out of the repository?', ['environment', 'variable', 'secret', 'vault', '.env', 'profile'], 'Read it from an environment variable or a secret store, and never commit the value.', 'Study externalised configuration.'),
  ],
  'REST APIs': [
    choice('status codes', 'Junior', 'Which status code fits a successful request that created a resource?', ['200', '201', '204', '302'], 1, 'Review the common status codes.'),
    written('idempotency', 'Mid-level', 'What does it mean that PUT is idempotent, and why does it matter for retries?', ['same', 'repeat', 'retry', 'twice', 'once'], 'Repeating the request leaves the same state, so a client can safely retry after a timeout.', 'Study idempotent methods and idempotency keys.'),
    choice('errors', 'Junior', 'A logged-in user asks for a resource they may not access. Which status code?', ['401', '403', '409', '500'], 1, 'Compare authentication and authorisation errors.'),
    written('pagination', 'Mid-level', 'An endpoint returns 100,000 records. What do you change?', ['paginat', 'page', 'cursor', 'limit', 'filter'], 'Paginate with a limit and a cursor, and let clients filter.', 'Practise pagination designs.'),
    written('security', 'Senior', 'A client sends someone else’s id in the URL. How must the server react?', ['owner', 'authori', 'check', '403', '404', 'permission'], 'Check ownership on the server for every request and refuse otherwise.', 'Study broken object level authorisation.'),
  ],
}

export const fallbackQuestions = (technology) => [
  written('fundamentals', 'Junior', `What problem does ${technology} solve, in your own words?`, ['because', 'allow', 'help', 'without'], `Name the problem, who has it, and what ${technology} does about it.`, `Revisit the fundamentals of ${technology}.`),
  written('experience', 'Mid-level', `Describe something you built or ran with ${technology}.`, ['built', 'used', 'project', 'we ', 'i '], 'A concrete project, your part in it, and one decision you made.', `Build a small project with ${technology}.`),
  written('trade-offs', 'Senior', `When would you NOT use ${technology}?`, ['when', 'instead', 'overhead', 'cost', 'simpler'], 'A case where its cost outweighs its benefit, and the alternative.', `Compare ${technology} with its alternatives.`),
  written('debugging', 'Mid-level', `A ${technology} setup that worked yesterday fails today. What do you do first?`, ['log', 'change', 'reproduce', 'version', 'error'], 'Read the error and logs, reproduce it, and check what changed.', 'Practise structured debugging.'),
]
