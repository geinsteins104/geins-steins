import QRCode from 'qrcode';
import { DESIGN_TEMPLATES, PAPER_MATERIALS, PHOTO_ASSETS, formatTanggalIndo } from '../data/catalog';
import { InvitationData, MusicInstrumentId, MusicPresetId } from '../types/invitation';

export interface AuthUser {
  id: string;
  username: string;
  contactType: 'email' | 'phone';
  contact: string;
}

export interface OtpRequestResult {
  challengeId: string;
  maskedContact: string;
  deliveryMode: 'email' | 'preview';
  previewOtp?: string;
  contactType?: 'email' | 'phone';
  username?: string;
}

let inMemoryAuthToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setOnAuthUnauthorized(handler: (() => void) | null) {
  onUnauthorizedHandler = handler;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(
      typeof (json as { error?: unknown }).error === 'string'
        ? (json as { error: string }).error
        : 'Terjadi kesalahan pada server.'
    );
  }
  return json as T;
}

export function requestOtp(contactType: 'email' | 'phone', contact: string): Promise<OtpRequestResult> {
  return postJson<OtpRequestResult>('/api/auth/request-otp', { contactType, contact });
}

export function verifyOtp(
  challengeId: string,
  code: string
): Promise<{ verifiedToken: string; purpose: 'register' | 'reset' }> {
  return postJson<{ verifiedToken: string; purpose: 'register' | 'reset' }>('/api/auth/verify-otp', {
    challengeId,
    code,
  });
}

export function registerAccount(
  verifiedToken: string,
  username: string,
  password: string
): Promise<{ ok: boolean; username: string; contact: string }> {
  return postJson<{ ok: boolean; username: string; contact: string }>('/api/auth/register', {
    verifiedToken,
    username,
    password,
  });
}

export function loginAccount(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  return postJson<{ token: string; user: AuthUser }>('/api/auth/login', {
    username,
    password,
  });
}

export function requestForgotPassword(identifier: string): Promise<OtpRequestResult> {
  return postJson<OtpRequestResult>('/api/auth/forgot/request', { identifier });
}

export function resetForgotPassword(
  verifiedToken: string,
  newPassword: string
): Promise<{ ok: boolean; username: string }> {
  return postJson<{ ok: boolean; username: string }>('/api/auth/forgot/reset', {
    verifiedToken,
    newPassword,
  });
}

export function encodeInviteForUrl(data: InvitationData): string {
  // Exclude large inline data:/blob: strings from URL query, but preserve /api/media/ and https:// URLs
  const compact: Partial<InvitationData> = {
    ...data,
    customPhotoDataUrl:
      data.customPhotoDataUrl &&
      !data.customPhotoDataUrl.startsWith('data:') &&
      !data.customPhotoDataUrl.startsWith('blob:')
        ? data.customPhotoDataUrl
        : '',
    customAudioUrl:
      data.customAudioUrl &&
      !data.customAudioUrl.startsWith('data:') &&
      !data.customAudioUrl.startsWith('blob:')
        ? data.customAudioUrl
        : '',
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeInviteFromUrl(encoded: string): Partial<InvitationData> | null {
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as Partial<InvitationData>;
  } catch {
    return null;
  }
}

export function buildShareLink(data: InvitationData, guestName?: string): string {
  const url = new URL(`${window.location.origin}/`);
  if (data.id) {
    url.searchParams.set('i', data.id);
  }
  if (guestName && guestName.trim()) {
    url.searchParams.set('to', guestName.trim());
  }
  return url.toString();
}

export function buildShortWhatsAppMessage(data: InvitationData, shortUrl: string): string {
  const isCouple = data.category === 'pernikahan' || data.category === 'lamaran';
  const names = isCouple ? `${data.primaryName} & ${data.secondaryName}` : data.primaryName;
  const guest = data.activeGuestName?.trim() || 'Bapak/Ibu/Saudara/i';
  const dateText = formatTanggalIndo(data.eventDate);

  const intro = `Yth. ${guest}, kami mengundang Anda ke acara ${data.eventTitle} (${names}) pada ${dateText}.`;
  const introWords = intro.split(/\s+/).filter(Boolean);
  const maxIntroWords = 44;
  const trimmedIntro =
    introWords.length > maxIntroWords
      ? `${introWords.slice(0, maxIntroWords).join(' ')}...`
      : intro;

  return `${trimmedIntro}\n\nBuka undangan: ${shortUrl}\nTerima kasih.`;
}

export async function uploadMediaToServer(file: File): Promise<{ url: string; filename: string }> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });

  const resp = await fetch('/api/media', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      mimeType: file.type || (file.name.endsWith('.mp3') ? 'audio/mpeg' : 'audio/mp4'),
      dataBase64,
    }),
  });

  if (resp.status === 401) {
    onUnauthorizedHandler?.();
    throw new Error('Sesi masuk telah berakhir. Silakan masuk kembali.');
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: 'Gagal mengunggah file.' }));
    throw new Error(err.error || 'Gagal mengunggah file.');
  }

  return (await resp.json()) as { url: string; filename: string };
}

export async function saveInvitationToServer(data: InvitationData): Promise<string | null> {
  if (!inMemoryAuthToken) return null;
  try {
    const resp = await fetch('/api/invitations', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ id: data.id, data }),
    });
    if (resp.status === 401) {
      onUnauthorizedHandler?.();
      return null;
    }
    if (!resp.ok) return null;
    const json = (await resp.json()) as { id?: string };
    return json.id || data.id;
  } catch {
    return null;
  }
}

export async function loadInvitationFromServer(id: string): Promise<Partial<InvitationData> | null> {
  try {
    const win = window as unknown as {
      __AKSARA_PRELOAD_ID__?: string;
      __AKSARA_PRELOAD__?: Promise<Partial<InvitationData> | null>;
    };
    if (win.__AKSARA_PRELOAD_ID__ === id && win.__AKSARA_PRELOAD__) {
      const preloaded = await win.__AKSARA_PRELOAD__;
      win.__AKSARA_PRELOAD__ = undefined;
      if (preloaded) return preloaded;
    }

    const resp = await fetch(`/api/invitations/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { data?: Partial<InvitationData> };
    return json.data || null;
  } catch {
    return null;
  }
}

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function generateQrDataUrl(text: string, darkColor = '#1C1917'): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 240,
      margin: 1,
      color: {
        dark: darkColor,
        light: '#00000000',
      },
    });
  } catch {
    return '';
  }
}

export function downloadCalendarIcs(data: InvitationData) {
  const cleanDate = (data.eventDate || '2027-06-19').replace(/-/g, '');
  const summary =
    data.category === 'pernikahan' || data.category === 'lamaran'
      ? `${data.eventTitle}: ${data.primaryName} & ${data.secondaryName}`
      : `${data.eventTitle} - ${data.primaryName}`;
  const location = `${data.session1Venue}, ${data.session1Address}`.replace(/,/g, '\\,');
  const description = `${data.openingGreeting} ${data.session1Title} (${data.session1Time})`.replace(/\n/g, '\\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aksara Atelier//Undangan Digital//ID',
    'BEGIN:VEVENT',
    `UID:${data.id}-${cleanDate}@aksaraatelier.id`,
    `DTSTAMP:${cleanDate}T010000Z`,
    `DTSTART;VALUE=DATE:${cleanDate}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `undangan-${data.primaryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export async function exportInvitationToPng(data: InvitationData, side: 'front' | 'back' = 'front') {
  const template = DESIGN_TEMPLATES.find((t) => t.id === data.templateId) || DESIGN_TEMPLATES[0];
  const paper = PAPER_MATERIALS.find((p) => p.id === data.paperId) || PAPER_MATERIALS[0];

  const isSquare = data.formatId === 'square-15';
  const width = 1240;
  const height = isSquare ? 1240 : 1754;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bgColor = data.usePaperColorOverlay && paper.isKraft ? paper.swatchColor : data.customBgColor || template.defaultBg;
  const inkColor = data.usePaperColorOverlay && paper.inkTextOverride ? paper.inkTextOverride : data.customInkColor || template.defaultInk;
  const accentColor = data.customAccentColor || template.defaultAccent;

  // Base fill
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper texture dots
  ctx.fillStyle = template.isDarkTheme ? 'rgba(255,255,255,0.025)' : 'rgba(60,45,30,0.025)';
  for (let i = 0; i < 1600; i++) {
    const rx = ((i * 73) % width);
    const ry = ((i * 137) % height);
    ctx.fillRect(rx, ry, 2, 2);
  }

  // Ornamental border frames
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, width - 112, height - 112);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(74, 74, width - 148, height - 148);
  ctx.globalAlpha = 1;

  // Corner geometric flourishes
  const corners = [
    [56, 56, 1, 1],
    [width - 56, 56, -1, 1],
    [56, height - 56, 1, -1],
    [width - 56, height - 56, -1, -1],
  ];
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 20, cy + dy * 52);
    ctx.lineTo(cx + dx * 20, cy + dy * 20);
    ctx.lineTo(cx + dx * 52, cy + dy * 20);
    ctx.stroke();
  });

  const centerX = width / 2;
  ctx.textAlign = 'center';

  if (side === 'front') {
    // Load photo if enabled
    let photoSrc = '';
    if (data.photoPreset === 'custom' && data.customPhotoDataUrl) {
      photoSrc = data.customPhotoDataUrl;
    } else if (data.photoPreset !== 'none' && data.photoPreset !== 'custom') {
      photoSrc = PHOTO_ASSETS[data.photoPreset].src;
    }

    let cursorY = 170;

    ctx.fillStyle = accentColor;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.eventTitle.toUpperCase(), centerX, cursorY);
    cursorY += 56;

    if (photoSrc) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.crossOrigin = 'anonymous';
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = photoSrc;
        });

        const frameW = 460;
        const frameH = isSquare ? 360 : 540;
        const fx = centerX - frameW / 2;
        const fy = cursorY;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(fx, fy, frameW, frameH, [230, 230, 12, 12]);
        ctx.clip();

        const imgAspect = img.width / img.height;
        const boxAspect = frameW / frameH;
        let drawW = frameW;
        let drawH = frameH;
        let drawX = fx;
        let drawY = fy;
        if (imgAspect > boxAspect) {
          drawW = frameH * imgAspect;
          drawX = fx - (drawW - frameW) / 2;
        } else {
          drawH = frameW / imgAspect;
          drawY = fy - (drawH - frameH) / 2;
        }
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(fx - 10, fy - 10, frameW + 20, frameH + 20, [240, 240, 16, 16]);
        ctx.stroke();

        cursorY += frameH + 100;
      } catch {
        cursorY += 80;
      }
    } else {
      cursorY += 160;
    }

    ctx.fillStyle = inkColor;
    ctx.font = '600 92px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(data.primaryName, centerX, cursorY);

    if (data.category === 'pernikahan' || data.category === 'lamaran') {
      cursorY += 66;
      ctx.fillStyle = accentColor;
      ctx.font = 'italic 52px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('&', centerX, cursorY);
      cursorY += 80;
      ctx.fillStyle = inkColor;
      ctx.font = '600 92px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(data.secondaryName, centerX, cursorY);
    } else if (data.secondaryName) {
      cursorY += 64;
      ctx.fillStyle = accentColor;
      ctx.font = 'italic 44px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(data.secondaryName, centerX, cursorY);
    }

    cursorY += 84;
    ctx.fillStyle = inkColor;
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(formatTanggalIndo(data.eventDate), centerX, cursorY);

    cursorY += 48;
    ctx.fillStyle = accentColor;
    ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.session1Venue, centerX, cursorY);

    if (data.activeGuestName) {
      const boxY = height - 245;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(centerX - 310, boxY, 620, 120);
      ctx.fillStyle = accentColor;
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('KEPADA YTH. BAPAK/IBU/SAUDARA/I', centerX, boxY + 42);
      ctx.fillStyle = inkColor;
      ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(data.activeGuestName, centerX, boxY + 88);
    }
  } else {
    // Back / Detail page
    let cursorY = 175;
    ctx.fillStyle = accentColor;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.eventTitle.toUpperCase(), centerX, cursorY);
    cursorY += 56;

    ctx.fillStyle = inkColor;
    ctx.font = '400 27px "Plus Jakarta Sans", sans-serif';
    cursorY = wrapCanvasText(ctx, data.openingGreeting, centerX, cursorY, width - 260, 40);
    cursorY += 40;

    ctx.fillStyle = inkColor;
    ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(data.primaryName, centerX, cursorY);
    cursorY += 36;
    ctx.fillStyle = accentColor;
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.primaryParents, centerX, cursorY);

    if (data.category === 'pernikahan' || data.category === 'lamaran') {
      cursorY += 58;
      ctx.fillStyle = accentColor;
      ctx.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('&', centerX, cursorY);
      cursorY += 58;
      ctx.fillStyle = inkColor;
      ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(data.secondaryName, centerX, cursorY);
      cursorY += 36;
      ctx.fillStyle = accentColor;
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(data.secondaryParents, centerX, cursorY);
    }

    cursorY += 74;
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(centerX - 180, cursorY);
    ctx.lineTo(centerX + 180, cursorY);
    ctx.stroke();
    ctx.globalAlpha = 1;
    cursorY += 64;

    ctx.fillStyle = accentColor;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.session1Title.toUpperCase(), centerX, cursorY);
    cursorY += 44;
    ctx.fillStyle = inkColor;
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${formatTanggalIndo(data.eventDate)} · ${data.session1Time}`, centerX, cursorY);
    cursorY += 40;
    ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${data.session1Venue} — ${data.session1Address}`, centerX, cursorY);

    if (data.enableSession2) {
      cursorY += 74;
      ctx.fillStyle = accentColor;
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(data.session2Title.toUpperCase(), centerX, cursorY);
      cursorY += 44;
      ctx.fillStyle = inkColor;
      ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${formatTanggalIndo(data.eventDate)} · ${data.session2Time}`, centerX, cursorY);
      cursorY += 40;
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${data.session2Venue} — ${data.session2Address}`, centerX, cursorY);
    }

    cursorY += 70;
    ctx.fillStyle = inkColor;
    ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
    wrapCanvasText(ctx, data.closingNote, centerX, cursorY, width - 280, 38);

    if (data.showQrOnPrint) {
      const qrData = await generateQrDataUrl(buildShareLink(data, data.activeGuestName), inkColor);
      if (qrData) {
        const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = qrData;
        });
        const qrSize = 150;
        ctx.drawImage(qrImg, centerX - qrSize / 2, height - 290, qrSize, qrSize);
        ctx.fillStyle = accentColor;
        ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PINDAI UNTUK PETA LOKASI & RSVP WEBSITE', centerX, height - 110);
      }
    }
  }

  const link = document.createElement('a');
  link.download = `undangan-${data.templateId}-${side}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface MusicPlaybackConfig {
  preset: MusicPresetId;
  instrument: MusicInstrumentId;
  tempoBpm: number;
  customNotes: string;
  customAudioUrl: string;
}

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function noteToFrequency(noteStr: string): number {
  const match = noteStr.trim().match(/^([A-Ga-g][#b]?)(\d)$/);
  if (!match) return 261.63;
  const rawPitch = match[1].charAt(0).toUpperCase() + match[1].slice(1);
  const octave = Number(match[2]);
  const semitone = NOTE_SEMITONES[rawPitch] ?? 0;
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Configurable Web Audio API & Custom Audio engine for Website Invitation mode
class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private step = 0;
  private active = false;
  private config: MusicPlaybackConfig = {
    preset: 'harp-klasik',
    instrument: 'sine',
    tempoBpm: 68,
    customNotes: 'C4, E4, G4, B4, C5, B4, G4, E4',
    customAudioUrl: '',
  };

  public configure(nextConfig: MusicPlaybackConfig) {
    const changed =
      this.config.preset !== nextConfig.preset ||
      this.config.instrument !== nextConfig.instrument ||
      this.config.tempoBpm !== nextConfig.tempoBpm ||
      this.config.customNotes !== nextConfig.customNotes ||
      this.config.customAudioUrl !== nextConfig.customAudioUrl;

    this.config = { ...nextConfig };
    if (changed && this.active) {
      this.stop();
      this.start(this.config);
    }
  }

  public start(nextConfig?: MusicPlaybackConfig) {
    if (nextConfig) {
      this.config = { ...nextConfig };
    }
    this.stop();
    this.active = true;

    if (this.config.preset === 'custom-audio' && this.config.customAudioUrl) {
      const audio = new Audio(this.config.customAudioUrl);
      audio.preload = 'auto';
      audio.loop = true;
      audio.volume = 0.65;
      audio.play().catch(() => {});
      this.audioEl = audio;
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const parsedNotes = this.config.customNotes
      .split(/[\s,;]+/)
      .map((n) => n.trim())
      .filter(Boolean)
      .map(noteToFrequency);

    const freqs = parsedNotes.length > 0 ? parsedNotes : [261.63, 329.63, 392.0, 493.88];
    const intervalMs = Math.max(280, Math.round((60 / Math.max(40, Math.min(180, this.config.tempoBpm))) * 1000));

    const playNote = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = freqs[this.step % freqs.length];
      const instrument = this.config.instrument;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (instrument === 'triangle') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.075, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      } else if (instrument === 'bell') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const harmonic = this.ctx.createOscillator();
        const harmonicGain = this.ctx.createGain();
        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(freq * 2.0, now);
        harmonicGain.gain.setValueAtTime(0.0001, now);
        harmonicGain.gain.exponentialRampToValueAtTime(0.025, now + 0.02);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        harmonic.connect(harmonicGain);
        harmonicGain.connect(this.ctx.destination);
        harmonic.start(now);
        harmonic.stop(now + 1.2);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.065, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
      } else if (instrument === 'warm-pad') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const detuneOsc = this.ctx.createOscillator();
        const detuneGain = this.ctx.createGain();
        detuneOsc.type = 'triangle';
        detuneOsc.frequency.setValueAtTime(freq * 1.003, now);
        detuneGain.gain.setValueAtTime(0.0001, now);
        detuneGain.gain.exponentialRampToValueAtTime(0.03, now + 0.45);
        detuneGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        detuneOsc.connect(detuneGain);
        detuneGain.connect(this.ctx.destination);
        detuneOsc.start(now);
        detuneOsc.stop(now + 2.7);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      }

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 2.7);
      this.step += 1;
    };

    playNote();
    this.timer = window.setInterval(playNote, intervalMs);
  }

  public stop() {
    this.active = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const ambientMusic = new AmbientMusicEngine();
