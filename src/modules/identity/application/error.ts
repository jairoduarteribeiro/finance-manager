export type IdentityErrorCode =
  | "signInRequired"
  | "signInFailed"
  | "recoveryFailed"
  | "tryAgainLater"
  | "duplicateAccount"
  | "invalidAccountDetails"
  | "invalidName"
  | "invalidUsername"
  | "invalidEmail"
  | "invalidCurrentPassword"
  | "invalidPasswordLength"
  | "passwordUnchanged"
  | "compromisedPassword"
  | "passwordChangeFailed"
  | "secondFactorRequired"
  | "accountNotFound"
  | "passwordCheckUnavailable"
  | "mfaSetupUnavailable"
  | "mfaSetupFailed"
  | "mfaSignInRequired"
  | "mfaCodeMustHaveSixDigits"
  | "invalidMfaCode";

export class IdentityError extends Error {
  constructor(readonly code: IdentityErrorCode) {
    super(code);
    this.name = "IdentityError";
  }
}
