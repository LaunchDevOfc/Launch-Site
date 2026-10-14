// Assuntos e tamanhos de equipe aceitos pelo formulário. Os ids precisam bater
// com os <option value> do index.html. (Arquivos com "_" não viram rota na Vercel.)
const contactSubjects = [
  { id: 'falar-projeto', label: 'Falar sobre meu projeto' },
  { id: 'landing-pages', label: 'Landing Pages' },
  { id: 'sistemas-personalizados', label: 'Sistemas Personalizados' },
  { id: 'automacao-inteligente', label: 'Automação Inteligente' },
  { id: 'dashboards-gestao', label: 'Dashboards e Gestão' },
  { id: 'atendimento-ia', label: 'Atendimento com IA' },
  { id: 'orcamentos-digitais', label: 'Orçamentos Digitais Personalizados' },
  { id: 'nao-sei', label: 'Ainda não sei qual solução preciso' }
];

const teamSizeOptions = [
  { id: '1', label: '1 pessoa' },
  { id: '2-5', label: '2–5 pessoas' },
  { id: '6-10', label: '6–10 pessoas' },
  { id: '11-25', label: '11–25 pessoas' },
  { id: '26-50', label: '26–50 pessoas' },
  { id: '51+', label: '51+ pessoas' }
];

export function getContactSubject(id) {
  return contactSubjects.find((subject) => subject.id === id) ?? null;
}

export function getTeamSize(id) {
  return teamSizeOptions.find((option) => option.id === id) ?? null;
}
