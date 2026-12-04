import React, { useEffect, useState } from 'react';
import { Check, LogOut, Music, Play, Plus, Square, Trash2, Upload } from 'lucide-react';
import {
  AVAILABLE_NOTES,
  CARD_FORMATS,
  CATEGORY_SAMPLE_COPY,
  DESIGN_TEMPLATES,
  EVENT_CATEGORIES,
  FINISHING_OPTIONS,
  MUSIC_INSTRUMENTS,
  MUSIC_PRESETS,
  PAPER_MATERIALS,
  PHOTO_ASSETS,
  calculatePrintEstimate,
  formatRupiah,
} from '../data/catalog';
import {
  EventCategory,
  FontStyleId,
  GuestItem,
  InvitationData,
  MusicPresetId,
  PhotoPresetId,
} from '../types/invitation';
import { ambientMusic, uploadMediaToServer } from '../utils/shareAndExport';

export type EditorSection = 'design' | 'content' | 'material' | 'music' | 'guests';

interface EditorPanelProps {
  activeSection: EditorSection;
  onSectionChange: (s: EditorSection) => void;
  data: InvitationData;
  onChange: (patch: Partial<InvitationData>) => void;
  guests: GuestItem[];
  onAddGuest: (name: string, group: string) => void;
  onRemoveGuest: (id: string) => void;
  developerUsername?: string;
  onSignOut?: () => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  activeSection,
  onSectionChange,
  data,
  onChange,
  guests,
  onAddGuest,
  onRemoveGuest,
  developerUsername,
  onSignOut,
}) => {
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState('Keluarga');
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioUploadError, setAudioUploadError] = useState('');

  const estimate = calculatePrintEstimate(data);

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

  const handleToggleMusicPreview = () => {
    if (isPreviewPlaying) {
      ambientMusic.stop();
      setIsPreviewPlaying(false);
    } else {
      ambientMusic.start({
        preset: data.musicPreset,
        instrument: data.musicInstrument,
        tempoBpm: data.musicTempoBpm,
        customNotes: data.customMelodyNotes,
        customAudioUrl: data.customAudioUrl,
      });
      setIsPreviewPlaying(true);
    }
  };

  const handleMusicPresetSelect = (presetId: MusicPresetId) => {
    const preset = MUSIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (presetId === 'custom-audio') {
      onChange({ musicPreset: presetId });
      return;
    }
    onChange({
      musicPreset: presetId,
      musicInstrument: preset.defaultInstrument,
      musicTempoBpm: preset.defaultTempoBpm,
      customMelodyNotes: preset.defaultNotes,
    });
  };

  const handleCustomAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioUploadError('');
    setAudioUploading(true);

    // Immediate local preview while uploading
    const tempUrl = URL.createObjectURL(file);
    onChange({
      enableMusic: true,
      musicPreset: 'custom-audio',
      customAudioUrl: tempUrl,
      customAudioName: file.name,
    });

    try {
      const uploaded = await uploadMediaToServer(file);
      URL.revokeObjectURL(tempUrl);
      onChange({
        enableMusic: true,
        musicPreset: 'custom-audio',
        customAudioUrl: uploaded.url,
        customAudioName: file.name,
      });
    } catch (err) {
      setAudioUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah audio ke server.'
      );
    } finally {
      setAudioUploading(false);
    }
  };

  const activeNotesList = data.customMelodyNotes
    .split(/[\s,;]+/)
    .map((n) => n.trim())
    .filter(Boolean);

  const handleAppendNote = (note: string) => {
    const next = [...activeNotesList, note].join(', ');
    onChange({
      musicPreset: 'custom-notes',
      customMelodyNotes: next,
    });
  };

  const handleRemoveNoteAt = (index: number) => {
    const next = activeNotesList.filter((_, idx) => idx !== index);
    onChange({
      musicPreset: 'custom-notes',
      customMelodyNotes: next.join(', '),
    });
  };

  const handleCategorySwitch = (category: EventCategory) => {
    const sample = CATEGORY_SAMPLE_COPY[category];
    onChange({
      category,
      ...sample,
    });
  };

  const handleTemplateSelect = (templateId: InvitationData['templateId']) => {
    const tpl = DESIGN_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    onChange({
      templateId: tpl.id,
      customBgColor: tpl.defaultBg,
      customInkColor: tpl.defaultInk,
      customAccentColor: tpl.defaultAccent,
      fontStyle: tpl.defaultFont,
      photoPreset: data.photoPreset === 'custom' ? 'custom' : tpl.defaultPhoto,
    });
  };

  const handleCustomPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          photoPreset: 'custom',
          customPhotoDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);

    try {
      const uploaded = await uploadMediaToServer(file);
      onChange({
        photoPreset: 'custom',
        customPhotoDataUrl: uploaded.url,
      });
    } catch {
      // keep local data URL fallback if upload fails
    }
  };

  const sections: { id: EditorSection; label: string }[] = [
    { id: 'design', label: 'Desain' },
    { id: 'content', label: 'Isi Teks' },
    { id: 'material', label: 'Bahan' },
    { id: 'music', label: 'Nada' },
    { id: 'guests', label: 'Tamu' },
  ];

  const isCouple = data.category === 'pernikahan' || data.category === 'lamaran';

  return (
    <aside className="no-print flex h-full w-full flex-col border-r border-stone-200 bg-white lg:w-[410px] lg:shrink-0">
      {/* Sub-tabs inside Editor */}
      <div className="flex justify-between border-b border-stone-200 px-4 pt-3">
        {sections.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSectionChange(sec.id)}
              className={`relative pb-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-stone-900' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {sec.label}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#9A7B4F]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Editor Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {activeSection === 'design' && (
          <>
            {/* Event Category */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                  Jenis Acara
                </h3>
                <span className="text-[11px] text-stone-400">Otomatis sesuaikan teks</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {EVENT_CATEGORIES.map((cat) => {
                  const selected = data.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySwitch(cat.id)}
                      className={`rounded-md border px-3 py-2 text-left transition-colors ${
                        selected
                          ? 'border-[#9A7B4F] bg-[#9A7B4F]/8 text-stone-900'
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                      }`}
                    >
                      <div className="text-xs font-semibold">{cat.label}</div>
                      <div className="truncate text-[10.5px] text-stone-500">{cat.shortDesc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 8 Design Templates */}
            <div className="space-y-2.5 border-t border-stone-100 pt-5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                  Pilihan Desain ({DESIGN_TEMPLATES.length} Tema)
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {DESIGN_TEMPLATES.map((tpl) => {
                  const selected = data.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateSelect(tpl.id)}
                      className={`flex items-center gap-3 rounded-md border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-[#9A7B4F] bg-[#FBF8F3] ring-1 ring-[#9A7B4F]/30'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div
                        className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xs border border-stone-300/60"
                        style={{ backgroundColor: tpl.defaultBg, color: tpl.defaultAccent }}
                      >
                        <span className="font-cormorant text-base font-semibold">Aa</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-stone-900">
                            {tpl.name}
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#9A7B4F]" />}
                        </div>
                        <p className="truncate text-[11px] text-stone-500">{tpl.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography & Colors */}
            <div className="space-y-3 border-t border-stone-100 pt-5">
              <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Tipografi &amp; Warna Tinta
              </h3>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'cormorant', label: 'Cormorant Klasik' },
                    { id: 'playfair', label: 'Playfair Editorial' },
                    { id: 'fraunces', label: 'Fraunces Hangat' },
                    { id: 'jakarta', label: 'Jakarta Modern' },
                  ] as { id: FontStyleId; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onChange({ fontStyle: f.id })}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      data.fontStyle === f.id
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="flex flex-col gap-1 text-[11px] text-stone-600">
                  Latar Desain
                  <input
                    type="color"
                    value={data.customBgColor}
                    onChange={(e) => onChange({ customBgColor: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-stone-200 bg-white p-0.5"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-stone-600">
                  Warna Teks
                  <input
                    type="color"
                    value={data.customInkColor}
                    onChange={(e) => onChange({ customInkColor: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-stone-200 bg-white p-0.5"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-stone-600">
                  Ornamen/Aksen
                  <input
                    type="color"
                    value={data.customAccentColor}
                    onChange={(e) => onChange({ customAccentColor: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-stone-200 bg-white p-0.5"
                  />
                </label>
              </div>
            </div>

            {/* Cover Photo Selector */}
            <div className="space-y-2.5 border-t border-stone-100 pt-5">
              <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Foto / Ilustrasi Sampul
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PHOTO_ASSETS) as Exclude<PhotoPresetId, 'custom' | 'none'>[]).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChange({ photoPreset: key })}
                      className={`flex items-center gap-2 rounded-md border p-1.5 text-left transition-colors ${
                        data.photoPreset === key
                          ? 'border-[#9A7B4F] bg-[#9A7B4F]/10'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <img
                        src={PHOTO_ASSETS[key].src}
                        alt={PHOTO_ASSETS[key].label}
                        className="h-9 w-9 shrink-0 rounded-xs object-cover"
                      />
                      <span className="line-clamp-2 text-[10.5px] font-medium text-stone-700">
                        {PHOTO_ASSETS[key].label}
                      </span>
                    </button>
                  )
                )}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Unggah Foto Sendiri</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomPhotoUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChange({ photoPreset: 'none' })}
                  className={`rounded-md border px-3 py-2 text-xs font-medium ${
                    data.photoPreset === 'none'
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  Tanpa Foto
                </button>
              </div>
            </div>
          </>
        )}

        {activeSection === 'content' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">Judul Acara / Header</label>
              <input
                type="text"
                value={data.eventTitle}
                onChange={(e) => onChange({ eventTitle: e.target.value })}
                className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  {isCouple ? 'Mempelai / Pihak 1' : 'Nama Utama / Tuan Rumah'}
                </label>
                <input
                  type="text"
                  value={data.primaryName}
                  onChange={(e) => onChange({ primaryName: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  {isCouple ? 'Mempelai / Pihak 2' : 'Subjudul / Usia / Tema'}
                </label>
                <input
                  type="text"
                  value={data.secondaryName}
                  onChange={(e) => onChange({ secondaryName: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">
                {isCouple ? 'Orang Tua Pihak 1' : 'Penyelenggara / Keluarga'}
              </label>
              <input
                type="text"
                value={data.primaryParents}
                onChange={(e) => onChange({ primaryParents: e.target.value })}
                className="w-full rounded-md border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
              />
            </div>

            {isCouple && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">Orang Tua Pihak 2</label>
                <input
                  type="text"
                  value={data.secondaryParents}
                  onChange={(e) => onChange({ secondaryParents: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">Salam Pembuka</label>
              <textarea
                rows={2}
                value={data.openingGreeting}
                onChange={(e) => onChange({ openingGreeting: e.target.value })}
                className="w-full rounded-md border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">Kutipan / Doa</label>
              <textarea
                rows={2}
                value={data.quoteText}
                onChange={(e) => onChange({ quoteText: e.target.value })}
                className="w-full rounded-md border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
              />
            </div>

            {/* Date & Session 1 */}
            <div className="space-y-3 border-t border-stone-100 pt-4">
              <h4 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Waktu &amp; Lokasi Utama
              </h4>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-stone-600">Tanggal Acara</label>
                  <input
                    type="date"
                    value={data.eventDate}
                    onChange={(e) => onChange({ eventDate: e.target.value })}
                    className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-stone-600">Jam Sesi 1</label>
                  <input
                    type="text"
                    value={data.session1Time}
                    onChange={(e) => onChange({ session1Time: e.target.value })}
                    className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Nama Sesi 1</label>
                <input
                  type="text"
                  value={data.session1Title}
                  onChange={(e) => onChange({ session1Title: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Gedung / Tempat</label>
                <input
                  type="text"
                  value={data.session1Venue}
                  onChange={(e) => onChange({ session1Venue: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Alamat Lengkap</label>
                <input
                  type="text"
                  value={data.session1Address}
                  onChange={(e) => onChange({ session1Address: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                />
              </div>
            </div>

            {/* Session 2 Toggle */}
            <div className="space-y-3 border-t border-stone-100 pt-4">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">Sertakan Sesi 2 (Resepsi / Jamuan)</span>
                <input
                  type="checkbox"
                  checked={data.enableSession2}
                  onChange={(e) => onChange({ enableSession2: e.target.checked })}
                  className="h-4 w-4 accent-[#9A7B4F]"
                />
              </label>

              {data.enableSession2 && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Nama Sesi 2"
                      value={data.session2Title}
                      onChange={(e) => onChange({ session2Title: e.target.value })}
                      className="rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Jam Sesi 2"
                      value={data.session2Time}
                      onChange={(e) => onChange({ session2Time: e.target.value })}
                      className="rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Lokasi Sesi 2"
                    value={data.session2Venue}
                    onChange={(e) => onChange({ session2Venue: e.target.value })}
                    className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Extra Website & Print Details */}
            <div className="space-y-3 border-t border-stone-100 pt-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Tautan Google Maps</label>
                <input
                  type="url"
                  value={data.mapsUrl}
                  onChange={(e) => onChange({ mapsUrl: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Dress Code</label>
                <input
                  type="text"
                  value={data.dressCode}
                  onChange={(e) => onChange({ dressCode: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-stone-600">Ucapan Penutup</label>
                <textarea
                  rows={2}
                  value={data.closingNote}
                  onChange={(e) => onChange({ closingNote: e.target.value })}
                  className="w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between pt-1">
                <span className="text-xs font-semibold text-stone-700">Amplop Digital (Mode Website)</span>
                <input
                  type="checkbox"
                  checked={data.enableDigitalGift}
                  onChange={(e) => onChange({ enableDigitalGift: e.target.checked })}
                  className="h-4 w-4 accent-[#9A7B4F]"
                />
              </label>
              {data.enableDigitalGift && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nama Bank / E-Wallet"
                    value={data.bankName}
                    onChange={(e) => onChange({ bankName: e.target.value })}
                    className="rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Nomor Rekening"
                    value={data.accountNumber}
                    onChange={(e) => onChange({ accountNumber: e.target.value })}
                    className="rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Atas Nama"
                    value={data.accountHolder}
                    onChange={(e) => onChange({ accountHolder: e.target.value })}
                    className="col-span-2 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'material' && (
          <div className="space-y-5">
            {/* Paper Material Selection */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                  Bahan Kertas Undangan
                </h3>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-stone-600">
                  <input
                    type="checkbox"
                    checked={data.usePaperColorOverlay}
                    onChange={(e) => onChange({ usePaperColorOverlay: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#9A7B4F]"
                  />
                  Simulasi Warna Bahan
                </label>
              </div>

              <div className="space-y-2">
                {PAPER_MATERIALS.map((paper) => {
                  const selected = data.paperId === paper.id;
                  return (
                    <button
                      key={paper.id}
                      type="button"
                      onClick={() => onChange({ paperId: paper.id })}
                      className={`w-full rounded-md border p-3 text-left transition-all ${
                        selected
                          ? 'border-[#9A7B4F] bg-[#FBF8F3] ring-1 ring-[#9A7B4F]/30'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 h-10 w-10 shrink-0 rounded-xs border border-stone-300 ${paper.textureClass}`}
                          style={{ backgroundColor: paper.swatchColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-stone-900">
                              {paper.name}
                            </span>
                            <span className="font-mono-tabular text-[11px] font-medium text-stone-700">
                              {formatRupiah(paper.pricePerSheet)}/lbr
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-stone-500">
                            <span className="font-mono-tabular">{paper.gsm}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{paper.thicknessMm}</span>
                            <span aria-hidden="true">·</span>
                            <span>{paper.finishFeel}</span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-stone-600">
                            {paper.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card Size / Fold Format */}
            <div className="space-y-2.5 border-t border-stone-100 pt-4">
              <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Ukuran &amp; Bentuk Potongan
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CARD_FORMATS.map((fmt) => {
                  const selected = data.formatId === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => onChange({ formatId: fmt.id })}
                      className={`rounded-md border px-3 py-2 text-left transition-colors ${
                        selected
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="text-xs font-semibold">{fmt.name}</div>
                      <div className={`text-[10.5px] ${selected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {fmt.dimensionsLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Finishing Options */}
            <div className="space-y-2.5 border-t border-stone-100 pt-4">
              <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Finishing Cetak
              </h3>
              <div className="space-y-1.5">
                {FINISHING_OPTIONS.map((fin) => {
                  const selected = data.finishingId === fin.id;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => onChange({ finishingId: fin.id })}
                      className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left transition-colors ${
                        selected
                          ? 'border-[#9A7B4F] bg-[#9A7B4F]/10 text-stone-900'
                          : 'border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="pr-2">
                        <div className="text-xs font-semibold">{fin.name}</div>
                        <div className="text-[10.5px] text-stone-500">{fin.description}</div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[11px] font-medium text-stone-700">
                        {fin.extraCostPerPcs === 0 ? 'Termasuk' : `+${formatRupiah(fin.extraCostPerPcs)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Print Estimator */}
            <div className="space-y-3 rounded-md border border-stone-200 bg-stone-50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800">Jumlah Cetak (pcs)</span>
                <span className="font-mono-tabular text-sm font-semibold text-stone-900">
                  {data.printQuantity} lembar
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={1500}
                step={50}
                value={data.printQuantity}
                onChange={(e) => onChange({ printQuantity: Number(e.target.value) })}
                className="w-full accent-[#9A7B4F]"
              />
              <div className="space-y-1 border-t border-stone-200 pt-2.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Harga per lembar</span>
                  <span className="font-mono-tabular font-medium text-stone-900">
                    {formatRupiah(estimate.unitPrice)}
                  </span>
                </div>
                {estimate.discountPercent > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon kuantitas cetak</span>
                    <span className="font-mono-tabular font-medium">-{estimate.discountPercent}%</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-sm font-semibold text-stone-900">
                  <span>Estimasi Total Cetak</span>
                  <span className="font-mono-tabular">{formatRupiah(estimate.totalPrice)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'music' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-stone-800 uppercase">
                  Musik &amp; Nada Undangan Website
                </h3>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  Pilih melodi bawaan, edit susunan notasi, atau unggah lagu sendiri.
                </p>
              </div>
              <input
                type="checkbox"
                checked={data.enableMusic}
                aria-label="Aktifkan musik latar"
                onChange={(e) => onChange({ enableMusic: e.target.checked })}
                className="h-4 w-4 accent-[#9A7B4F]"
              />
            </div>

            {/* Live Audio Preview Button */}
            <button
              type="button"
              onClick={handleToggleMusicPreview}
              className={`flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors ${
                isPreviewPlaying
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-[#9A7B4F] bg-[#FBF8F3] text-stone-900 hover:bg-[#9A7B4F]/15'
              }`}
            >
              {isPreviewPlaying ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  Hentikan Pratinjau Nada
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Dengarkan Pratinjau Nada Sekarang
                </>
              )}
            </button>

            {/* Preset List */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Pilihan Nada &amp; Sumber Audio
              </h4>
              {MUSIC_PRESETS.map((preset) => {
                const selected = data.musicPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleMusicPresetSelect(preset.id)}
                    className={`w-full rounded-md border p-3 text-left transition-all ${
                      selected
                        ? 'border-[#9A7B4F] bg-[#FBF8F3] ring-1 ring-[#9A7B4F]/30'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold text-stone-900">
                        <Music className="h-3.5 w-3.5 text-[#9A7B4F]" />
                        {preset.name}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#9A7B4F]" />}
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">{preset.description}</p>
                  </button>
                );
              })}
            </div>

            {data.musicPreset === 'custom-audio' ? (
              <div className="space-y-3 border-t border-stone-100 pt-4">
                <h4 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                  Tambah File Musik Sendiri
                </h4>
                <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-stone-300 px-3 py-3 text-xs font-medium text-stone-700 hover:bg-stone-50">
                  <Upload className="h-4 w-4 text-[#9A7B4F]" />
                  <span className="truncate">
                    {audioUploading
                      ? 'Mengunggah file audio...'
                      : data.customAudioName
                        ? `Terpasang: ${data.customAudioName}`
                        : 'Unggah File MP3 / WAV / M4A'}
                  </span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleCustomAudioUpload}
                    className="hidden"
                  />
                </label>

                {audioUploadError && (
                  <p className="text-[11px] font-medium text-rose-600">{audioUploadError}</p>
                )}

                {data.customAudioUrl && !audioUploading && (
                  <p className="text-[11px] text-emerald-700">
                    Siap diputar di Undangan Website &amp; tautan yang dibagikan.
                  </p>
                )}

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-stone-600">
                    Atau masukkan URL file audio langsung (MP3 / OGG)
                  </label>
                  <input
                    type="url"
                    placeholder="https://contoh.com/lagu-pernikahan.mp3"
                    value={
                      data.customAudioUrl.startsWith('data:') ||
                      data.customAudioUrl.startsWith('blob:') ||
                      data.customAudioUrl.startsWith('/api/media/')
                        ? ''
                        : data.customAudioUrl
                    }
                    onChange={(e) =>
                      onChange({
                        enableMusic: true,
                        musicPreset: 'custom-audio',
                        customAudioUrl: e.target.value,
                        customAudioName: e.target.value ? 'Audio dari URL' : '',
                      })
                    }
                    className="w-full rounded-md border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                  />
                </div>

                {data.customAudioUrl && (
                  <button
                    type="button"
                    onClick={() => onChange({ customAudioUrl: '', customAudioName: '' })}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Hapus audio yang dipilih
                  </button>
                )}
              </div>
            ) : (
              /* Interactive Melody & Note Composer */
              <div className="space-y-4 border-t border-stone-100 pt-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                    Karakter Instrumen
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {MUSIC_INSTRUMENTS.map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => onChange({ musicInstrument: inst.id })}
                        className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          data.musicInstrument === inst.id
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 text-stone-700 hover:border-stone-300'
                        }`}
                      >
                        {inst.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-700">Tempo Kecepatan</span>
                    <span className="font-mono-tabular font-semibold text-stone-900">
                      {data.musicTempoBpm} BPM
                    </span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={140}
                    step={2}
                    value={data.musicTempoBpm}
                    onChange={(e) => onChange({ musicTempoBpm: Number(e.target.value) })}
                    className="w-full accent-[#9A7B4F]"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700">
                      Susunan Nada ({activeNotesList.length} ketukan)
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange({ customMelodyNotes: 'C4, E4, G4, B4' })}
                      className="text-[11px] font-medium text-stone-500 hover:text-stone-900"
                    >
                      Ringkas 4 Nada
                    </button>
                  </div>

                  {/* Active Sequence Chips (interactive buttons to remove a note) */}
                  <div className="flex flex-wrap gap-1.5 rounded-md border border-stone-200 bg-stone-50 p-2.5">
                    {activeNotesList.length === 0 ? (
                      <span className="text-[11px] text-stone-400">
                        Belum ada nada. Ketuk tombol not di bawah untuk menambah.
                      </span>
                    ) : (
                      activeNotesList.map((note, idx) => (
                        <button
                          key={`${note}-${idx}`}
                          type="button"
                          onClick={() => handleRemoveNoteAt(idx)}
                          title="Klik untuk hapus nada ini"
                          className="font-mono-tabular rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-medium text-stone-800 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                        >
                          {note} ×
                        </button>
                      ))
                    )}
                  </div>

                  {/* Add Note Keyboard */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] text-stone-500">
                      Tambah not ke urutan melodi:
                    </span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {AVAILABLE_NOTES.map((note) => (
                        <button
                          key={note}
                          type="button"
                          onClick={() => handleAppendNote(note)}
                          className="font-mono-tabular rounded border border-stone-200 bg-white py-1.5 text-[11px] font-medium text-stone-700 hover:border-[#9A7B4F] hover:bg-[#FBF8F3]"
                        >
                          +{note}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Direct Text Input for Custom Notes */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-stone-600">
                      Edit teks notasi langsung (pisahkan dengan koma):
                    </label>
                    <input
                      type="text"
                      value={data.customMelodyNotes}
                      onChange={(e) =>
                        onChange({
                          musicPreset: 'custom-notes',
                          customMelodyNotes: e.target.value,
                        })
                      }
                      placeholder="C4, E4, G4, B4, C5"
                      className="font-mono-tabular w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'guests' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">
                Label Tamu Aktif di Kartu (&ldquo;Kepada Yth.&rdquo;)
              </label>
              <input
                type="text"
                value={data.activeGuestName}
                onChange={(e) => onChange({ activeGuestName: e.target.value })}
                placeholder="Contoh: Bapak Budi Santoso & Ibu"
                className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
              />
              <p className="text-[11px] text-stone-500">
                Nama ini muncul langsung pada label undangan cetak dan tautan website tamu.
              </p>
            </div>

            <div className="space-y-2 border-t border-stone-100 pt-4">
              <h3 className="text-xs font-semibold tracking-wider text-stone-700 uppercase">
                Tambah ke Daftar Tamu
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nama lengkap tamu..."
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  className="flex-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs"
                />
                <select
                  value={newGuestGroup}
                  onChange={(e) => setNewGuestGroup(e.target.value)}
                  className="rounded-md border border-stone-200 px-2 py-1.5 text-xs text-stone-700"
                >
                  <option value="Keluarga">Keluarga</option>
                  <option value="Sahabat">Sahabat</option>
                  <option value="Rekan Kerja">Rekan Kerja</option>
                  <option value="VIP">VIP</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newGuestName.trim()) return;
                    onAddGuest(newGuestName.trim(), newGuestGroup);
                    setNewGuestName('');
                  }}
                  className="inline-flex items-center justify-center rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {guests.length === 0 ? (
                <div className="rounded-md border border-dashed border-stone-200 p-4 text-center text-xs text-stone-500">
                  Belum ada daftar tamu tersimpan. Tambahkan nama di atas untuk mencetak label atau mengirim tautan personal.
                </div>
              ) : (
                guests.map((g) => {
                  const isActive = data.activeGuestName === g.name;
                  return (
                    <div
                      key={g.id}
                      className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs ${
                        isActive ? 'border-[#9A7B4F] bg-[#FBF8F3]' : 'border-stone-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onChange({ activeGuestName: g.name })}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-semibold text-stone-900">{g.name}</div>
                        <div className="text-[10.5px] text-stone-500">{g.group}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveGuest(g.id)}
                        aria-label={`Hapus ${g.name}`}
                        className="ml-2 rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Summary Strip in Sidebar */}
      <div className="border-t border-stone-200 bg-stone-50/80 px-5 py-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-stone-500">
            {estimate.paper.name} · {estimate.finishing.name}
          </span>
          <span className="font-mono-tabular font-semibold text-stone-900">
            {formatRupiah(estimate.totalPrice)}
          </span>
        </div>
        {developerUsername && onSignOut && (
          <div className="flex items-center justify-between border-t border-stone-200/80 pt-2 text-[11px]">
            <span className="text-stone-600">
              Pengelola: <strong className="font-semibold text-stone-900">@{developerUsername}</strong>
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-stone-900"
            >
              <LogOut className="h-3 w-3" />
              Keluar
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
