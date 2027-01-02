export const ptBRMfa = {
  title: "Confirmar acesso",
  description: "Informe o código de 6 dígitos do seu aplicativo autenticador.",
  stepUpTitle: "Confirmar segundo fator",
  stepUpDescription: (target: string) =>
    `Para continuar em ${target}, confirme o código de 6 dígitos do seu aplicativo autenticador (a verificação vale por 5 minutos).`,
  stepUpModalDescription:
    "Sua verificação recente de 5 minutos expirou. Informe o código de 6 dígitos do autenticador para continuar sem sair desta página.",
  expiredChallengeTitle: "Desafio expirado",
  expiredChallengeDescription:
    "Não há uma confirmação de acesso ativa ou o prazo de 5 minutos terminou. Entre novamente com seu usuário e senha.",
  submit: "Confirmar",
  verify: "Confirmar segundo fator",
  verifiedSuccess: "Segundo fator confirmado por 5 minutos.",
  recentActive: (time: string) => `Verificação recente ativa até ${time}`,
  recentExpired:
    "Verificação recente expirada — será solicitada ao alterar dados.",
  useRecoveryCode: "Perdeu o autenticador? Usar código de recuperação",
  useRecoveryCodeWarning:
    "Remove o autenticador atual, encerra sessões e exige reconfiguração.",
  code: "Código do autenticador",
  codeHint: "Digite ou cole os 6 dígitos do autenticador.",
  setupTitle: "Configurar segundo fator",
  setupDescription:
    "Use um aplicativo autenticador (como Google Authenticator, Microsoft Authenticator, 1Password ou Senhas da Apple) para proteger sua conta.",
  setupStepPairTitle: "Conectar aplicativo autenticador",
  setupStepPairDescription:
    "Adicione sua conta ao aplicativo autenticador e confirme com o código de 6 dígitos gerado.",
  setupStepCodesTitle: "Salvar códigos de recuperação",
  setupStepCodesDescription:
    "Guarde seus códigos de uso único antes de entrar na sua conta.",
  setupStepDoneTitle: "Segundo fator configurado",
  setupStepDoneDescription:
    "Sua conta já está protegida com verificação em duas etapas.",
  setupSteps: ["Confirmar senha", "Conectar autenticador", "Salvar códigos"],
  setupStepLabel: (step: number, total: number) =>
    `Etapa ${String(step)} de ${String(total)}`,
  setupRecoveryDeadline: (time: string) =>
    `Você tem até ${time} para concluir a configuração do novo autenticador.`,
  setupPasswordHint:
    "Por segurança, confirme sua senha atual para gerar a chave do autenticador.",
  setupKeyLabel: "Chave de configuração manual",
  openAuthenticatorApp: "Abrir no aplicativo autenticador",
  qrInstructions:
    "Escaneie o QR code no seu autenticador ou copie a chave de configuração manual.",
  qrAlt:
    "QR code de configuração do autenticador. Se preferir, use a chave de configuração manual logo abaixo.",
  qrMobileToggle: "Mostrar QR code",
  recoveryCodes: "Códigos de recuperação",
  recoveryCodesTitle: "Seus códigos de recuperação",
  recoveryCodesDescription:
    "Gere novos códigos offline caso tenha perdido ou usado os anteriores. Os códigos antigos serão invalidados.",
  recoveryCodesCountActive: (count: number) =>
    count === 1
      ? "1 código ativo restante"
      : `${String(count)} códigos ativos restantes`,
  recoveryCodesLowWarning:
    "Restam poucos códigos de recuperação. Considere gerar novos códigos.",
  regenerateRecoveryCodes: "Gerar novos códigos",
  manageRecoveryCodes: "Gerenciar códigos",
  regenerateConfirmTitle: "Gerar novos códigos de recuperação?",
  regenerateConfirmDescription:
    "Todos os códigos de recuperação gerados anteriormente serão invalidados imediatamente. Guarde os novos códigos offline.",
  regenerateConfirmButton: "Sim, gerar novos códigos",
  recoveryCodesInstructions:
    "Estes códigos são exibidos apenas uma vez e não poderão ser recuperados depois de sair ou atualizar a página. Cada código pode ser usado uma única vez.",
  recoveryCodesAcknowledge:
    "Confirmo que salvei meus códigos de recuperação em local seguro.",
  recoveryCodesHide: "Concluir e ocultar códigos",
  recoveryCodesStatusReady: (count: number) =>
    count === 1
      ? "1 código de recuperação gerado. Salve-o agora; ele será exibido apenas uma vez."
      : `${String(count)} códigos de recuperação gerados. Salve-os agora; eles serão exibidos apenas uma vez.`,
  recoveryCodesPending:
    "Seu autenticador já foi verificado. Gere seus códigos de recuperação para concluir.",
  generateRecoveryCodes: "Gerar códigos de recuperação",
  generatingRecoveryCodes: "Gerando…",
  copyAllCodes: "Copiar todos",
  downloadCodes: "Baixar .txt",
  downloaded: "Baixado!",
  printCodes: "Imprimir",
  codesFileHeader:
    "Finance Manager — Códigos de recuperação (uso único, guarde offline)\n\n",
  configured: "Seu autenticador está configurado.",
  configuredHelp:
    "Para trocar de aparelho, peça ao administrador para redefinir seu segundo fator. Para gerar novos códigos de recuperação, acesse sua área de conta.",
  leaveCodesConfirmTitle: "Sair antes de confirmar os códigos?",
  leaveCodesConfirmDescription:
    "Os códigos de recuperação exibidos não poderão ser vistos novamente após sair desta tela.",
  leaveRecoveryConfirmTitle: "Sair durante a recuperação?",
  leaveRecoveryConfirmDescription:
    "Seu código de recuperação já foi usado. Se sair agora, a sessão será encerrada e você precisará de outro código ou do administrador.",
  leaveConfirmAction: "Sair mesmo assim",
  preparing: "Preparando…",
  configure: "Configurar autenticador",
  verifying: "Verificando…",
  confirmSetup: "Confirmar configuração",
};
