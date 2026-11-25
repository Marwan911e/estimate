import {
  siAndroid, siAngular, siAmazonwebservices, siApachekafka, siCplusplus, siCss3, siDocker, siDotnet, siFlutter, siGit,
  siGithubactions, siGo, siGraphql, siHtml5, siJavascript, siKotlin, siKubernetes, siLinux, siMongodb, siNextdotjs,
  siNodedotjs, siOpenjdk, siPhp, siPostgresql, siPython, siReact, siRust, siSpringboot, siSwift, siTerraform,
  siTypescript, siVuedotjs, siJunit5,
} from 'simple-icons'

// Topic name (as the backend TopicCatalog spells it) → simple-icons logo.
// Topics without a brand logo (SQL, OOP, ...) get a two-letter monogram.
const LOGOS = {
  Java: siOpenjdk, 'Spring Boot': siSpringboot, Python: siPython, 'Node.js': siNodedotjs, 'C#': siDotnet, Go: siGo,
  Kotlin: siKotlin, PHP: siPhp, Rust: siRust, 'C++': siCplusplus, PostgreSQL: siPostgresql, MongoDB: siMongodb,
  GraphQL: siGraphql, Kafka: siApachekafka, JavaScript: siJavascript, TypeScript: siTypescript, React: siReact,
  'HTML & CSS': siHtml5, HTML: siHtml5, CSS: siCss3, Angular: siAngular, Vue: siVuedotjs, 'Next.js': siNextdotjs,
  Docker: siDocker, Git: siGit, 'CI/CD': siGithubactions, Linux: siLinux, Kubernetes: siKubernetes,
  AWS: siAmazonwebservices, Terraform: siTerraform, Android: siAndroid, iOS: siSwift, Flutter: siFlutter,
  Testing: siJunit5,
}

// Logos that are black (or near black) disappear on the dark theme; draw them in the text color.
const MONO = new Set(['Next.js', 'Rust', 'Kafka', 'GraphQL', 'AWS', 'Linux'])

export default function TechLogo({ name, size = 18 }) {
  const icon = LOGOS[name]
  if (!icon) {
    return (
      <span className="tech-logo tech-logo--mono" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">
        {name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}
      </span>
    )
  }
  return (
    <svg className="tech-logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill={MONO.has(name) ? 'currentColor' : `#${icon.hex}`}>
      <path d={icon.path} />
    </svg>
  )
}
