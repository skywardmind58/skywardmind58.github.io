export type DomainIcon = 'code' | 'spark' | 'gear' | 'shield';

export interface Domain {
  id: string;
  name: string;
  title: string;
  color: string;
  icon: DomainIcon;
  summary: string;
  bullets: string[];
  tools: { slug: string; label: string; color: string }[];
}

export const site = {
  title: 'Senior Software Engineer',
  description:
    'Senior Software Engineer: full stack, AI engineering, DevOps & cloud, and cybersecurity. Production systems, end to end.',
  taglines: [
    'Full-stack apps, end to end',
    'Production AI: LLMs, RAG, agents',
    'Cloud-native DevOps & infrastructure as code',
    'Security-first engineering',
  ],
};

export const domains: Domain[] = [
  {
    id: 'fullstack',
    name: 'Full Stack',
    title: 'Full Stack Development',
    color: '#3fb950',
    icon: 'code',
    summary: 'Product-grade web platforms, from pixel to database row.',
    bullets: [
      'Web apps and APIs, from UI to database',
      'REST, GraphQL, gRPC, event-driven services',
      'Performance, caching, scalability',
    ],
    tools: [
      { slug: 'react', label: 'React', color: '#61DAFB' },
      { slug: 'nextdotjs', label: 'Next.js', color: '#FFFFFF' },
      { slug: 'nodedotjs', label: 'Node.js', color: '#5FA04E' },
      { slug: 'fastapi', label: 'FastAPI', color: '#009688' },
      { slug: 'postgresql', label: 'PostgreSQL', color: '#6B9BD8' },
      { slug: 'graphql', label: 'GraphQL', color: '#E10098' },
    ],
  },
  {
    id: 'ai',
    name: 'AI Engineering',
    title: 'AI Engineering',
    color: '#bc8cff',
    icon: 'spark',
    summary: 'LLM systems that survive contact with real users.',
    bullets: [
      'LLM apps: RAG, agents, tool use, evals',
      'ML pipelines, fine-tuning, model serving',
      'Vector search and data pipelines',
    ],
    tools: [
      { slug: 'pytorch', label: 'PyTorch', color: '#EE4C2C' },
      { slug: 'huggingface', label: 'Hugging Face', color: '#FFD21E' },
      { slug: 'langchain', label: 'LangChain', color: '#7FC8A9' },
      { slug: 'openai', label: 'OpenAI', color: '#FFFFFF' },
      { slug: 'ollama', label: 'Ollama', color: '#FFFFFF' },
      { slug: 'tensorflow', label: 'TensorFlow', color: '#FF6F00' },
    ],
  },
  {
    id: 'devops',
    name: 'DevOps & Cloud',
    title: 'DevOps & Cloud',
    color: '#ff9f43',
    icon: 'gear',
    summary: 'Infrastructure that ships itself, observably.',
    bullets: [
      'Containers, Kubernetes, infrastructure as code',
      'CI/CD, GitOps, release automation',
      'Observability: metrics, logs, tracing',
    ],
    tools: [
      { slug: 'docker', label: 'Docker', color: '#2496ED' },
      { slug: 'kubernetes', label: 'Kubernetes', color: '#326CE5' },
      { slug: 'terraform', label: 'Terraform', color: '#844FBA' },
      { slug: 'amazonwebservices', label: 'AWS', color: '#FF9900' },
      { slug: 'githubactions', label: 'GitHub Actions', color: '#2088FF' },
      { slug: 'grafana', label: 'Grafana', color: '#F46800' },
    ],
  },
  {
    id: 'security',
    name: 'Cybersecurity',
    title: 'Cybersecurity',
    color: '#ff6b9d',
    icon: 'shield',
    summary: 'Security designed in, not bolted on.',
    bullets: [
      'Application security and threat modeling',
      'Pentesting, SAST/DAST, dependency scanning',
      'Secrets management, IAM, zero trust',
    ],
    tools: [
      { slug: 'kalilinux', label: 'Kali Linux', color: '#557C94' },
      { slug: 'burpsuite', label: 'Burp Suite', color: '#FF6633' },
      { slug: 'owasp', label: 'OWASP', color: '#FFFFFF' },
      { slug: 'metasploit', label: 'Metasploit', color: '#2596CD' },
      { slug: 'vault', label: 'Vault', color: '#FFD814' },
      { slug: 'snyk', label: 'Snyk', color: '#8C89E8' },
    ],
  },
];
