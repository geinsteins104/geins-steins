import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const INVITATIONS_DIR = path.join(DATA_DIR, 'invitations');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(INVITATIONS_DIR, { recursive: true });

app.use(express.json({ limit: '16mb' }));

interface UserRecord {
  id: string;
  username: string;
  contactType: 'email' | 'phone';
  contact: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface StoredInvitation {
  ownerId?: string;
  payload: unknown;
}

interface OtpChallenge {
  id: string;
  codeHash: string;
  salt: string;
  contact: string;
  contactType: 'email' | 'phone';
  purpose: 'register' | 'reset';
  userId?: string;
  expiresAt: number;
  attempts: number;
}

interface AuthRequest extends Request {
  authUser?: {
    userId: string;
    username: string;
  };
}

function loadUsers(): UserRecord[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as UserRecord[]) : [];
    }
  } catch {
    // ignore read error
  }
  return [];
}

function saveUsers(users: UserRecord[]) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

let usersCache: UserRecord[] = loadUsers();
const otpChallenges = new Map<string, OtpChallenge>();
const invitationsMemory = new Map<string, StoredInvitation>();

function hashSecret(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function verifySecret(secret: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashSecret(secret, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = {
    ...payload,
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T extends Record<string, unknown>>(token: string, expectedPurpose: string): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as T & {
      exp?: number;
      purpose?: string;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (parsed.purpose !== expectedPurpose) return null;
    return parsed;
  } catch {
    return null;
  }
}

function normalizeContact(
  type: 'email' | 'phone',
  raw: string
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (type === 'email') {
    const lower = trimmed.toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(lower) || lower.length > 120) {
      return { valid: false, normalized: '', error: 'Format email/Gmail tidak valid.' };
    }
    return { valid: true, normalized: lower };
  }

  let digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+62')) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('62') && digits.length >= 10) {
    digits = '0' + digits.slice(2);
  }
  if (!/^\d{9,15}$/.test(digits)) {
    return { valid: false, normalized: '', error: 'Nomor HP harus terdiri dari 9–15 angka.' };
  }
  return { valid: true, normalized: digits };
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifyToken<{ userId: string; username: string }>(token, 'session');
  if (!verified || !verified.userId) {
    res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir.' });
    return;
  }
  req.authUser = {
    userId: verified.userId,
    username: verified.username,
  };
  next();
}

async function deliverOtpCode(
  contactType: 'email' | 'phone',
  contact: string,
  code: string
): Promise<{ deliveryMode: 'email' | 'preview'; previewOtp?: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  if (contactType === 'email' && resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM || 'Aksara Atelier <onboarding@resend.dev>',
          to: [contact],
          subject: 'Kode Verifikasi Akun Aksara Atelier',
          text: `Kode verifikasi Anda adalah: ${code}. Berlaku selama 5 menit.`,
        }),
      });
      if (resp.ok) {
        return { deliveryMode: 'email' };
      }
    } catch {
      // fall through if provider unreachable
    }
  }

  return {
    deliveryMode: 'preview',
    previewOtp: process.env.DISABLE_OTP_PREVIEW === 'true' ? undefined : code,
  };
}

// --- Auth Routes ---

app.post('/api/auth/request-otp', async (req, res) => {
  try {
    const { contactType, contact } = req.body as {
      contactType?: 'email' | 'phone';
      contact?: string;
    };

    if (contactType !== 'email' && contactType !== 'phone') {
      res.status(400).json({ error: 'Pilih metode Gmail/Email atau Nomor HP.' });
      return;
    }
    if (typeof contact !== 'string') {
      res.status(400).json({ error: 'Email atau nomor HP wajib diisi.' });
      return;
    }

    const check = normalizeContact(contactType, contact);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }

    const existing = usersCache.find((u) => u.contact === check.normalized);
    if (existing) {
      res.status(409).json({
        error:
          contactType === 'email'
            ? 'Email/Gmail ini sudah terdaftar. Silakan masuk atau gunakan Lupa Sandi.'
            : 'Nomor HP ini sudah terdaftar. Silakan masuk atau gunakan Lupa Sandi.',
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const salt = crypto.randomBytes(16).toString('hex');
    const challengeId = `otp_${crypto.randomBytes(12).toString('hex')}`;

    otpChallenges.set(challengeId, {
      id: challengeId,
      codeHash: hashSecret(code, salt),
      salt,
      contact: check.normalized,
      contactType,
      purpose: 'register',
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const delivery = await deliverOtpCode(contactType, check.normalized, code);
    res.json({
      challengeId,
      maskedContact: check.normalized,
      ...delivery,
    });
  } catch {
    res.status(500).json({ error: 'Gagal mengirim kode verifikasi.' });
  }
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { challengeId, code } = req.body as { challengeId?: string; code?: string };
  if (typeof challengeId !== 'string' || typeof code !== 'string') {
    res.status(400).json({ error: 'Kode verifikasi wajib diisi.' });
    return;
  }

  const challenge = otpChallenges.get(challengeId);
  if (!challenge) {
    res.status(400).json({ error: 'Sesi verifikasi tidak ditemukan. Minta kode baru.' });
    return;
  }
  if (challenge.expiresAt < Date.now()) {
    otpChallenges.delete(challengeId);
    res.status(400).json({ error: 'Kode verifikasi telah kedaluwarsa. Minta kode baru.' });
    return;
  }
  if (challenge.attempts >= 5) {
    otpChallenges.delete(challengeId);
    res.status(429).json({ error: 'Terlalu banyak percobaan salah. Minta kode baru.' });
    return;
  }

  const cleanCode = code.trim();
  if (!/^\d{6}$/.test(cleanCode) || !verifySecret(cleanCode, challenge.salt, challenge.codeHash)) {
    challenge.attempts += 1;
    res.status(400).json({ error: 'Kode verifikasi tidak cocok.' });
    return;
  }

  otpChallenges.delete(challengeId);

  if (challenge.purpose === 'reset' && challenge.userId) {
    const resetToken = signToken(
      { userId: challenge.userId, purpose: 'reset-verified' },
      15 * 60
    );
    res.json({ verifiedToken: resetToken, purpose: 'reset' });
    return;
  }

  const verifiedToken = signToken(
    {
      contact: challenge.contact,
      contactType: challenge.contactType,
      purpose: 'otp-verified',
    },
    15 * 60
  );
  res.json({ verifiedToken, purpose: 'register' });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { verifiedToken, username, password } = req.body as {
      verifiedToken?: string;
      username?: string;
      password?: string;
    };

    if (typeof verifiedToken !== 'string') {
      res.status(401).json({ error: 'Verifikasi email atau nomor HP terlebih dahulu.' });
      return;
    }

    const verified = verifyToken<{ contact: string; contactType: 'email' | 'phone' }>(
      verifiedToken,
      'otp-verified'
    );
    if (!verified || !verified.contact) {
      res.status(401).json({ error: 'Token verifikasi tidak valid atau kedaluwarsa.' });
      return;
    }

    if (typeof username !== 'string' || !/^[a-zA-Z0-9_.-]{3,32}$/.test(username.trim())) {
      res.status(400).json({
        error: 'Username harus 3–32 karakter (hanya huruf, angka, titik, strip, atau underscore).',
      });
      return;
    }

    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Sandi minimal 6 karakter.' });
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    if (usersCache.some((u) => u.username === cleanUsername)) {
      res.status(409).json({ error: 'Username sudah dipakai. Pilih username lain.' });
      return;
    }
    if (usersCache.some((u) => u.contact === verified.contact)) {
      res.status(409).json({ error: 'Email/HP ini sudah terdaftar.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const newUser: UserRecord = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username: cleanUsername,
      contactType: verified.contactType,
      contact: verified.contact,
      passwordHash: hashSecret(password, salt),
      salt,
      createdAt: new Date().toISOString(),
    };

    usersCache.push(newUser);
    saveUsers(usersCache);

    res.json({
      ok: true,
      username: newUser.username,
      contact: newUser.contact,
    });
  } catch {
    res.status(500).json({ error: 'Gagal menyelesaikan pendaftaran.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username dan sandi wajib diisi.' });
    return;
  }

  const cleanUsername = username.trim().toLowerCase();
  const user = usersCache.find((u) => u.username === cleanUsername);
  if (!user || !verifySecret(password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Username atau sandi salah.' });
    return;
  }

  const sessionToken = signToken(
    { userId: user.id, username: user.username, purpose: 'session' },
    7 * 24 * 60 * 60
  );

  res.json({
    token: sessionToken,
    user: {
      id: user.id,
      username: user.username,
      contactType: user.contactType,
      contact: user.contact,
    },
  });
});

app.post('/api/auth/forgot/request', async (req, res) => {
  try {
    const { identifier } = req.body as { identifier?: string };
    if (typeof identifier !== 'string' || !identifier.trim()) {
      res.status(400).json({ error: 'Masukkan username, Gmail, atau nomor HP terdaftar.' });
      return;
    }

    const raw = identifier.trim();
    const lower = raw.toLowerCase();
    const phoneNorm = normalizeContact('phone', raw);

    const user = usersCache.find(
      (u) =>
        u.username === lower ||
        u.contact === lower ||
        (phoneNorm.valid && u.contact === phoneNorm.normalized)
    );

    if (!user) {
      res.status(404).json({ error: 'Akun dengan data tersebut tidak ditemukan.' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const salt = crypto.randomBytes(16).toString('hex');
    const challengeId = `rst_${crypto.randomBytes(12).toString('hex')}`;

    otpChallenges.set(challengeId, {
      id: challengeId,
      codeHash: hashSecret(code, salt),
      salt,
      contact: user.contact,
      contactType: user.contactType,
      purpose: 'reset',
      userId: user.id,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const delivery = await deliverOtpCode(user.contactType, user.contact, code);
    res.json({
      challengeId,
      contactType: user.contactType,
      maskedContact: user.contact,
      username: user.username,
      ...delivery,
    });
  } catch {
    res.status(500).json({ error: 'Gagal memproses permintaan lupa sandi.' });
  }
});

app.post('/api/auth/forgot/reset', (req, res) => {
  try {
    const { verifiedToken, newPassword } = req.body as {
      verifiedToken?: string;
      newPassword?: string;
    };

    if (typeof verifiedToken !== 'string') {
      res.status(401).json({ error: 'Verifikasi kode terlebih dahulu.' });
      return;
    }

    const verified = verifyToken<{ userId: string }>(verifiedToken, 'reset-verified');
    if (!verified || !verified.userId) {
      res.status(401).json({ error: 'Sesi reset sandi tidak valid atau kedaluwarsa.' });
      return;
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Sandi baru minimal 6 karakter.' });
      return;
    }

    const user = usersCache.find((u) => u.id === verified.userId);
    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    user.salt = salt;
    user.passwordHash = hashSecret(newPassword, salt);
    saveUsers(usersCache);

    res.json({ ok: true, username: user.username });
  } catch {
    res.status(500).json({ error: 'Gagal memperbarui sandi.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

// --- Media & Invitation Routes ---

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/webm': 'webm',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  webm: 'audio/webm',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

app.post('/api/media', requireAuth, (req: AuthRequest, res) => {
  try {
    const { mimeType, dataBase64 } = req.body as {
      mimeType?: string;
      dataBase64?: string;
    };

    if (!mimeType || !dataBase64 || typeof mimeType !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Format data unggahan tidak valid.' });
      return;
    }

    const normalizedMime = mimeType.toLowerCase().split(';')[0].trim();
    if (!normalizedMime.startsWith('audio/') && !normalizedMime.startsWith('image/')) {
      res.status(400).json({ error: 'Hanya file audio atau gambar yang diperbolehkan.' });
      return;
    }

    const base64Clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(base64Clean, 'base64');

    if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) {
      res.status(413).json({ error: 'Ukuran file melebihi batas maksimal 12 MB.' });
      return;
    }

    const ext =
      ALLOWED_EXTENSIONS[normalizedMime] ||
      (normalizedMime.startsWith('audio/') ? 'mp3' : 'png');
    const safeFilename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.json({
      url: `/api/media/${safeFilename}`,
      filename: safeFilename,
    });
  } catch {
    res.status(500).json({ error: 'Gagal menyimpan file media.' });
  }
});

// Public read-only media streaming endpoint for shared invitations
app.get('/api/media/:filename', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { filename } = req.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes('..')) {
    res.status(400).json({ error: 'Nama file tidak valid.' });
    return;
  }

  const filePath = path.resolve(UPLOADS_DIR, filename);
  if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File media tidak ditemukan.' });
    return;
  }

  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (EXT_TO_MIME[ext]) {
    res.setHeader('Content-Type', EXT_TO_MIME[ext]);
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(filePath);
});

app.post('/api/invitations', requireAuth, (req: AuthRequest, res) => {
  try {
    const { id, data } = req.body as { id?: string; data?: unknown };
    if (!data || typeof data !== 'object') {
      res.status(400).json({ error: 'Data undangan tidak valid.' });
      return;
    }

    const safeId =
      typeof id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(id)
        ? id
        : `inv_${crypto.randomBytes(6).toString('hex')}`;

    const targetPath = path.resolve(INVITATIONS_DIR, `${safeId}.json`);
    if (!targetPath.startsWith(INVITATIONS_DIR + path.sep)) {
      res.status(400).json({ error: 'ID undangan tidak valid.' });
      return;
    }

    let existingOwnerId: string | undefined = invitationsMemory.get(safeId)?.ownerId;
    if (!existingOwnerId && fs.existsSync(targetPath)) {
      try {
        const diskRaw = JSON.parse(fs.readFileSync(targetPath, 'utf-8')) as StoredInvitation;
        if (diskRaw && typeof diskRaw === 'object' && 'ownerId' in diskRaw) {
          existingOwnerId = diskRaw.ownerId;
        }
      } catch {
        // ignore parse error
      }
    }

    if (existingOwnerId && existingOwnerId !== req.authUser?.userId) {
      res.status(403).json({ error: 'Anda tidak memiliki izin mengubah undangan ini.' });
      return;
    }

    const record: StoredInvitation = {
      ownerId: req.authUser?.userId,
      payload: data,
    };

    invitationsMemory.set(safeId, record);
    fs.writeFileSync(targetPath, JSON.stringify(record));

    res.json({ id: safeId, ok: true });
  } catch {
    res.status(500).json({ error: 'Gagal menyimpan undangan.' });
  }
});

// Public read-only invitation endpoint for guests opening ?i=xxxxxx
app.get('/api/invitations/:id', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { id } = req.params;
  if (!/^[a-zA-Z0-9_-]{3,64}$/.test(id)) {
    res.status(400).json({ error: 'ID undangan tidak valid.' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');

  if (invitationsMemory.has(id)) {
    const cached = invitationsMemory.get(id)!;
    res.json({ data: 'payload' in cached ? cached.payload : cached });
    return;
  }

  const targetPath = path.resolve(INVITATIONS_DIR, `${id}.json`);
  if (!targetPath.startsWith(INVITATIONS_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Undangan tidak ditemukan.' });
    return;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(targetPath, 'utf-8')) as StoredInvitation | Record<string, unknown>;
    const record: StoredInvitation =
      parsed && typeof parsed === 'object' && 'payload' in parsed
        ? (parsed as StoredInvitation)
        : { payload: parsed };
    invitationsMemory.set(id, record);
    res.json({ data: record.payload });
  } catch {
    res.status(500).json({ error: 'Gagal membaca undangan.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
