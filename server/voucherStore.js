import crypto from 'crypto';

const vouchers = new Map(); // code => { createdAt, expiresAt, durationMinutes, note }

function generateCode() {
  // 8-char alphanumeric code
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    const idx = crypto.randomInt(0, chars.length);
    code += chars[idx];
  }
  return code;
}

export function createVoucher({ durationMinutes, note }) {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new Error('durationMinutes debe ser un número mayor a 0');
  }
  const code = generateCode();
  const createdAt = Date.now();
  const expiresAt = createdAt + durationMinutes * 60 * 1000;
  const voucher = { code, createdAt, expiresAt, durationMinutes, note: note || '' };
  vouchers.set(code, voucher);
  return voucher;
}

export function listVouchers() {
  return Array.from(vouchers.values())
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function validateVoucher(code) {
  if (typeof code !== 'string' || code.trim().length === 0) {
    return { valid: false, reason: 'Código inválido' };
  }
  const voucher = vouchers.get(code.trim().toUpperCase());
  if (!voucher) return { valid: false, reason: 'Código no encontrado' };
  const now = Date.now();
  if (now > voucher.expiresAt) {
    return { valid: false, reason: 'Código expirado', expiresAt: voucher.expiresAt };
  }
  const remainingMs = voucher.expiresAt - now;
  const remainingMinutes = Math.ceil(remainingMs / 60000);
  return { valid: true, expiresAt: voucher.expiresAt, remainingMinutes };
}

export function getVoucher(code) {
  return vouchers.get(code.trim().toUpperCase()) || null;
}