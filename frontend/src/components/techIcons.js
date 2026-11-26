import {
  siAndroid, siAngular, siAmazonwebservices, siApachekafka, siCplusplus, siCss3, siDocker, siDotnet, siFlutter, siGit,
  siGithubactions, siGo, siGraphql, siHtml5, siJavascript, siKotlin, siKubernetes, siLinux, siMongodb, siNextdotjs,
  siNodedotjs, siOpenjdk, siPhp, siPostgresql, siPython, siReact, siRust, siSpringboot, siSwift, siTerraform,
  siTypescript, siVuedotjs, siJunit5,
  siJira, siConfluence, siNotion, siFigma, siLinear, siMiro, siTrello, siAsana, siMixpanel,
  siOpenai, siClaude, siGithubcopilot, siGooglegemini, siLangchain, siOllama,
  siDjango, siFlask, siFastapi, siNestjs, siExpress, siLaravel, siRubyonrails, siSvelte, siTailwindcss, siMysql, siRedis,
} from 'simple-icons'

// Topic name (as the backend TopicCatalog spells it) → simple-icons logo.
// Topics without a brand logo (SQL, OOP, ...) get a two-letter monogram.
export const LOGOS = {
  Java: siOpenjdk, 'Spring Boot': siSpringboot, Python: siPython, 'Node.js': siNodedotjs, 'C#': siDotnet, Go: siGo,
  Kotlin: siKotlin, PHP: siPhp, Rust: siRust, 'C++': siCplusplus, PostgreSQL: siPostgresql, MongoDB: siMongodb,
  GraphQL: siGraphql, Kafka: siApachekafka, JavaScript: siJavascript, TypeScript: siTypescript, React: siReact,
  'HTML & CSS': siHtml5, HTML: siHtml5, CSS: siCss3, Angular: siAngular, Vue: siVuedotjs, 'Next.js': siNextdotjs,
  Docker: siDocker, Git: siGit, 'CI/CD': siGithubactions, Linux: siLinux, Kubernetes: siKubernetes,
  AWS: siAmazonwebservices, Terraform: siTerraform, Android: siAndroid, iOS: siSwift, Flutter: siFlutter,
  Testing: siJunit5,
  Jira: siJira, Confluence: siConfluence, Notion: siNotion, Figma: siFigma, Linear: siLinear, Miro: siMiro,
  Trello: siTrello, Asana: siAsana, 'Product analytics': siMixpanel,
  Codex: siOpenai, 'Claude Code': siClaude, 'GitHub Copilot': siGithubcopilot, Gemini: siGooglegemini, LangChain: siLangchain,
  Ollama: siOllama,
  Django: siDjango, Flask: siFlask, FastAPI: siFastapi, NestJS: siNestjs, Express: siExpress, Laravel: siLaravel,
  'Ruby on Rails': siRubyonrails, Svelte: siSvelte, 'Tailwind CSS': siTailwindcss, MySQL: siMysql, Redis: siRedis,
}

// Logos that are black (or near black) disappear on the dark theme; draw them in the text color.
export const MONO = new Set(['Next.js', 'Rust', 'Kafka', 'GraphQL', 'AWS', 'Linux', 'Notion', 'Confluence', 'Miro', 'GitHub Copilot', 'LangChain', 'Ollama', 'Codex', 'Django', 'Flask', 'Express'])

