// "Not sure? Pick for me" (PDR-010): the technologies a role and level usually starts with, most basic first.
// Names must match the backend TopicCatalog. Each one is still its own Drill: the first starts, the rest are queued.
const STARTER_SETS = {
  Frontend: {
    Junior: ['HTML & CSS', 'JavaScript', 'React'],
    'Mid-level': ['JavaScript', 'TypeScript', 'React'],
    Senior: ['TypeScript', 'React', 'Accessibility'],
  },
  Backend: {
    Junior: ['Java', 'SQL', 'REST APIs'],
    'Mid-level': ['Spring Boot', 'SQL', 'REST APIs'],
    Senior: ['Spring Boot', 'Microservices', 'Security'],
  },
  DevOps: {
    Junior: ['Linux', 'Git', 'Docker'],
    'Mid-level': ['Docker', 'CI/CD', 'Kubernetes'],
    Senior: ['Kubernetes', 'CI/CD', 'Terraform'],
  },
  Product: {
    Junior: ['Agile & Scrum', 'Jira', 'User research'],
    'Mid-level': ['Agile & Scrum', 'User research', 'Roadmapping'],
    Senior: ['Roadmapping', 'Product analytics', 'Design Thinking'],
  },
}

export const starterSet = (role, level) => STARTER_SETS[role]?.[level] ?? []
