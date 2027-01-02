import type { IdentityErrorCode } from "../../application/error";

export type FormErrorCode =
  | IdentityErrorCode
  | "operationFailed"
  | "passwordsDoNotMatch"
  | "invalidOrigin"
  | "mfaConfirmationFailed"
  | "mfaCodeRequired"
  | "recoveryCodesFailed"
  | "connectionFailed"
  | "fieldRequired";

export const ptBRErrors = {
  signInRequired: "Entre para continuar.",
  signInFailed:
    "Não foi possível entrar. Confira seus dados ou tente novamente mais tarde.",
  recoveryFailed:
    "Não foi possível recuperar o segundo fator. Confira usuário, senha e se o código de recuperação foi digitado exatamente como gerado (sem espaços, diferenciando maiúsculas e minúsculas) e ainda não foi usado. Após várias tentativas, aguarde alguns minutos ou fale com o administrador.",
  tryAgainLater: "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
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
    "Não foi possível concluir a troca de senha. Sua sessão ou senha temporária pode ter expirado; entre novamente e tente de novo.",
  secondFactorRequired: "Confirme o segundo fator para continuar.",
  accountNotFound: "Conta de usuário não encontrada.",
  passwordCheckUnavailable:
    "A verificação de senha está indisponível. Tente novamente em instantes.",
  mfaSetupUnavailable:
    "Configuração indisponível para esta sessão. Entre novamente para continuar.",
  mfaSetupFailed: "Não foi possível configurar. Confira a senha atual.",
  mfaSignInRequired: "Seu desafio expirou. Entre novamente para continuar.",
  mfaCodeMustHaveSixDigits: "Informe o código de seis dígitos.",
  invalidMfaCode:
    "Código inválido, já usado ou expirado. Aguarde o próximo código de 6 dígitos (30 s) e verifique se o relógio do aparelho está sincronizado.",
  operationFailed:
    "Não foi possível concluir a operação. Confira os dados e tente novamente.",
  passwordsDoNotMatch: "As senhas precisam coincidir.",
  invalidOrigin: "Origem inválida.",
  mfaConfirmationFailed: "Não foi possível confirmar o autenticador.",
  mfaCodeRequired: "Informe o código do autenticador.",
  recoveryCodesFailed: "Não foi possível gerar os códigos de recuperação.",
  connectionFailed: "Falha na conexão. Tente novamente.",
  fieldRequired: "Preencha este campo.",
} satisfies Record<FormErrorCode, string>;
