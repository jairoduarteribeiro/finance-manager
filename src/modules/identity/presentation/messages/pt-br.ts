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
    error: "Não foi possível carregar esta página.",
    retry: "Tentar novamente",
    themeLabel: "Tema",
    system: "Sistema",
    light: "Claro",
    dark: "Escuro",
  },
  common: {
    username: "Nome de usuário",
    password: "Senha",
    currentPassword: "Senha atual",
    temporaryPassword: "Senha temporária",
    temporaryPasswordInstructions:
      "Copie agora e entregue por um canal privado. A senha expira em 24 horas.",
    pending: "Aguarde…",
    signOut: "Sair",
    backToSignIn: "Voltar ao login",
    name: "Nome",
    email: "E-mail",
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
  },
  passwordChange: {
    title: "Trocar senha",
    temporaryPrompt: "Defina sua senha pessoal para continuar.",
    submit: "Salvar nova senha",
    replacement: "Nova senha",
    replacementHint: "De 15 a 128 caracteres.",
    confirmation: "Confirme a nova senha",
  },
  admin: {
    createUser: "Criar usuário",
    usernameHint: "De 8 a 20 letras minúsculas, de a a z.",
    users: "Usuários",
    empty: "Nenhum usuário cadastrado.",
    resetPassword: (name: string) => `Redefinir senha de ${name}`,
    title: "Administrar usuários",
    manageAccount: "Gerenciar sua conta",
    verify: "Confirmar segundo fator",
    changePassword: "Trocar minha senha",
    dashboard: "Ir ao painel",
    recoveryCodesTitle: "Códigos de recuperação",
    recoveryCodesDescription:
      "Gere novos códigos offline caso tenha perdido ou usado os anteriores. Os códigos antigos serão invalidados.",
    regenerateRecoveryCodes: "Gerar novos códigos",
  },
  financialWorkspace: {
    title: "Área financeira",
    greeting: (name: string) =>
      `Olá, ${name}. Você está na área compartilhada.`,
  },
  mfa: {
    title: "Confirmar acesso",
    description: "Informe o código do seu app autenticador.",
    submit: "Confirmar",
    useRecoveryCode: "Usar um código de recuperação",
    code: "Código do autenticador",
    setupTitle: "Configurar segundo fator",
    setupDescription:
      "Use um app autenticador para proteger a conta administrativa.",
    recoveryCodes: "Códigos de recuperação",
    recoveryCodesInstructions:
      "Guarde estes códigos offline. Cada código pode ser usado uma vez.",
    recoveryCodesPending:
      "Seu autenticador já foi verificado. Gere seus códigos de recuperação para concluir.",
    generateRecoveryCodes: "Gerar códigos de recuperação",
    generatingRecoveryCodes: "Gerando…",
    configured: "Seu autenticador está configurado.",
    preparing: "Preparando…",
    configure: "Configurar autenticador",
    qrInstructions:
      "Escaneie o QR code no seu autenticador ou use a chave de configuração.",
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
