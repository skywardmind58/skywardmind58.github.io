export interface Skill { label: string; slug: string; color: string }
export interface Ring { id: string; name: string; color: string; skills: Skill[] }

const s = (label: string, slug: string, color: string): Skill => ({ label, slug, color });

export const rings: Ring[] = [
  { id: 'languages', name: 'Languages', color: '#58a6ff', skills: [
    s('Python', 'python', '#3776AB'), s('TypeScript', 'typescript', '#3178C6'), s('Go', 'go', '#00ADD8'),
    s('Rust', 'rust', '#DEA584'), s('Java', 'openjdk', '#E76F00'), s('C#', 'dotnet', '#9B7BFF'),
    s('C++', 'cplusplus', '#4F9FDB'),
  ]},
  { id: 'fullstack', name: 'Full Stack', color: '#3fb950', skills: [
    s('React', 'react', '#61DAFB'), s('Next.js', 'nextdotjs', '#FFFFFF'), s('Node.js', 'nodedotjs', '#5FA04E'),
    s('FastAPI', 'fastapi', '#009688'), s('GraphQL', 'graphql', '#E10098'), s('PostgreSQL', 'postgresql', '#6B9BD8'),
    s('Redis', 'redis', '#FF4438'),
  ]},
  { id: 'ai', name: 'AI Engineering', color: '#bc8cff', skills: [
    s('PyTorch', 'pytorch', '#EE4C2C'), s('TensorFlow', 'tensorflow', '#FF6F00'), s('Hugging Face', 'huggingface', '#FFD21E'),
    s('LangChain', 'langchain', '#7FC8A9'), s('OpenAI', 'openai', '#FFFFFF'), s('scikit-learn', 'scikitlearn', '#F7931E'),
    s('Ollama', 'ollama', '#FFFFFF'),
  ]},
  { id: 'devops', name: 'DevOps & Cloud', color: '#ff9f43', skills: [
    s('Docker', 'docker', '#2496ED'), s('Kubernetes', 'kubernetes', '#326CE5'), s('Terraform', 'terraform', '#844FBA'),
    s('AWS', 'amazonwebservices', '#FF9900'), s('GitHub Actions', 'githubactions', '#2088FF'), s('Ansible', 'ansible', '#FF5A5A'),
    s('Prometheus', 'prometheus', '#E6522C'), s('Grafana', 'grafana', '#F46800'),
  ]},
  { id: 'security', name: 'Cybersecurity', color: '#ff6b9d', skills: [
    s('Kali Linux', 'kalilinux', '#557C94'), s('Burp Suite', 'burpsuite', '#FF6633'), s('OWASP', 'owasp', '#FFFFFF'),
    s('Metasploit', 'metasploit', '#2596CD'), s('Wireshark', 'wireshark', '#1679A7'), s('Vault', 'vault', '#FFD814'),
    s('Snyk', 'snyk', '#8C89E8'),
  ]},
];
