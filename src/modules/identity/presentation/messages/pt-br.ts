import { ptBRAdmin } from "./pt-br-admin";
import { ptBRErrors } from "./pt-br-errors";
import { ptBRMfa } from "./pt-br-mfa";

export const ptBR = {
  shell: {
    description: "Área financeira compartilhada.",
    skipToContent: "Pular para o conteúdo",
    loading: "Carregando…",
    verifyingAccess: "Verificando seu acesso…",
    notFound: "Página não encontrada",
    notFoundDescription: "O endereço solicitado não existe ou foi movido.",
    goHome: "Ir para o início",
    error: "Não foi possível carregar esta página.",
    errorDescription:
      "Ocorreu uma falha temporária. Tente novamente ou volte para a tela de entrada.",
    errorReference: (digest: string) => `Código de referência: ${digest}`,
    retry: "Tentar novamente",
    themeLabel: "Tema",
    themeTrigger: (label: string) => `Tema: ${label}`,
    system: "Sistema",
    light: "Claro",
    dark: "Escuro",
  },
  common: {
    username: "Nome de usuário",
    usernamePlaceholder: "Ex.: mariasilva",
    name: "Nome",
    namePlaceholder: "Ex.: Maria Silva",
    email: "E-mail",
    emailPlaceholder: "maria@exemplo.com",
    password: "Senha",
    passwordPlaceholder: "Digite sua senha",
    currentPassword: "Senha atual",
    currentPasswordPlaceholder: "Digite sua senha atual",
    temporaryPassword: "Senha temporária",
    temporaryPasswordInstructions:
      "Copie agora e entregue por um canal privado. A senha expira em 24 horas.",
    hideSecret: "Concluir e ocultar",
    pending: "Aguarde…",
    signingOut: "Saindo…",
    signOut: "Sair",
    back: "Voltar",
    backToPanel: "Voltar ao painel",
    backToWorkspace: "Voltar à área financeira",
    backToSignIn: "Voltar ao login",
    showPassword: "Mostrar senha",
    showNamedPassword: (name: string) => `Mostrar ${name}`,
    copy: "Copiar",
    copied: "Copiado!",
    copyFailed: "Não foi possível copiar. Selecione o texto manualmente.",
    cancel: "Cancelar",
    dismiss: "Fechar aviso",
    greeting: (name: string) => `Olá, ${name}.`,
    accountContext: (name: string, username?: string) =>
      username ? `Conta: ${name} (${username})` : `Conta: ${name}`,
  },
  signIn: {
    title: "Entrar",
    description: "Acesse sua conta compartilhada.",
    help: "Esqueceu a senha? Peça ao administrador para gerar uma nova senha temporária.",
    emailHint: "Use seu nome de usuário (letras de a a z), não o e-mail.",
    recoverPrompt: "Perdeu o aplicativo autenticador?",
    recover: "Recuperar segundo fator",
    sessionExpired:
      "Sua sessão expirou por inatividade ou limite de tempo. Entre novamente.",
    temporaryPasswordExpired:
      "Sua senha temporária expirou. Peça ao administrador para gerar uma nova senha temporária.",
    activeSessionTitle: (name: string) => `Você já entrou como ${name}.`,
    activeSessionGo: "Continuar para sua conta",
  },
  recovery: {
    title: "Recuperar segundo fator",
    stepBadge: "Etapa 1 de 2 · Recuperação de segundo fator",
    description:
      "Use sua senha atual e um código de recuperação offline para substituir seu aplicativo autenticador.",
    reauthNote:
      "Por segurança, confirme seu usuário e senha junto com o código de recuperação.",
    consequenceWarning:
      "O código é de uso único. Ao continuar, seu autenticador atual e todas as sessões em outros aparelhos serão encerrados, e você terá 15 minutos para configurar um novo autenticador. Tenha um novo aparelho em mãos.",
    adminFallback:
      "Esqueceu sua senha ou não tem mais códigos de recuperação? Peça ao administrador para redefinir sua senha ou seu segundo fator.",
    submit: "Recuperar e reconfigurar autenticador",
    code: "Código de recuperação",
    codePlaceholder: "Código de 32 caracteres",
    codeHint:
      "Código de 32 caracteres salvo offline ao configurar o autenticador. Diferencia maiúsculas e minúsculas.",
  },
  passwordChange: {
    title: "Trocar senha",
    description: "Informe sua senha atual e escolha uma nova senha.",
    otherSessionsNotice:
      "Ao salvar, todas as suas outras sessões ativas serão encerradas.",
    temporaryTitle: "Definir nova senha",
    temporaryPrompt:
      "Você entrou com uma senha temporária. Defina sua senha pessoal para continuar.",
    temporaryStepHint:
      "Etapa 1 de 2 · Em seguida você configurará o segundo fator.",
    temporarySavedOnMfa:
      "Sua nova senha foi salva. Use-a abaixo para configurar o segundo fator.",
    submit: "Salvar nova senha",
    replacement: "Nova senha",
    replacementPlaceholder: "Digite uma frase-senha longa",
    replacementHint: "Frases-senha são recomendadas (15 a 128 caracteres).",
    confirmation: "Confirme a nova senha",
    confirmationPlaceholder: "Repita a nova senha",
    changedSuccess: "Sua senha foi atualizada com sucesso.",
    checklist: {
      met: "Atendido:",
      pending: "Pendente:",
      unmet: "Não atendido:",
    },
    minLength: (current: number, min: number) =>
      `Pelo menos ${String(min)} caracteres (${String(current)}/${String(min)})`,
    maxLengthExceeded: (current: number, max: number) =>
      `Limite excedido (${String(current)}/${String(max)}) — remova ${String(current - max)}`,
    maxLengthNear: (current: number, max: number) =>
      `${String(current)}/${String(max)} caracteres`,
    matches: "As senhas coincidem",
    mismatch: "As senhas não coincidem",
  },
  admin: ptBRAdmin,
  financialWorkspace: {
    title: "Área financeira",
    goToWorkspace: "Ir para a área financeira",
    manageAccount: "Sua conta e segurança",
    greeting: (name: string) =>
      `Olá, ${name}. Sua conta está pronta na área compartilhada.`,
    sharedScopeNotice:
      "Este espaço é compartilhado apenas entre as contas autorizadas pelo administrador. Os módulos financeiros (contas, lançamentos e metas) ainda estão em preparação.",
    helpFooter:
      "Precisa redefinir senha, trocar de aparelho autenticador ou tirar dúvidas? Fale com o administrador.",
  },
  mfa: ptBRMfa,
  errors: ptBRErrors,
};
