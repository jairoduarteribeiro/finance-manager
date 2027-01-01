import type { IdentityErrorCode } from "../../application/error";

export type FormErrorCode =
  | IdentityErrorCode
  | "operationFailed"
  | "passwordsDoNotMatch"
  | "invalidOrigin"
  | "mfaConfirmationFailed"
  | "mfaCodeRequired"
  | "recoveryCodesFailed"
  | "connectionFailed";

export const ptBRErrors = {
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
} satisfies Record<FormErrorCode, string>;
