import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Globe,
  Layers,
  LogOut,
  Printer,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AuthPage } from './components/AuthPage';
import { CoupleEmbraceLoader } from './components/CoupleEmbraceLoader';
import { EditorPanel, EditorSection } from './components/EditorPanel';
import { InvitationCard } from './components/InvitationCard';
import { PrintStudioView } from './components/PrintStudioView';
import { WebInvitationView } from './components/WebInvitationView';
import {
  CARD_FORMATS,
  DEFAULT_INVITATION,
  FINISHING_OPTIONS,
  PAPER_MATERIALS,
  formatRupiah,
  calculatePrintEstimate,
} from './data/catalog';
import { GuestItem, InvitationData, RsvpEntry } from './types/invitation';
import {
  AuthUser,
  decodeInviteFromUrl,
  loadInvitationFromServer,
  saveInvitationToServer,
  setAuthToken as setClientAuthToken,
  setOnAuthUnauthorized,
} from './utils/shareAndExport';

type WorkspaceMode = 'studio' | 'material' | 'print' | 'website';

const STORAGE_KEY_DATA = 'aksara_atelier_draft_v1';
const STORAGE_KEY_GUESTS = 'aksara_atelier_guests_v1';
const STORAGE_KEY_RSVPS = 'aksara_atelier_rsvps_v1';

const DEFAULT_GUESTS: GuestItem[] = [
  { id: 'g-1', name: 'Bapak Budi Santoso & Ibu', group: 'VIP' },
  { id: 'g-2', name: 'Keluarga Besar H. Ahmad', group: 'Keluarga' },
  { id: 'g-3', name: 'Dina Kusuma & Partner', group: 'Sahabat' },
];

const DEFAULT_RSVPS: RsvpEntry[] = [
  {
    id: 'r-1',
    guestName: 'Dina Kusuma',
    status: 'hadir',
    pax: 2,
    message: 'Selamat berbahagia! Semoga acara berjalan lancar dan penuh berkah.',
    createdAt: '2026-12-01',
  },
  {
    id: 'r-2',
    guestName: 'Hendra Wijaya',
    status: 'hadir',
    pax: 2,
    message: 'InsyaAllah hadir tepat waktu. Turut berbahagia untuk keluarga besar.',
    createdAt: '2026-12-02',
  },
];

function generateShortId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function getInitialLinkParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const inviteParam = params.get('i') || params.get('invite');
    const webParam = params.get('web');
    const toParam = params.get('to');
    return { inviteParam, webParam, toParam };
  } catch {
    return { inviteParam: null, webParam: null, toParam: null };
  }
}

export default function App() {
  const initialParams = getInitialLinkParams();
  const [publicGuestMode, setPublicGuestMode] = useState(
    Boolean(initialParams.inviteParam || initialParams.webParam)
  );
  const [loadingSharedInvite, setLoadingSharedInvite] = useState(
    Boolean(initialParams.inviteParam && !initialParams.webParam)
  );

  const [data, setData] = useState<InvitationData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DATA);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<InvitationData>;
        const isShortId =
          typeof parsed.id === 'string' &&
          /^[a-z0-9]{5,8}$/i.test(parsed.id);
        return {
          ...DEFAULT_INVITATION,
          ...parsed,
          id: isShortId ? (parsed.id as string) : generateShortId(),
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      ...DEFAULT_INVITATION,
      id: generateShortId(),
    };
  });

  const [guests, setGuests] = useState<GuestItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GUESTS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_GUESTS;
  });

  const [rsvps, setRsvps] = useState<RsvpEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RSVPS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_RSVPS;
  });

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('studio');
  const [editorSection, setEditorSection] = useState<EditorSection>('design');
  const [cardSide, setCardSide] = useState<'front' | 'back' | 'spread'>('front');
  const [zoom, setZoom] = useState(0.95);
  const [showRefreshWarning, setShowRefreshWarning] = useState(false);
  const [resetDraftOnRefresh, setResetDraftOnRefresh] = useState(false);

  // Developer authentication kept strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!showRefreshWarning) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRefreshWarning(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRefreshWarning]);

  // Detect shared web invitation link (?i=... or ?invite=... or ?web=... & ?to=...)
  useEffect(() => {
    const { inviteParam, webParam, toParam } = getInitialLinkParams();

    if (inviteParam || webParam) {
      setPublicGuestMode(true);
      if (webParam) {
        const decoded = decodeInviteFromUrl(webParam);
        if (decoded) {
          setData((prev) => ({
            ...prev,
            ...decoded,
            activeGuestName: toParam || decoded.activeGuestName || prev.activeGuestName,
          }));
        }
      }
      if (inviteParam) {
        loadInvitationFromServer(inviteParam)
          .then((serverData) => {
            if (serverData) {
              setData((prev) => ({
                ...prev,
                ...serverData,
                activeGuestName: toParam || serverData.activeGuestName || prev.activeGuestName,
              }));
            }
          })
          .finally(() => {
            setLoadingSharedInvite(false);
          });
      }
    }
  }, []);

  // Clear in-memory session if any protected API call returns 401
  useEffect(() => {
    setOnAuthUnauthorized(() => {
      setClientAuthToken(null);
      setAuthTokenState(null);
      setAuthUser(null);
    });
    return () => setOnAuthUnauthorized(null);
  }, []);

  // Sync draft immediately once authenticated so QR/short links work with zero delay
  useEffect(() => {
    if (!publicGuestMode && authToken) {
      saveInvitationToServer(data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, publicGuestMode]);

  useEffect(() => {
    if (!publicGuestMode) {
      try {
        localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(data));
      } catch {
        // ignore quota errors
      }
      if (!authToken) return;
      const timer = window.setTimeout(() => {
        saveInvitationToServer(data);
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [data, publicGuestMode, authToken]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GUESTS, JSON.stringify(guests));
    } catch {
      // ignore
    }
  }, [guests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RSVPS, JSON.stringify(rsvps));
    } catch {
      // ignore
    }
  }, [rsvps]);

  const updateData = (patch: Partial<InvitationData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleAddGuest = (name: string, group: string) => {
    const item: GuestItem = { id: `g-${Date.now()}`, name, group };
    setGuests((prev) => [item, ...prev]);
    updateData({ activeGuestName: name });
  };

  const handleRemoveGuest = (id: string) => {
    setGuests((prev) => prev.filter((g) => g.id !== id));
  };

  const handleAddRsvp = (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => {
    const item: RsvpEntry = {
      ...entry,
      id: `r-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setRsvps((prev) => [item, ...prev]);
  };

  const handleModeNav = (mode: WorkspaceMode) => {
    setWorkspaceMode(mode);
    if (mode === 'material') {
      setEditorSection('material');
    } else if (mode === 'studio' && editorSection === 'material') {
      setEditorSection('design');
    }
  };

  const handleResetDemo = () => {
    setData({ ...DEFAULT_INVITATION, id: generateShortId() });
    setCardSide('front');
  };

  const handleConfirmRefresh = () => {
    if (resetDraftOnRefresh) {
      try {
        localStorage.removeItem(STORAGE_KEY_DATA);
      } catch {
        // ignore
      }
    }
    window.location.reload();
  };

  const handleSignOut = () => {
    setClientAuthToken(null);
    setAuthTokenState(null);
    setAuthUser(null);
  };

  // If opened as a public shared web invitation link, show clean guest web experience
  if (publicGuestMode) {
    if (loadingSharedInvite) {
      return <CoupleEmbraceLoader />;
    }
    return (
      <WebInvitationView
        data={data}
        rsvps={rsvps}
        onAddRsvp={handleAddRsvp}
        isPublicGuestMode
      />
    );
  }

  // Gate Studio workspace behind Developer Login / Registration
  if (!authToken || !authUser) {
    return (
      <AuthPage
        onAuthenticated={(token, user) => {
          setClientAuthToken(token);
          setAuthTokenState(token);
          setAuthUser(user);
        }}
      />
    );
  }

  const activePaper = PAPER_MATERIALS.find((p) => p.id === data.paperId) || PAPER_MATERIALS[0];
  const activeFinishing = FINISHING_OPTIONS.find((f) => f.id === data.finishingId) || FINISHING_OPTIONS[0];
  const activeFormat = CARD_FORMATS.find((c) => c.id === data.formatId) || CARD_FORMATS[0];
  const estimate = calculatePrintEstimate(data);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#F6F4F0] text-stone-900">
      {/* Top Bar Contract: 3 zones (Brand Wordmark — 4 single-line nav links — 1 primary CTA) */}
      <header className="no-print flex h-14 shrink-0 items-center justify-between gap-8 border-b border-stone-200 bg-white px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleModeNav('studio');
          }}
          className="font-cormorant text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
        >
          Aksara Atelier
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto text-xs font-medium text-stone-600">
          {(
            [
              { id: 'studio', label: 'Desain & Edit' },
              { id: 'material', label: 'Bahan Kertas' },
              { id: 'print', label: 'Siap Cetak' },
              { id: 'website', label: 'Undangan Website' },
            ] as { id: WorkspaceMode; label: string }[]
          ).map((nav) => {
            const active = workspaceMode === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleModeNav(nav.id)}
                className={`relative py-4 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'font-semibold text-stone-900' : 'hover:text-stone-900'
                }`}
              >
                {nav.label}
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#9A7B4F]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (workspaceMode === 'print') {
                window.print();
              } else {
                setWorkspaceMode('print');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
            {workspaceMode === 'print' ? 'Cetak PDF Sekarang' : 'Cetak / PDF'}
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {workspaceMode === 'print' ? (
          <PrintStudioView
            data={data}
            onChange={updateData}
            onRequestRefresh={() => {
              setResetDraftOnRefresh(false);
              setShowRefreshWarning(true);
            }}
          />
        ) : workspaceMode === 'website' ? (
          <WebInvitationView
            data={data}
            rsvps={rsvps}
            onAddRsvp={handleAddRsvp}
            onRequestRefresh={() => {
              setResetDraftOnRefresh(false);
              setShowRefreshWarning(true);
            }}
          />
        ) : (
          /* Studio + Material Split Workspace */
          <>
            <EditorPanel
              activeSection={editorSection}
              onSectionChange={(sec) => {
                setEditorSection(sec);
                setWorkspaceMode(sec === 'material' ? 'material' : 'studio');
              }}
              data={data}
              onChange={updateData}
              guests={guests}
              onAddGuest={handleAddGuest}
              onRemoveGuest={handleRemoveGuest}
              developerUsername={authUser.username}
              onSignOut={handleSignOut}
            />

            {/* Live Stage Canvas */}
            <section className="no-print flex min-h-0 flex-1 flex-col bg-[#ECE8E1]">
              {/* Stage Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-[#F6F4F0]/90 px-5 py-2.5">
                <div className="flex items-center gap-1 rounded-md bg-stone-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setCardSide('front')}
                    className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      cardSide === 'front'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Sisi Depan
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardSide('back')}
                    className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      cardSide === 'back'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Sisi Isi &amp; QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardSide('spread')}
                    className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      cardSide === 'spread'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Tampilan Ganda
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                    aria-label="Perkecil pratinjau"
                    className="rounded border border-stone-300 bg-white p-1.5 text-stone-700 hover:bg-stone-50"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-tabular w-11 text-center text-xs font-medium text-stone-700">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
                    aria-label="Perbesar pratinjau"
                    className="rounded border border-stone-300 bg-white p-1.5 text-stone-700 hover:bg-stone-50"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkspaceMode('website')}
                    className="ml-2 inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 whitespace-nowrap shrink-0 hover:bg-stone-50"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    Lihat Mode Website
                  </button>

                  <button
                    type="button"
                    onClick={handleResetDemo}
                    title="Kembalikan ke contoh awal"
                    className="rounded border border-stone-300 bg-white p-1.5 text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setResetDraftOnRefresh(false);
                      setShowRefreshWarning(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0 hover:bg-stone-50 hover:text-stone-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    title={`Keluar dari @${authUser.username}`}
                    className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0 hover:bg-stone-50 hover:text-stone-900"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </div>
              </div>

              {/* Card Canvas Area */}
              <div className="flex flex-1 flex-col items-center justify-center overflow-auto p-6 sm:p-10">
                {cardSide === 'spread' ? (
                  <div className="flex flex-col items-center gap-6 xl:flex-row">
                    <InvitationCard data={data} side="front" scale={zoom * 0.85} />
                    <InvitationCard data={data} side="back" scale={zoom * 0.85} />
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setCardSide(cardSide === 'front' ? 'back' : 'front')}
                      aria-label="Balik kartu"
                      className="hidden h-9 w-9 items-center justify-center rounded-full border border-stone-300 bg-white/90 text-stone-700 hover:bg-white sm:flex"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <InvitationCard data={data} side={cardSide} scale={zoom} />

                    <button
                      type="button"
                      onClick={() => setCardSide(cardSide === 'front' ? 'back' : 'front')}
                      aria-label="Balik kartu"
                      className="hidden h-9 w-9 items-center justify-center rounded-full border border-stone-300 bg-white/90 text-stone-700 hover:bg-white sm:flex"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Quiet Unboxed Material & Specification Footer Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-white/80 px-6 py-2.5 text-xs text-stone-600">
                <div className="flex flex-wrap items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-[#9A7B4F]" />
                  <span className="font-semibold text-stone-900">{activePaper.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{activePaper.gsm}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeFormat.name} ({activeFormat.dimensionsLabel})</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeFinishing.name}</span>
                </div>
                <div className="font-mono-tabular text-stone-800">
                  Estimasi {data.printQuantity} pcs: <span className="font-semibold">{formatRupiah(estimate.totalPrice)}</span>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Refresh Page Confirmation Warning Modal */}
      {showRefreshWarning && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[2px]"
          onClick={() => setShowRefreshWarning(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="refresh-warning-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-stone-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="refresh-warning-title"
                  className="text-base font-semibold text-stone-900"
                >
                  Peringatan: Muat Ulang Halaman?
                </h2>
                <p className="text-xs leading-relaxed text-stone-600">
                  Seluruh halaman akan dimuat ulang. Pemutaran musik yang sedang aktif akan berhenti, dan file audio atau foto berukuran besar yang hanya tersimpan sementara di sesi ini mungkin perlu dipilih ulang.
                </p>
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-md border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-700">
              <input
                type="checkbox"
                checked={resetDraftOnRefresh}
                onChange={(e) => setResetDraftOnRefresh(e.target.checked)}
                className="h-3.5 w-3.5 accent-amber-600"
              />
              <span>Sekaligus hapus draf editan &amp; mulai ulang dari awal</span>
            </label>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowRefreshWarning(false)}
                className="rounded-md border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRefresh}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Ya, Refresh Halaman
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
