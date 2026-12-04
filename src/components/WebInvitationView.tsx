import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Gift,
  MapPin,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DESIGN_TEMPLATES,
  MUSIC_PRESETS,
  PHOTO_ASSETS,
  formatTanggalIndo,
} from '../data/catalog';
import { InvitationData, RsvpEntry } from '../types/invitation';
import {
  ambientMusic,
  buildShareLink,
  buildShortWhatsAppMessage,
  copyTextSafe,
  downloadCalendarIcs,
  saveInvitationToServer,
} from '../utils/shareAndExport';
import { OrnamentFrame } from './OrnamentFrame';

interface WebInvitationViewProps {
  data: InvitationData;
  rsvps: RsvpEntry[];
  onAddRsvp: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => void;
  isPublicGuestMode?: boolean;
  onRequestRefresh?: () => void;
}

export const WebInvitationView: React.FC<WebInvitationViewProps> = ({
  data,
  rsvps,
  onAddRsvp,
  isPublicGuestMode = false,
  onRequestRefresh,
}) => {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [isFullscreen, setIsFullscreen] = useState(isPublicGuestMode);
  const [isOpened, setIsOpened] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(data.activeGuestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<'hadir' | 'ragu' | 'berhalangan'>('hadir');
  const [rsvpPax, setRsvpPax] = useState(2);
  const [rsvpMsg, setRsvpMsg] = useState('');
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);

  // Countdown state
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  const template = DESIGN_TEMPLATES.find((t) => t.id === data.templateId) || DESIGN_TEMPLATES[0];
  const isCouple = data.category === 'pernikahan' || data.category === 'lamaran';

  const bgColor = data.customBgColor || template.defaultBg;
  const inkColor = data.customInkColor || template.defaultInk;
  const accentColor = data.customAccentColor || template.defaultAccent;

  const fontClass =
    data.fontStyle === 'playfair'
      ? 'font-playfair'
      : data.fontStyle === 'fraunces'
        ? 'font-fraunces'
        : data.fontStyle === 'jakarta'
          ? 'font-ui'
          : 'font-cormorant';

  let photoSrc = '';
  if (data.photoPreset === 'custom' && data.customPhotoDataUrl) {
    photoSrc = data.customPhotoDataUrl;
  } else if (data.photoPreset !== 'none' && data.photoPreset !== 'custom') {
    photoSrc = PHOTO_ASSETS[data.photoPreset].src;
  }

  useEffect(() => {
    const updateCountdown = () => {
      const target = new Date(`${data.eventDate || '2027-06-19'}T08:00:00`).getTime();
      const now = Date.now();
      const diff = Math.max(0, target - now);
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [data.eventDate]);

  useEffect(() => {
    ambientMusic.configure({
      preset: data.musicPreset,
      instrument: data.musicInstrument,
      tempoBpm: data.musicTempoBpm,
      customNotes: data.customMelodyNotes,
      customAudioUrl: data.customAudioUrl,
    });
  }, [
    data.musicPreset,
    data.musicInstrument,
    data.musicTempoBpm,
    data.customMelodyNotes,
    data.customAudioUrl,
  ]);

  useEffect(() => {
    return () => {
      ambientMusic.stop();
    };
  }, []);

  const musicConfig = {
    preset: data.musicPreset,
    instrument: data.musicInstrument,
    tempoBpm: data.musicTempoBpm,
    customNotes: data.customMelodyNotes,
    customAudioUrl: data.customAudioUrl,
  };

  const toggleMusic = () => {
    if (musicPlaying) {
      ambientMusic.stop();
      setMusicPlaying(false);
    } else {
      ambientMusic.start(musicConfig);
      setMusicPlaying(true);
    }
  };

  const handleOpenInvitation = () => {
    setIsOpened(true);
    if (data.enableMusic && !musicPlaying) {
      ambientMusic.start(musicConfig);
      setMusicPlaying(true);
    }
  };

  const activeMusicLabel =
    data.musicPreset === 'custom-audio'
      ? data.customAudioName || (data.customAudioUrl ? 'Musik Kustom' : 'Belum ada file musik')
      : MUSIC_PRESETS.find((m) => m.id === data.musicPreset)?.name || 'Harpa Klasik';

  const handleCopyLink = async () => {
    await saveInvitationToServer(data);
    const freshUrl = buildShareLink(data, data.activeGuestName);
    await copyTextSafe(freshUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyWhatsApp = async () => {
    await saveInvitationToServer(data);
    const freshUrl = buildShareLink(data, data.activeGuestName);
    const freshMsg = buildShortWhatsAppMessage(data, freshUrl);
    await copyTextSafe(freshMsg);
    setCopiedWa(true);
    window.setTimeout(() => setCopiedWa(false), 2000);
  };

  const handleCopyBank = async () => {
    await copyTextSafe(data.accountNumber);
    setCopiedBank(true);
    window.setTimeout(() => setCopiedBank(false), 2000);
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    onAddRsvp({
      guestName: rsvpName.trim(),
      status: rsvpStatus,
      pax: rsvpStatus === 'hadir' ? rsvpPax : 0,
      message: rsvpMsg.trim() || 'Selamat berbahagia dan semoga acara berjalan lancar.',
    });
    setRsvpMsg('');
    setRsvpSubmitted(true);
    window.setTimeout(() => setRsvpSubmitted(false), 3000);
  };

  const showMobileShell = !isFullscreen && viewportMode === 'mobile';

  return (
    <div
      className={`${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto' : 'flex flex-1 flex-col overflow-hidden'
      } bg-[#ECE8E1]`}
    >
      {/* Studio Website Control Bar (Hidden in Public Shared Link Mode) */}
      {!isPublicGuestMode && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-6 py-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setViewportMode('mobile');
                }}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  !isFullscreen && viewportMode === 'mobile'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Ponsel (390px)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setViewportMode('desktop');
                }}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  !isFullscreen && viewportMode === 'desktop'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Layar Lebar
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0 hover:bg-stone-50"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Tutup Layar Penuh
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Pratinjau Layar Penuh
                </>
              )}
            </button>

            <span className="hidden max-w-[200px] truncate text-[11px] text-stone-500 xl:inline">
              {data.enableMusic ? `Nada: ${activeMusicLabel}` : 'Musik nonaktif'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 whitespace-nowrap shrink-0 hover:bg-stone-50"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedLink ? 'Tautan Disalin' : 'Salin Link Undangan'}
            </button>

            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-stone-800"
            >
              {copiedWa ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedWa ? 'Pesan WA Disalin' : 'Salin Teks WhatsApp'}
            </button>

            {onRequestRefresh && (
              <button
                type="button"
                onClick={onRequestRefresh}
                className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 whitespace-nowrap shrink-0 hover:bg-stone-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            )}
          </div>
        </div>
      )}

      {!isPublicGuestMode &&
        typeof window !== 'undefined' &&
        window.location.hostname.startsWith('ais-dev-') && (
          <div className="border-b border-amber-200 bg-amber-50/90 px-6 py-2 text-[11.5px] text-amber-900">
            <span className="font-semibold">Info Pratinjau Privat:</span> Domain <span className="font-mono-tabular">ais-dev</span> hanya bisa dibuka oleh akun Google Anda (akan muncul Error 403 di browser lain). Untuk membagikan ke tamu, lakukan <span className="font-semibold">Deploy / Share App</span> terlebih dahulu lalu buka aplikasi melalui URL publik sebelum menyalin tautan.
          </div>
        )}

      {/* Web Invitation Viewport Container */}
      <div className="flex flex-1 justify-center overflow-y-auto p-4 sm:p-6">
        <div
          className={`relative transition-all duration-200 ${
            showMobileShell
              ? 'h-[760px] w-[390px] overflow-y-auto rounded-[28px] border-[8px] border-stone-900 shadow-2xl'
              : isFullscreen
                ? 'min-h-screen w-full max-w-3xl shadow-xl'
                : 'w-full max-w-3xl overflow-y-auto rounded-lg border border-stone-300 shadow-xl'
          }`}
          style={{ backgroundColor: bgColor, color: inkColor }}
        >
          {/* Floating Ambient Audio Button */}
          {isOpened && data.enableMusic && (
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={musicPlaying ? 'Matikan musik latar' : 'Putar musik latar'}
              className="sticky top-4 right-4 z-30 float-right m-4 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-transform hover:scale-105"
              style={{
                borderColor: `${accentColor}66`,
                backgroundColor: template.isDarkTheme ? 'rgba(17,24,39,0.75)' : 'rgba(255,255,255,0.85)',
                color: accentColor,
              }}
            >
              {musicPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}

          {/* Opening Envelope / Cover Screen */}
          {!isOpened ? (
            <div className="relative flex min-h-full flex-col items-center justify-between px-8 py-14 text-center">
              <OrnamentFrame type={template.ornamentType} accentColor={accentColor} />

              <div className="relative z-10 space-y-2">
                <p
                  className="text-[11px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: accentColor }}
                >
                  {data.eventTitle}
                </p>
              </div>

              <div className="relative z-10 flex flex-col items-center space-y-5 py-6">
                {photoSrc && (
                  <div
                    className="h-52 w-40 overflow-hidden rounded-t-full border p-1"
                    style={{ borderColor: `${accentColor}66` }}
                  >
                    <img
                      src={photoSrc}
                      alt={data.primaryName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-t-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <h1 className={`${fontClass} text-4xl font-semibold tracking-tight text-balance`}>
                    {data.primaryName}
                  </h1>
                  {isCouple ? (
                    <>
                      <p className={`${fontClass} text-2xl italic`} style={{ color: accentColor }}>
                        &amp;
                      </p>
                      <h1 className={`${fontClass} text-4xl font-semibold tracking-tight text-balance`}>
                        {data.secondaryName}
                      </h1>
                    </>
                  ) : (
                    data.secondaryName && (
                      <p className={`${fontClass} text-xl italic`} style={{ color: accentColor }}>
                        {data.secondaryName}
                      </p>
                    )
                  )}
                </div>

                <p className="text-xs font-medium tracking-wide opacity-80">
                  {formatTanggalIndo(data.eventDate)}
                </p>
              </div>

              <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-4">
                <div
                  className="w-full border px-4 py-3"
                  style={{ borderColor: `${accentColor}45` }}
                >
                  <p className="text-[10px] tracking-[0.16em] uppercase opacity-70">
                    Kepada Yth. Bapak/Ibu/Saudara/i
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {data.activeGuestName || 'Tamu Undangan'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className="w-full rounded-md px-6 py-3 text-xs font-semibold tracking-wider uppercase transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: accentColor,
                    color: '#FFFFFF',
                  }}
                >
                  Buka Undangan
                </button>
              </div>
            </div>
          ) : (
            /* Opened Interactive Web Invitation Flow */
            <div className="relative space-y-12 px-7 py-12 text-center sm:px-12">
              {/* Hero Header */}
              <section className="space-y-4 pt-2">
                <p
                  className="text-[11px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: accentColor }}
                >
                  {data.eventTitle}
                </p>
                <h1 className={`${fontClass} text-4xl font-semibold text-balance sm:text-5xl`}>
                  {data.primaryName}
                  {isCouple && (
                    <>
                      <span className="mx-3 italic" style={{ color: accentColor }}>
                        &amp;
                      </span>
                      {data.secondaryName}
                    </>
                  )}
                </h1>
                <p className="mx-auto max-w-md text-xs leading-relaxed opacity-80">
                  {data.quoteText}
                </p>

                {photoSrc && (
                  <div
                    className="mx-auto mt-4 h-72 w-full max-w-sm overflow-hidden rounded-t-[140px] border p-1.5"
                    style={{ borderColor: `${accentColor}55` }}
                  >
                    <img
                      src={photoSrc}
                      alt={data.primaryName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-t-[132px] object-cover"
                    />
                  </div>
                )}
              </section>

              {/* Live Countdown */}
              <section
                className="mx-auto max-w-md border-y py-6"
                style={{ borderColor: `${accentColor}35` }}
              >
                <p
                  className="mb-4 text-[11px] font-semibold tracking-[0.18em] uppercase"
                  style={{ color: accentColor }}
                >
                  Menuju Hari Bahagia
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Hari', val: timeLeft.days },
                    { label: 'Jam', val: timeLeft.hours },
                    { label: 'Menit', val: timeLeft.minutes },
                    { label: 'Detik', val: timeLeft.seconds },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="border py-3"
                      style={{ borderColor: `${accentColor}30` }}
                    >
                      <div className={`${fontClass} font-mono-tabular text-2xl font-semibold`}>
                        {String(item.val).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] tracking-wider uppercase opacity-70">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Hosts / Parents Details */}
              <section className="mx-auto max-w-md space-y-5">
                <p className="text-xs leading-relaxed opacity-85">{data.openingGreeting}</p>
                <div className="space-y-4 py-2">
                  <div>
                    <h2 className={`${fontClass} text-2xl font-semibold`}>{data.primaryName}</h2>
                    <p className="text-xs opacity-75">{data.primaryParents}</p>
                  </div>
                  {isCouple && (
                    <>
                      <p className={`${fontClass} text-xl italic`} style={{ color: accentColor }}>
                        &amp;
                      </p>
                      <div>
                        <h2 className={`${fontClass} text-2xl font-semibold`}>
                          {data.secondaryName}
                        </h2>
                        <p className="text-xs opacity-75">{data.secondaryParents}</p>
                      </div>
                    </>
                  )}
                </div>
              </section>

              {/* Event Schedule Cards */}
              <section className="mx-auto max-w-md space-y-4">
                <div
                  className="space-y-2 border p-6"
                  style={{ borderColor: `${accentColor}45` }}
                >
                  <p
                    className="text-xs font-semibold tracking-[0.16em] uppercase"
                    style={{ color: accentColor }}
                  >
                    {data.session1Title}
                  </p>
                  <p className="text-sm font-semibold">{formatTanggalIndo(data.eventDate)}</p>
                  <p className="text-xs opacity-85">{data.session1Time}</p>
                  <p className="pt-1 text-sm font-medium">{data.session1Venue}</p>
                  <p className="text-xs opacity-75">{data.session1Address}</p>
                </div>

                {data.enableSession2 && (
                  <div
                    className="space-y-2 border p-6"
                    style={{ borderColor: `${accentColor}45` }}
                  >
                    <p
                      className="text-xs font-semibold tracking-[0.16em] uppercase"
                      style={{ color: accentColor }}
                    >
                      {data.session2Title}
                    </p>
                    <p className="text-sm font-semibold">{formatTanggalIndo(data.eventDate)}</p>
                    <p className="text-xs opacity-85">{data.session2Time}</p>
                    <p className="pt-1 text-sm font-medium">{data.session2Venue}</p>
                    <p className="text-xs opacity-75">{data.session2Address}</p>
                  </div>
                )}

                {data.dressCode && (
                  <p className="text-xs opacity-80">
                    Dress Code: <span className="font-semibold">{data.dressCode}</span>
                  </p>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <a
                    href={data.mapsUrl || 'https://maps.google.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-80"
                    style={{ borderColor: accentColor, color: accentColor }}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Buka Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadCalendarIcs(data)}
                    className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: accentColor }}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Simpan ke Kalender
                  </button>
                </div>
              </section>

              {/* Digital Gift */}
              {data.enableDigitalGift && (
                <section
                  className="mx-auto max-w-md space-y-3 border p-6"
                  style={{ borderColor: `${accentColor}40` }}
                >
                  <div className="flex items-center justify-center gap-2" style={{ color: accentColor }}>
                    <Gift className="h-4 w-4" />
                    <span className="text-xs font-semibold tracking-[0.16em] uppercase">
                      Tanda Kasih &amp; Amplop Digital
                    </span>
                  </div>
                  <p className="text-xs opacity-80">
                    Doa restu Anda merupakan karunia terindah. Bagi yang ingin mengirimkan tanda kasih, dapat melalui rekening berikut:
                  </p>
                  <div className="pt-1">
                    <p className="text-xs font-semibold">{data.bankName}</p>
                    <p className="font-mono-tabular mt-0.5 text-lg font-semibold tracking-wide">
                      {data.accountNumber}
                    </p>
                    <p className="text-xs opacity-75">a.n. {data.accountHolder}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBank}
                    className="inline-flex items-center gap-1.5 rounded border px-3.5 py-1.5 text-xs font-medium"
                    style={{ borderColor: `${accentColor}66` }}
                  >
                    {copiedBank ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedBank ? 'Nomor Rekening Disalin' : 'Salin Nomor Rekening'}
                  </button>
                </section>
              )}

              {/* RSVP & Guestbook */}
              <section className="mx-auto max-w-md space-y-5 border-t pt-8" style={{ borderColor: `${accentColor}35` }}>
                <div>
                  <h3 className={`${fontClass} text-2xl font-semibold`}>
                    Konfirmasi Kehadiran &amp; Ucapan
                  </h3>
                  <p className="mt-1 text-xs opacity-75">
                    Mohon konfirmasi kehadiran serta tinggalkan doa terbaik Anda.
                  </p>
                </div>

                <form onSubmit={handleRsvpSubmit} className="space-y-3 text-left">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium opacity-80">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Nama Anda"
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-xs focus:outline-none"
                      style={{ borderColor: `${accentColor}55` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium opacity-80">
                        Kehadiran
                      </label>
                      <select
                        value={rsvpStatus}
                        onChange={(e) =>
                          setRsvpStatus(e.target.value as 'hadir' | 'ragu' | 'berhalangan')
                        }
                        className="w-full rounded-md border bg-transparent px-2.5 py-2 text-xs focus:outline-none"
                        style={{ borderColor: `${accentColor}55` }}
                      >
                        <option value="hadir" className="text-stone-900">Hadir</option>
                        <option value="ragu" className="text-stone-900">Masih Ragu</option>
                        <option value="berhalangan" className="text-stone-900">Berhalangan</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium opacity-80">
                        Jumlah Tamu
                      </label>
                      <select
                        value={rsvpPax}
                        disabled={rsvpStatus !== 'hadir'}
                        onChange={(e) => setRsvpPax(Number(e.target.value))}
                        className="w-full rounded-md border bg-transparent px-2.5 py-2 text-xs focus:outline-none disabled:opacity-50"
                        style={{ borderColor: `${accentColor}55` }}
                      >
                        <option value={1} className="text-stone-900">1 Orang</option>
                        <option value={2} className="text-stone-900">2 Orang</option>
                        <option value={3} className="text-stone-900">3 Orang</option>
                        <option value={4} className="text-stone-900">4 Orang</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium opacity-80">
                      Ucapan &amp; Doa
                    </label>
                    <textarea
                      rows={3}
                      value={rsvpMsg}
                      onChange={(e) => setRsvpMsg(e.target.value)}
                      placeholder="Tuliskan ucapan dan doa..."
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-xs focus:outline-none"
                      style={{ borderColor: `${accentColor}55` }}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-md py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: accentColor }}
                  >
                    {rsvpSubmitted ? 'Ucapan Terkirim — Terima Kasih!' : 'Kirim Konfirmasi & Ucapan'}
                  </button>
                </form>

                {/* Wishes List */}
                <div className="space-y-2.5 pt-2 text-left">
                  {rsvps.map((item) => (
                    <div
                      key={item.id}
                      className="border p-3 text-xs"
                      style={{ borderColor: `${accentColor}30` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{item.guestName}</span>
                        <span className="text-[10.5px] opacity-75">
                          {item.status === 'hadir'
                            ? `Hadir (${item.pax} org)`
                            : item.status === 'ragu'
                              ? 'Masih Ragu'
                              : 'Berhalangan'}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed opacity-85">{item.message}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Closing Footer */}
              <footer className="space-y-3 border-t pt-6 text-xs opacity-80" style={{ borderColor: `${accentColor}30` }}>
                <p className={`${fontClass} text-sm italic`}>{data.closingNote}</p>
              </footer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
