// Mock data for the prototype. In the real app these come from the backend
// (Spring Boot API) and the AI. The shapes are kept close to what the result
// JSON in the Confluence "Technical Stack" page describes.

export const LEVELS = ['Beginner', 'Junior', 'Mid-level', 'Senior']

export const user = {
  username: 'lukas.b',
  initials: 'LB',
  github: 'lukasbrandt',
  githubTechs: ['JavaScript', 'React', 'CSS', 'Jest'],
}

export const roles = [
  { name: 'Frontend', desc: 'UI, frameworks, state, testing', techs: ['React', 'JavaScript', 'TypeScript', 'CSS', 'Jest', 'Next.js', 'Vite'] },
  { name: 'Backend', desc: 'APIs, databases, security', techs: ['Java', 'Spring Boot', 'Node.js', 'PostgreSQL', 'REST APIs', 'Docker'] },
  { name: 'DevOps', desc: 'Containers, CI/CD, cloud', techs: ['Docker', 'Kubernetes', 'GitLab CI', 'Terraform', 'AWS', 'Prometheus'] },
  { name: 'Product Manager', desc: 'Discovery, roadmap, delivery', techs: ['Jira', 'Confluence', 'Notion', 'User interviews', 'Roadmapping', 'Product metrics'] },
]

// What each level means for React (the grading rubric example from Confluence).
export const levelDefinitions = {
  Beginner: 'knows components and props.',
  Junior: 'uses state and hooks, fetches data.',
  'Mid-level': 'structures larger apps, manages shared state, writes tests.',
  Senior: 'designs app architecture, optimizes performance, sets standards.',
}

// One Drill: 10 questions on React. The order mimics the adaptive engine
// (harder after a strong answer, easier after a weak one), but it is fixed here.
export const drill = {
  technology: 'React',
  skill: 'Frameworks',
  questions: [
    {
      level: 'Mid-level', type: 'written', topic: 'Shared state: lifting state up vs. context',
      adaptive: 'Starting at your Goal level.',
      text: 'Two components far apart in the tree need the same filter value. When would you lift the state up, and when would you use context instead?',
      depth: '2–3 sentences. Name the approach and when you would switch.',
    },
    {
      level: 'Junior', type: 'choice', topic: 'useEffect dependency array',
      adaptive: 'Easier, because your last answer was weak.',
      text: 'An effect reads userId, but its dependency array is empty. What happens when userId changes?',
      depth: 'Pick one answer. No explanation needed.',
      options: [
        'The effect keeps using the old userId',
        'React re-runs the effect automatically',
        'The component throws an error',
        'The effect runs on every render',
      ],
    },
    {
      level: 'Mid-level', type: 'choice', topic: 'Memoizing a long list',
      adaptive: 'Back at your Goal level, after a strong answer.',
      text: 'A list of 2,000 rows re-renders every time the search input in its parent changes, even though the list’s props stay the same. Which change helps most?',
      depth: 'Pick one answer. No explanation needed.',
      options: [
        'Wrap the list in React.memo and keep its props referentially stable',
        'Move the list rendering into a useEffect',
        'Add a key prop to the parent component',
        'Store the search text in useRef instead of useState',
      ],
    },
    {
      level: 'Senior', type: 'written', topic: 'Structuring shared cart state',
      adaptive: 'Harder than your Goal, because your last answer was strong.',
      text: 'Two sibling components show the same cart, and a deeply nested component updates it. How would you structure this state, and why?',
      depth: '3–5 sentences. Name the approach you would use and one trade-off.',
    },
    {
      level: 'Mid-level', type: 'written', topic: 'When useMemo and useCallback help',
      adaptive: 'Easier, because your last answer was weak.',
      text: 'When would you reach for useMemo or useCallback, and when would they make things worse?',
      depth: '2–3 sentences. Name one case where they help and one where they hurt.',
    },
    {
      level: 'Junior', type: 'written', topic: 'Fetching data with loading and error states',
      adaptive: 'Easier, because you passed the last question.',
      text: 'How do you show loading and error states when a component fetches data?',
      depth: '2–4 sentences. Say what the user sees in each state.',
    },
    {
      level: 'Mid-level', type: 'written', topic: 'Testing a component with user events',
      adaptive: 'Back at your Goal level, after a strong answer.',
      text: 'How would you test that clicking “Add to cart” updates the cart badge?',
      depth: '3–4 sentences. Name the tools and what you assert.',
    },
    {
      level: 'Junior', type: 'choice', topic: 'Controlled vs. uncontrolled inputs',
      adaptive: 'Easier, because your last answer was weak.',
      text: 'What makes an input “controlled” in React?',
      depth: 'Pick one answer. No explanation needed.',
      options: [
        'Its value comes from state and changes through onChange',
        'It has a ref attached',
        'It uses defaultValue',
        'It is inside a form element',
      ],
    },
    {
      level: 'Mid-level', type: 'choice', topic: 'Keys and reconciliation',
      adaptive: 'Back at your Goal level, after a strong answer.',
      text: 'When is using the array index as a key a problem?',
      depth: 'Pick one answer. No explanation needed.',
      options: [
        'When items can be reordered, inserted or removed',
        'Always: React warns about it',
        'Only in development mode',
        'When the list has more than 100 items',
      ],
    },
    {
      level: 'Junior', type: 'written', topic: 'Lifting state to a common parent',
      adaptive: 'Easier, because your last answer was weak.',
      text: 'A child component needs to change a value owned by its parent. How do you set that up?',
      depth: '1–2 sentences.',
    },
  ],
}

// The graded result of that Drill.
export const drillResult = {
  technology: 'React',
  level: 'Junior',
  goalLevel: 'Mid-level',
  confidence: 'high',
  answered: 9,
  passed: 1,
  minutes: 14,
  byLevel: [
    { level: 'Junior', passedCount: 3, asked: 4, note: '' },
    { level: 'Mid-level', passedCount: 1, asked: 5, note: '(1 Pass)' },
    { level: 'Senior', passedCount: 0, asked: 1, note: '' },
  ],
  questions: [
    { score: 0.4, feedback: 'You named lifting state up, but not when context or a store is the better choice. Mid-level means picking between them based on how far apart the components are and how often the state changes.' },
    { score: 1.0, feedback: 'Correct: a missing dependency gives you a stale value inside the effect.' },
    { score: 1.0, feedback: 'Correct: React.memo with referentially stable props stops the list from re-rendering on every keystroke.' },
    { score: 0.3, feedback: 'You suggested passing props down three levels. A Senior answer moves the cart into context or a store, and names a trade-off (re-render scope, boilerplate) and how to limit it.' },
    { score: null, feedback: 'You passed this one. No penalty: the topic is marked as not learned yet and is first on your Training Plan.' },
    { score: 0.8, feedback: 'Good: you handled loading and error states. You missed cancelling the request when the component unmounts.' },
    { score: 0.3, feedback: 'You described a snapshot test. Mid-level means testing behaviour: render, fire user events with Testing Library, assert on what the user sees.' },
    { score: 1.0, feedback: 'Correct.' },
    { score: 0.6, feedback: 'Partly right: index keys cause bugs when items are reordered, but they are fine for static lists.' },
    { score: 0.5, feedback: 'You moved the state up correctly, but did not pass the setter down, so the child cannot update it.' },
  ],
  trainingPlan: [
    { title: 'Memoization: useMemo, useCallback, React.memo', meta: 'Passed on Q5 · Mid-level' },
    { title: 'State management in larger apps', meta: 'Q1 0.4 · Q4 0.3' },
    { title: 'Component testing with user events', meta: 'Q7 0.3 · Mid-level' },
    { title: 'Keys and reconciliation', meta: 'Q9 0.6 · Mid-level' },
  ],
}

// Frontend Skill Card. level: 0 = not assessed yet (shown grey, never as zero).
export const skillCard = {
  role: 'Frontend',
  goalLevel: 3,
  skills: [
    { name: 'HTML/CSS & accessibility', short: 'HTML/CSS & a11y', level: 3, techs: [
      { name: 'CSS', level: 3, meta: 'Drill · 14 Nov · 10 questions', done: true },
      { name: 'Accessibility', level: 0, meta: 'Not assessed yet' } ] },
    { name: 'JavaScript/TypeScript', short: 'JS/TS', level: 3, techs: [
      { name: 'JavaScript', level: 3, meta: 'Drill · 18 Nov · 9 questions', done: true },
      { name: 'TypeScript', level: 0, meta: 'Not assessed yet' } ] },
    { name: 'Frameworks', short: 'Frameworks', level: 2, techs: [
      { name: 'React', level: 2, meta: 'Drill · today · 10 questions · confidence high', done: true } ] },
    { name: 'Testing', short: 'Testing', level: 0, techs: [
      { name: 'Jest', level: 0, meta: 'From GitHub · not assessed yet' } ] },
    { name: 'State & data fetching', short: 'State & data', level: 0, techs: [
      { name: 'Redux', level: 0, meta: 'Not assessed yet' },
      { name: 'TanStack Query', level: 0, meta: 'Not assessed yet' } ] },
    { name: 'Performance & tooling', short: 'Performance', level: 0, techs: [
      { name: 'Vite', level: 0, meta: 'Not assessed yet' } ] },
  ],
  trainingPlan: [
    { area: 'Frameworks · React', title: 'Memoization: useMemo, useCallback, React.memo', meta: 'Passed in Drill, 23 Nov' },
    { area: 'Frameworks · React', title: 'State management in larger apps', meta: '2 weak answers' },
    { area: 'Frameworks · React', title: 'Component testing with user events', meta: '1 weak answer' },
    { area: 'JS/TS · JavaScript', title: 'Event loop and microtasks', meta: '1 weak answer' },
  ],
}

export const resumeReport = {
  file: { name: 'lukas-brandt-cv.pdf', pages: 2 },
  claims: [
    { claim: 'Built responsive UIs in React for 1 year', tech: 'React', claimed: 'Junior', assessed: 'Junior', ok: true,
      question: 'Walk me through how you fetched and displayed data in one of the React apps you built.',
      feedback: 'Holds up. Clear answer with loading and error states, at the level a year of React implies.' },
    { claim: 'Strong CSS skills, responsive layouts', tech: 'CSS', claimed: 'Junior', assessed: 'Mid-level', ok: true,
      question: 'How would you build a card grid that goes from 1 to 4 columns without media queries?',
      feedback: 'Holds up, and above the claim: you used auto-fit with minmax and explained the trade-off.' },
    { claim: 'REST APIs with Node.js and Express', tech: 'Node.js', claimed: 'Junior', assessed: 'Junior', ok: true,
      question: 'How did you handle validation and errors in the Express APIs you list?',
      feedback: 'Holds up. You described middleware for validation and a central error handler.' },
    { claim: 'Designed PostgreSQL schemas', tech: 'PostgreSQL', claimed: 'Junior', assessed: 'Junior', ok: true,
      question: 'How did you model a many-to-many relation, and which indexes did you add?',
      feedback: 'Holds up. Correct join table; indexes were named but not explained.' },
    { claim: 'Set up unit and integration testing with Jest', tech: 'Jest', claimed: 'Junior', assessed: 'Beginner', ok: false,
      question: 'You list a testing setup with unit and integration tests. How did you decide what goes where, and how did you mock the API?',
      feedback: 'Doesn’t hold up yet. You could write a simple unit test, but not explain the integration setup or mocking a module.' },
    { claim: 'Containerised apps with Docker', tech: 'Docker', claimed: 'Junior', assessed: 'Beginner', ok: false,
      question: 'How did you keep the image for your Node app small, and where did the database data live?',
      feedback: 'Doesn’t hold up yet. You can run a container, but multi-stage builds and volumes were passed.' },
  ],
}

export const jobTrial = {
  title: 'Frontend Engineer (Mid-level)',
  ad: `Frontend Engineer (Mid-level), [Company]

You will build and maintain our customer-facing web app.

Requirements
– 2+ years of React in production
– Solid TypeScript
– Modern JavaScript (ES2020+)
– Responsive, accessible CSS
– Experience with Next.js is a plus`,
  // levels as numbers: 1 = Beginner … 4 = Senior
  requirements: [
    { tech: 'TypeScript', req: 3, you: 1, source: 'Assessed in this Trial' },
    { tech: 'React', req: 3, you: 2, source: 'From Skill Card · 23 Nov' },
    { tech: 'JavaScript', req: 3, you: 3, source: 'From Skill Card · 18 Nov' },
    { tech: 'CSS & accessibility', req: 2, you: 3, source: 'From Skill Card · 14 Nov' },
    { tech: 'Next.js (a plus)', req: 2, you: 2, source: 'Assessed in this Trial' },
  ],
}

// Job Trials (mock, no backend yet: PDR-003). Levels as numbers: 0 = not assessed, 1 = Beginner … 4 = Senior.
// The fit comes from the Skill Card only; requirements it does not cover are offered as a job-specific assessment.
export const jobTrials = [
  {
    id: 'jt-3', title: 'Frontend Engineer', company: 'Zalando', date: 'Today',
    requirements: [
      { tech: 'TypeScript', req: 3, you: 0 },
      { tech: 'React', req: 3, you: 3 },
      { tech: 'JavaScript', req: 3, you: 3 },
      { tech: 'Accessibility', req: 2, you: 3 },
      { tech: 'Testing', req: 3, you: 0 },
    ],
  },
  {
    id: 'jt-2', title: 'Junior React Developer', company: 'Personio', date: '8 Nov',
    requirements: [
      { tech: 'React', req: 2, you: 3 },
      { tech: 'JavaScript', req: 2, you: 3 },
      { tech: 'CSS', req: 2, you: 3 },
      { tech: 'Git', req: 2, you: 1 },
    ],
  },
  {
    id: 'jt-1', title: 'Full-stack Developer', company: 'N26', date: '1 Nov',
    requirements: [
      { tech: 'React', req: 3, you: 2 },
      { tech: 'Node.js', req: 3, you: 2 },
      { tech: 'PostgreSQL', req: 3, you: 2 },
      { tech: 'JavaScript', req: 3, you: 3 },
      { tech: 'Docker', req: 2, you: 0 },
    ],
  },
]
