import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';

const ISSUER = 'ZYNOR HUMANIZE';

export function generateTotpSecret(email) {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    label: email || 'user',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  });

  return {
    base32: secret.base32,
    otpauthUrl: totp.toString(),
  };
}

export async function generateTotpQrDataUrl(otpauthUrl) {
  return QRCode.toDataURL(otpauthUrl, { width: 220, margin: 1 });
}

export function verifyTotpCode(base32Secret, code, { window = 1 } = {}) {
  if (!base32Secret || !code) return false;
  const normalized = String(code).replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) return false;

  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(base32Secret),
  });

  const delta = totp.validate({ token: normalized, window });
  return delta !== null;
}

export function generateCurrentTotpCode(base32Secret) {
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(base32Secret),
  });
  return totp.generate();
}
