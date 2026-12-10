export type OtpChannel = 'Mobile' | 'Email';

export interface SendOtpRequest {
  channel: OtpChannel;
  target: string;
  mobileVerificationToken: string | null;
  applicationId: string | null;
}

export interface VerifyOtpRequest {
  challengeId: string;
  code: string;
}

export interface OtpChallenge {
  challengeId: string;
  channel: OtpChannel;
  maskedTarget: string;
  expiresAt: string;
  expiresInSeconds: number;
  resendInSeconds: number;
  maxAttempts: number;
}

export interface OtpVerification {
  challengeId: string;
  channel: OtpChannel;
  verificationToken: string;
}
