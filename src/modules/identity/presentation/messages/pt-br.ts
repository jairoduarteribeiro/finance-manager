import type { IdentityErrorCode } from "../../application/error";

type FormErrorCode =
  | IdentityErrorCode
  | "operationFailed"
  | "passwordsDoNotMatch"
  | "invalidOrigin"
  | "mfaConfirmationFailed"
  | "mfaCodeRequired"
  | "recoveryCodesFailed"
  | "connectionFailed";

export const ptBR = {
  shell: {
    description: "Área financeira compartilhada.",
    skipToContent: "Pular para o conteúdo",
    loading: "Carregando…",
    notFound: "Página não encontrada",
    notFoundDescription: "O endereço solicitado não existe ou foi movido.",
    error: "Não foi possível carregar esta página.",
    retry: "Tentar novamente",
    themeLabel: "Tema",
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
    pending: "Aguarde…",
    signOut: "Sair",
    back: "Voltar",
    backToSignIn: "Voltar ao login",
    showPassword: "Mostrar senha",
    hidePassword: "Ocultar senha",
    copy: "Copiar",
    copied: "Copiado!",
    cancel: "Cancelar",
    dismiss: "Fechar aviso",
    greeting: (name: string) => `Olá, ${name}.`,
  },
  signIn: {
    title: "Entrar",
    description: "Acesse sua conta no Finance Manager.",
    help: "Esqueceu a senha? Fale com o administrador.",
    recover: "Recuperar acesso administrativo",
  },
  recovery: {
    title: "Recuperar acesso",
    description:
      "Entre com sua senha e um código de recuperação guardado offline.",
    submit: "Recuperar",
    code: "Código de recuperação",
    codePlaceholder: "Cole um código de recuperação",
  },
  passwordChange: {
    title: "Trocar senha",
    description: "Informe sua senha atual e escolha uma nova senha.",
    temporaryTitle: "Definir nova senha",
    temporaryPrompt:
      "Você entrou com uma senha temporária. Defina sua senha pessoal para continuar.",
    submit: "Salvar nova senha",
    replacement: "Nova senha",
    replacementPlaceholder: "Mínimo de 15 caracteres",
    replacementHint: "De 15 a 128 caracteres. Frases-senha são recomendadas.",
    confirmation: "Confirme a nova senha",
    confirmationPlaceholder: "Repita a nova senha",
    changedSuccess: "Sua senha foi atualizada com sucesso.",
    requirementsTitle: "Requisitos obrigatórios",
    optionalTipsTitle: "Dicas opcionais de variedade",
    minLength: (current: number, min: number) =>
      `Pelo menos ${String(min)} caracteres (${String(Math.min(current, min))}/${String(min)})`,
    maxLength: (max: number) => `No máximo ${String(max)} caracteres`,
    matches: "As senhas coincidem",
    uppercase: "Letra maiúscula (A–Z)",
    lowercase: "Letra minúscula (a–z)",
    digit: "Número (0–9)",
    symbol: "Símbolo (!@#$…)",
  },
  admin: {
    createUser: "Criar usuário",
    createUserDescription:
      "Uma senha temporária válida por 24 horas será gerada ao criar a conta.",
    usernameHint: "De 8 a 20 letras minúsculas, de a a z.",
    usernameLengthRule: (current: number, min: number, max: number) =>
      `Entre ${String(min)} e ${String(max)} caracteres (${String(current)})`,
    usernameLettersRule: "Apenas letras de a a z (sem números ou acentos)",
    users: "Usuários",
    empty: "Nenhum usuário cadastrado.",
    statusActive: "Ativo",
    statusPending: "Senha temporária pendente",
    statusExpired: "Senha temporária expirada",
    expiresAt: (label: string) => `Expira em ${label}`,
    resetPassword: (name: string) => `Redefinir senha de ${name}`,
    resetConfirmTitle: (name: string) => `Redefinir senha de ${name}?`,
    resetConfirmDescription:
      "Todas as sessões ativas deste usuário serão encerradas imediatamente e uma nova senha temporária válida por 24 horas será gerada.",
    resetConfirmButton: "Sim, redefinir senha",
    title: "Administrar usuários",
    manageAccount: "Gerenciar sua conta",
    verify: "Confirmar segundo fator",
    changePassword: "Trocar minha senha",
    dashboard: "Ir ao painel",
    recoveryCodesTitle: "Códigos de recuperação",
    recoveryCodesDescription:
      "Gere novos códigos offline caso tenha perdido ou usado os anteriores. Os códigos antigos serão invalidados.",
    regenerateRecoveryCodes: "Gerar novos códigos",
    regenerateConfirmTitle: "Gerar novos códigos de recuperação?",
    regenerateConfirmDescription:
      "Todos os códigos de recuperação gerados anteriormente serão invalidados imediatamente. Guarde os novos códigos offline.",
    regenerateConfirmButton: "Sim, gerar novos códigos",
  },
  financialWorkspace: {
    title: "Área financeira",
    greeting: (name: string) =>
      `Olá, ${name}. Você está na área compartilhada.`,
    placeholderNotice:
      "Em breve você poderá gerenciar contas, lançamentos e metas financeiras por aqui.",
  },
  mfa: {
    title: "Confirmar acesso",
    description:
      "Informe o código de 6 dígitos do seu aplicativo autenticador.",
    submit: "Confirmar",
    useRecoveryCode: "Usar um código de recuperação",
    code: "Código do autenticador",
    codeHint: "Você pode digitar ou colar o código (espaços são ignorados).",
    setupTitle: "Configurar segundo fator",
    setupDescription:
      "Use um aplicativo autenticador para proteger a conta administrativa.",
    setupPasswordHint:
      "Por segurança, confirme sua senha atual para gerar a chave do autenticador.",
    setupKeyLabel: "Chave de configuração manual",
    recoveryCodes: "Códigos de recuperação",
    recoveryCodesInstructions:
      "Guarde estes códigos offline. Cada código pode ser usado uma única vez.",
    recoveryCodesPending:
      "Seu autenticador já foi verificado. Gere seus códigos de recuperação para concluir.",
    generateRecoveryCodes: "Gerar códigos de recuperação",
    generatingRecoveryCodes: "Gerando…",
    copyAllCodes: "Copiar todos",
    downloadCodes: "Baixar .txt",
    codesFileHeader:
      "Finance Manager — Códigos de recuperação (uso único, guarde offline)\n\n",
    configured: "Seu autenticador está configurado.",
    preparing: "Preparando…",
    configure: "Configurar autenticador",
    qrInstructions:
      "Escaneie o QR code no seu autenticador ou copie a chave de configuração.",
    qrAlt: "QR code de configuração do autenticador",
    verifying: "Verificando…",
    confirmSetup: "Confirmar configuração",
  },
  errors: {
    signInRequired: "Entre para continuar.",
    signInFailed:
      "Não foi possível entrar. Confira seus dados ou tente novamente mais tarde.",
    tryAgainLater: "Tente novamente mais tarde.",
    duplicateAccount: "O nome de usuário ou e-mail já está cadastrado.",
    invalidAccountDetails: "Informe nome, e-mail e nome de usuário válidos.",
    invalidName: "Informe um nome válido (até 100 caracteres).",
    invalidUsername:
      "Informe um nome de usuário com 8 a 20 letras minúsculas (a–z).",
    invalidEmail: "Informe um endereço de e-mail válido.",
    invalidCurrentPassword: "Confira a senha atual.",
    invalidPasswordLength: "Use uma senha de 15 a 128 caracteres.",
    passwordUnchanged: "Escolha uma senha diferente da atual.",
    compromisedPassword:
      "Essa senha consta em vazamentos conhecidos. Escolha outra.",
    passwordChangeFailed:
      "Não foi possível trocar a senha. Confira a senha atual e a sessão.",
    secondFactorRequired: "Confirme o segundo fator para continuar.",
    accountNotFound: "Conta de usuário não encontrada.",
    passwordCheckUnavailable:
      "A verificação de senha está indisponível. Tente novamente em instantes.",
    mfaSetupUnavailable: "Configuração indisponível.",
    mfaSetupFailed: "Não foi possível configurar. Confira a senha atual.",
    mfaSignInRequired: "Entre novamente para confirmar o código.",
    mfaCodeMustHaveSixDigits: "Informe o código de seis dígitos.",
    invalidMfaCode: "Código inválido, já usado ou expirado. Tente novamente.",
    operationFailed:
      "Não foi possível concluir a operação. Confira os dados e tente novamente.",
    passwordsDoNotMatch: "As senhas precisam coincidir.",
    invalidOrigin: "Origem inválida.",
    mfaConfirmationFailed: "Não foi possível confirmar o autenticador.",
    mfaCodeRequired: "Informe o código do autenticador.",
    recoveryCodesFailed: "Não foi possível gerar os códigos de recuperação.",
    connectionFailed: "Falha na conexão. Tente novamente.",
  } satisfies Record<FormErrorCode, string>,
};
