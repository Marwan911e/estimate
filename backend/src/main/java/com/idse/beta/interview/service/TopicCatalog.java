package com.idse.beta.interview.service;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * The topics the interview can assess. A chosen topic must be in this list (by name or alias),
 * so the candidate cannot assess random words or smuggle text into the hidden prompt.
 * To add a topic, add one line here.
 */
public final class TopicCatalog {

    /** One topic. {@code featured} topics are shown as suggestions; all can be typed. */
    public record Topic(String name, String area, boolean featured, List<String> aliases) {
    }

    private static final List<Topic> TOPICS = List.of(
            // Backend
            topic("Java", "Backend", true),
            topic("Spring Boot", "Backend", true, "spring", "springboot", "spring framework"),
            topic("SQL", "Backend", true, "databases", "relational databases"),
            topic("REST APIs", "Backend", true, "rest", "rest api", "restful apis", "http apis"),
            topic("Python", "Backend", true),
            topic("Node.js", "Backend", false, "node", "nodejs"),
            topic("Express", "Backend", false, "express.js", "expressjs"),
            topic("NestJS", "Backend", false, "nest", "nest.js"),
            topic("Django", "Backend", false, "django rest framework", "drf"),
            topic("Flask", "Backend", false),
            topic("FastAPI", "Backend", false, "fast api"),
            topic("Laravel", "Backend", false),
            topic("Ruby on Rails", "Backend", false, "rails", "ror", "ruby"),
            topic("C#", "Backend", false, "csharp", "c sharp", ".net", "dotnet", "asp.net"),
            topic("Go", "Backend", false, "golang"),
            topic("Kotlin", "Backend", false),
            topic("PHP", "Backend", false),
            topic("Rust", "Backend", false),
            topic("C++", "Backend", false, "cpp"),
            topic("PostgreSQL", "Backend", false, "postgres"),
            topic("MySQL", "Backend", false, "mariadb"),
            topic("MongoDB", "Backend", false, "mongo", "nosql"),
            topic("Redis", "Backend", false, "caching"),
            topic("GraphQL", "Backend", false),
            topic("Kafka", "Backend", false, "apache kafka", "message queues", "messaging"),
            topic("Microservices", "Backend", false),
            topic("Security", "Backend", false, "web security", "owasp", "authentication"),
            // Frontend
            topic("JavaScript", "Frontend", true, "js", "ecmascript"),
            topic("TypeScript", "Frontend", true, "ts"),
            topic("React", "Frontend", true, "reactjs", "react.js"),
            topic("HTML & CSS", "Frontend", true, "html", "css", "html/css", "html and css"),
            topic("Angular", "Frontend", false),
            topic("Vue", "Frontend", false, "vue.js", "vuejs"),
            topic("Next.js", "Frontend", false, "nextjs", "next"),
            topic("Svelte", "Frontend", false, "sveltekit", "svelte kit"),
            topic("Tailwind CSS", "Frontend", false, "tailwind", "tailwindcss"),
            topic("Accessibility", "Frontend", false, "a11y", "web accessibility"),
            // DevOps
            topic("Docker", "DevOps", true, "containers"),
            topic("Git", "DevOps", true, "version control", "github", "gitlab"),
            topic("CI/CD", "DevOps", true, "ci", "cd", "continuous integration", "pipelines"),
            topic("Linux", "DevOps", true, "bash", "shell", "unix"),
            topic("Kubernetes", "DevOps", true, "k8s"),
            topic("AWS", "DevOps", false, "amazon web services", "cloud"),
            topic("Azure", "DevOps", false, "microsoft azure"),
            topic("Terraform", "DevOps", false, "infrastructure as code", "iac"),
            topic("Networking", "DevOps", false, "tcp/ip", "http", "dns"),
            // Mobile
            topic("Android", "Mobile", false),
            topic("iOS", "Mobile", false, "swift"),
            topic("Flutter", "Mobile", false, "dart"),
            // Product
            topic("Jira", "Product", true),
            topic("Confluence", "Product", true),
            topic("Notion", "Product", true),
            topic("Agile & Scrum", "Product", true, "agile", "scrum", "kanban", "sprints"),
            topic("Roadmapping", "Product", true, "product roadmaps", "roadmaps", "prioritization"),
            topic("User research", "Product", true, "user interviews", "discovery", "product discovery"),
            topic("Design Thinking", "Product", true, "design-thinking", "human-centered design", "human-centred design", "hcd"),
            topic("Product analytics", "Product", false, "analytics", "mixpanel", "amplitude", "kpis"),
            topic("Figma", "Product", false, "wireframes", "prototyping"),
            topic("Linear", "Product", false),
            topic("Miro", "Product", false),
            topic("Trello", "Product", false),
            topic("Asana", "Product", false),
            // AI (offered for every role)
            topic("GitHub Copilot", "AI", true, "copilot"),
            topic("Claude Code", "AI", true, "claude", "anthropic"),
            topic("Codex", "AI", true, "openai codex", "codex cli", "chatgpt", "openai", "gpt"),
            topic("Cursor", "AI", false, "cursor ide"),
            topic("Prompt engineering", "AI", true, "prompting", "prompts"),
            topic("Gemini", "AI", false, "google gemini"),
            topic("LLM APIs", "AI", false, "llm", "llms", "openai api"),
            topic("RAG", "AI", false, "retrieval augmented generation", "vector databases"),
            topic("LangChain", "AI", false),
            topic("Ollama", "AI", false, "local llms"),
            // Fundamentals
            topic("OOP", "Fundamentals", true, "object-oriented programming", "object oriented programming"),
            topic("Data structures", "Fundamentals", true),
            topic("Algorithms", "Fundamentals", true),
            topic("Testing", "Fundamentals", true, "unit testing", "tdd", "junit"),
            topic("Design patterns", "Fundamentals", false, "patterns"),
            topic("System design", "Fundamentals", false, "software architecture", "architecture"),
            topic("Clean code", "Fundamentals", false, "refactoring"),
            topic("Concurrency", "Fundamentals", false, "multithreading", "threads"));

    /** Lower-case name or alias → topic. */
    private static final Map<String, Topic> LOOKUP = new HashMap<>();

    static {
        for (Topic topic : TOPICS) {
            register(topic.name(), topic);
            topic.aliases().forEach(alias -> register(alias, topic));
        }
    }

    private TopicCatalog() {
    }

    /** All topics, in display order. */
    public static List<Topic> all() {
        return TOPICS;
    }

    /** All topics grouped by area, in display order. */
    public static Map<String, List<Topic>> byArea() {
        Map<String, List<Topic>> areas = new LinkedHashMap<>();
        for (Topic topic : TOPICS) {
            areas.computeIfAbsent(topic.area(), a -> new java.util.ArrayList<>()).add(topic);
        }
        return areas;
    }

    /** The canonical topic name for a name or alias (ignoring case and extra spaces), if known. */
    public static Optional<String> resolve(String input) {
        if (input == null) {
            return Optional.empty();
        }
        Topic topic = LOOKUP.get(key(input));
        return Optional.ofNullable(topic).map(Topic::name);
    }

    /**
     * The catalog topic whose name or alias the input is a likely typo of: Levenshtein distance at most 1 for
     * inputs up to 4 characters, at most 2 for longer ones (the closest wins, ties go to the first in the catalog).
     * Names under 3 characters are too short to tell a typo from another technology (F# is not C#).
     */
    public static Optional<String> closest(String input) {
        if (input == null) {
            return Optional.empty();
        }
        String typed = key(input);
        if (typed.length() < 3) {
            return Optional.empty();
        }
        int max = typed.length() <= 4 ? 1 : 2;
        Topic best = null;
        int bestDistance = max + 1;
        for (Topic topic : TOPICS) {
            for (String candidate : concat(topic.name(), topic.aliases())) {
                String known = key(candidate);
                if (known.length() < 3 || Math.abs(known.length() - typed.length()) >= bestDistance) {
                    continue;
                }
                int d = distance(typed, known);
                if (d < bestDistance) {
                    best = topic;
                    bestDistance = d;
                }
            }
        }
        return Optional.ofNullable(best).map(Topic::name);
    }

    private static List<String> concat(String name, List<String> aliases) {
        var all = new java.util.ArrayList<String>(aliases);
        all.add(0, name);
        return all;
    }

    /** Levenshtein distance: the fewest single-character insertions, deletions and substitutions from a to b. */
    static int distance(String a, String b) {
        int[] prev = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            int[] cur = new int[b.length() + 1];
            cur[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int substitute = prev[j - 1] + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1);
                cur[j] = Math.min(substitute, Math.min(prev[j], cur[j - 1]) + 1);
            }
            prev = cur;
        }
        return prev[b.length()];
    }

    private static Topic topic(String name, String area, boolean featured, String... aliases) {
        return new Topic(name, area, featured, List.of(aliases));
    }

    private static void register(String nameOrAlias, Topic topic) {
        Topic previous = LOOKUP.put(key(nameOrAlias), topic);
        if (previous != null && previous != topic) {
            throw new IllegalStateException("\"" + nameOrAlias + "\" is used by two topics");
        }
    }

    private static String key(String text) {
        return text.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
