export const ptBRAdmin = {
  createUser: "Criar usuário",
  createUserDescription:
    "Uma senha temporária válida por 24 horas será gerada ao criar a conta.",
  usernameLengthRule: (current: number, min: number, max: number) =>
    `Entre ${String(min)} e ${String(max)} caracteres (${String(current)})`,
  usernameLettersRule: "Apenas letras de a a z (sem números ou acentos)",
  usernameLowercasePreview: (normalized: string) =>
    `Será salvo como: ${normalized}`,
  users: "Usuários",
  usersCount: (total: number) =>
    total === 1 ? "1 usuário" : `${String(total)} usuários`,
  summaryExpired: (count: number) =>
    count === 1 ? "1 expirado" : `${String(count)} expirados`,
  summaryMfaPending: (count: number) =>
    count === 1 ? "1 sem 2FA" : `${String(count)} sem 2FA`,
  searchLabel: "Buscar usuários",
  searchPlaceholder: "Buscar por nome, usuário ou e-mail",
  clearSearch: "Limpar busca",
  filterAll: "Todos",
  filterActive: "Ativos",
  filterPending: "Senha pendente",
  filterExpired: "Expirados",
  filterMfaPending: "Sem 2FA",
  noMatches: "Nenhum usuário encontrado para este filtro.",
  showMore: (remaining: number) => `Mostrar mais (${String(remaining)})`,
  empty: "Nenhum usuário cadastrado ainda.",
  emptyHint: "Crie a primeira conta no formulário Criar usuário.",
  statusActive: "Ativo",
  statusPending: "Senha temporária pendente",
  statusExpired: "Senha temporária expirada",
  mfaActive: "Segundo fator ativo",
  mfaPending: "Segundo fator pendente",
  expiresAt: (label: string) => `Expira em ${label}`,
  resetPasswordShort: "Redefinir senha",
  resetPassword: (name: string) => `Redefinir senha de ${name}`,
  resetConfirmTitle: (name: string) => `Redefinir senha de ${name}?`,
  resetConfirmDescription:
    "Todas as sessões ativas deste usuário serão encerradas imediatamente e uma nova senha temporária válida por 24 horas será gerada.",
  resetConfirmButton: "Sim, redefinir senha",
  resetMfaShort: "Redefinir segundo fator",
  resetMfa: (name: string) => `Redefinir segundo fator de ${name}`,
  resetMfaConfirmTitle: (name: string) => `Redefinir segundo fator de ${name}?`,
  resetMfaConfirmDescription:
    "O autenticador e os códigos de recuperação deste usuário serão removidos, todas as sessões ativas serão encerradas imediatamente e uma nova senha temporária válida por 24 horas será gerada.",
  resetMfaConfirmButton: "Sim, redefinir segundo fator",
  title: "Administrar usuários",
  manageAccount: "Sua conta de administrador",
  personalAccountDescription:
    "Gerencie sua senha pessoal, verificação recente e códigos de recuperação.",
  verify: "Confirmar segundo fator",
  changePassword: "Trocar senha",
  dashboard: "Ir ao painel",
  temporaryPasswordFor: (name: string, username: string) =>
    `Senha temporária para ${name} (${username})`,
  resetPasswordIssued: "Nova senha temporária gerada após redefinir a senha.",
  resetMfaIssued:
    "Segundo fator removido e nova senha temporária gerada. A senha anterior foi invalidada.",
};
