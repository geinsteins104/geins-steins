export type EventCategory =
  | 'pernikahan'
  | 'lamaran'
  | 'ulang-tahun'
  | 'khitanan'
  | 'acara-resmi';

export type DesignTemplateId =
  | 'keraton-gold'
  | 'botanical-sage'
  | 'editorial-noir'
  | 'blush-rose'
  | 'emerald-brass'
  | 'rustic-kraft'
  | 'celestial-midnight'
  | 'islami-geometris';

export type PaperMaterialId =
  | 'jasmine'
  | 'linen'
  | 'art-carton'
  | 'concorde'
  | 'kraft'
  | 'cotton'
  | 'acrylic'
  | 'vellum';

export type FinishingId =
  | 'none'
  | 'doff'
  | 'foil-gold'
  | 'foil-silver'
  | 'foil-rosegold'
  | 'emboss'
  | 'wax-seal';

export type CardFormatId = 'a5-portrait' | '5r-classic' | 'square-15' | 'bifold';

export type FontStyleId = 'cormorant' | 'playfair' | 'fraunces' | 'jakarta';

export type PhotoPresetId = 'couple' | 'botanical' | 'venue' | 'stationery' | 'custom' | 'none';

export type MusicPresetId =
  | 'harp-klasik'
  | 'gamelan-sunda'
  | 'piano-senja'
  | 'waltz-elegan'
  | 'custom-notes'
  | 'custom-audio';

export type MusicInstrumentId = 'sine' | 'triangle' | 'bell' | 'warm-pad';

export interface DesignTemplate {
  id: DesignTemplateId;
  name: string;
  subtitle: string;
  recommendedCategories: EventCategory[];
  defaultBg: string;
  defaultInk: string;
  defaultAccent: string;
  defaultMuted: string;
  defaultFont: FontStyleId;
  ornamentType: 'javanese' | 'botanical' | 'architectural' | 'floral-arch' | 'art-deco' | 'rustic-frame' | 'celestial' | 'arabesque';
  isDarkTheme: boolean;
  defaultPhoto: PhotoPresetId;
}

export interface PaperMaterial {
  id: PaperMaterialId;
  name: string;
  gsm: string;
  thicknessMm: string;
  finishFeel: string;
  description: string;
  bestFor: string;
  swatchColor: string;
  swatchSecondary: string;
  textureClass: string;
  pricePerSheet: number;
  isTranslucent?: boolean;
  isKraft?: boolean;
  inkTextOverride?: string;
}

export interface FinishingOption {
  id: FinishingId;
  name: string;
  description: string;
  extraCostPerPcs: number;
}

export interface CardFormatOption {
  id: CardFormatId;
  name: string;
  dimensionsLabel: string;
  widthMm: number;
  heightMm: number;
  aspectRatioClass: string;
  priceMultiplier: number;
}

export interface InvitationData {
  id: string;
  category: EventCategory;
  templateId: DesignTemplateId;
  paperId: PaperMaterialId;
  finishingId: FinishingId;
  formatId: CardFormatId;
  fontStyle: FontStyleId;
  textAlign: 'center' | 'left';
  usePaperColorOverlay: boolean;
  customBgColor: string;
  customInkColor: string;
  customAccentColor: string;
  photoPreset: PhotoPresetId;
  customPhotoDataUrl: string;

  // Content fields
  openingGreeting: string;
  eventTitle: string;
  primaryName: string;
  secondaryName: string;
  primaryParents: string;
  secondaryParents: string;
  quoteText: string;

  // Session 1
  session1Title: string;
  eventDate: string; // YYYY-MM-DD
  session1Time: string;
  session1Venue: string;
  session1Address: string;

  // Session 2 (optional, e.g. Resepsi)
  enableSession2: boolean;
  session2Title: string;
  session2Time: string;
  session2Venue: string;
  session2Address: string;

  mapsUrl: string;
  dressCode: string;
  closingNote: string;

  // Digital gift / RSVP & Music settings for Website Mode
  enableDigitalGift: boolean;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  enableMusic: boolean;
  musicPreset: MusicPresetId;
  musicInstrument: MusicInstrumentId;
  musicTempoBpm: number;
  customMelodyNotes: string;
  customAudioUrl: string;
  customAudioName: string;

  // Print settings
  printQuantity: number;
  showCropMarks: boolean;
  showBleedGuide: boolean;
  showQrOnPrint: boolean;
  activeGuestName: string;
}

export interface GuestItem {
  id: string;
  name: string;
  group: string;
}

export interface RsvpEntry {
  id: string;
  guestName: string;
  status: 'hadir' | 'ragu' | 'berhalangan';
  pax: number;
  message: string;
  createdAt: string;
}
