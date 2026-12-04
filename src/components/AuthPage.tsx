import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import showcaseImage from '../assets/images/paper_craft_showcase_1796371213278.jpg';
import {
  AuthUser,
  loginAccount,
  registerAccount,
  requestForgotPassword,
  requestOtp,
  resetForgotPassword,
  verifyOtp,
} from '../utils/shareAndExport';

type AuthMode = 'login' | 'register' | 'forgot';
type RegisterStep = 'contact' | 'verify' | 'credentials';
type ForgotStep = 'request' | 'verify' | 'reset';

interface AuthPageProps {
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state
  const [regStep, setRegStep] = useState<RegisterStep>('contact');
  const [contactType, setContactType] = useState<'email' | 'phone'>('email');
  const [contactInput, setContactInput] = useState('');
  const [regChallengeId, setRegChallengeId] = useState('');
  const [regMaskedContact, setRegMaskedContact] = useState('');
  const [regDeliveryMode, setRegDeliveryMode] = useState<'email' | 'preview'>('preview');
  const [regPreviewOtp, setRegPreviewOtp] = useState('');
  const [regOtpInput, setRegOtpInput] = useState('');
  const [regVerifiedToken, setRegVerifiedToken] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState<ForgotStep>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotChallengeId, setForgotChallengeId] = useState('');
  const [forgotMaskedContact, setForgotMaskedContact] = useState('');
  const [forgotDeliveryMode, setForgotDeliveryMode] = useState<'email' | 'preview'>('preview');
  const [forgotPreviewOtp, setForgotPreviewOtp] = useState('');
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [forgotVerifiedToken, setForgotVerifiedToken] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Resend cooldown timer
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setSuccessMsg('');
  };

  // --- Handlers: Login ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!loginUsername.trim() || !loginPassword) {
      setErrorMsg('Masukkan username dan sandi Anda.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginAccount(loginUsername.trim(), loginPassword);
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers: Register ---
  const handleRequestRegisterOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!contactInput.trim()) {
      setErrorMsg(
        contactType === 'email'
          ? 'Masukkan alamat Gmail atau email aktif Anda.'
          : 'Masukkan nomor HP aktif Anda.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await requestOtp(contactType, contactInput.trim());
      setRegChallengeId(res.challengeId);
      setRegMaskedContact(res.maskedContact);
      setRegDeliveryMode(res.deliveryMode);
      setRegPreviewOtp(res.previewOtp || '');
      setRegOtpInput('');
      setRegStep('verify');
      setResendSeconds(45);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim kode verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(regOtpInput.trim())) {
      setErrorMsg('Masukkan 6 digit kode verifikasi.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(regChallengeId, regOtpInput.trim());
      setRegVerifiedToken(res.verifiedToken);
      setRegStep('credentials');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Kode verifikasi tidak valid.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanUsername = regUsername.trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUsername)) {
      setErrorMsg('Username harus 3–32 karakter (huruf, angka, titik, strip, atau underscore).');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Sandi minimal 6 karakter.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Konfirmasi sandi belum cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerAccount(regVerifiedToken, cleanUsername, regPassword);
      // Reset register state and move to Sign In with username pre-filled
      setRegStep('contact');
      setContactInput('');
      setRegChallengeId('');
      setRegOtpInput('');
      setRegPreviewOtp('');
      setRegVerifiedToken('');
      setRegUsername('');
      setRegPassword('');
      setRegConfirmPassword('');

      setLoginUsername(res.username);
      setLoginPassword('');
      setMode('login');
      setSuccessMsg(
        `Pendaftaran berhasil untuk @${res.username}. Silakan masuk menggunakan username dan sandi yang baru dibuat.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyelesaikan pendaftaran.');
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers: Forgot Password ---
  const handleRequestForgot = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!forgotIdentifier.trim()) {
      setErrorMsg('Masukkan username, Gmail, atau nomor HP yang terdaftar.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestForgotPassword(forgotIdentifier.trim());
      setForgotChallengeId(res.challengeId);
      setForgotMaskedContact(res.maskedContact);
      setForgotDeliveryMode(res.deliveryMode);
      setForgotPreviewOtp(res.previewOtp || '');
      setForgotOtpInput('');
      setForgotStep('verify');
      setResendSeconds(45);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Akun tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(forgotOtpInput.trim())) {
      setErrorMsg('Masukkan 6 digit kode pemulihan.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(forgotChallengeId, forgotOtpInput.trim());
      setForgotVerifiedToken(res.verifiedToken);
      setForgotStep('reset');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Kode pemulihan tidak valid.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (forgotNewPassword.length < 6) {
      setErrorMsg('Sandi baru minimal 6 karakter.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg('Konfirmasi sandi baru belum cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetForgotPassword(forgotVerifiedToken, forgotNewPassword);
      setForgotStep('request');
      setForgotIdentifier('');
      setForgotChallengeId('');
      setForgotOtpInput('');
      setForgotPreviewOtp('');
      setForgotVerifiedToken('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');

      setLoginUsername(res.username);
      setLoginPassword('');
      setMode('login');
      setSuccessMsg(
        `Sandi untuk @${res.username} berhasil diperbarui. Silakan masuk dengan sandi baru Anda.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui sandi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F6F4F0] text-stone-900 lg:flex-row">
      {/* Left Editorial Showcase */}
      <aside className="relative hidden overflow-hidden bg-stone-900 lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <img
          src={showcaseImage}
          alt="Kertas undangan tekstur artisan Aksara Atelier"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/45 to-stone-950/30"
        />

        <div className="relative z-10 p-10">
          <div className="font-cormorant text-3xl font-semibold tracking-tight text-white">
            Aksara Atelier
          </div>
          <p className="mt-1 text-xs tracking-widest text-stone-300 uppercase">
            Studio Desain Cetak &amp; Undangan Digital
          </p>
        </div>

        <div className="relative z-10 p-10">
          <h1 className="font-cormorant text-4xl leading-tight font-semibold text-white">
            Rancang undangan berkarakter, siap cetak maupun dibagikan secara daring.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-200">
            Masuk sebagai pengelola studio untuk menyusun tata letak, memilih bahan kertas cetak, mengatur nada musik, dan membagikan tautan tamu.
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-white/20 pt-5 text-white">
            <div>
              <dt className="text-[11px] text-stone-300">Desain Kurasi</dt>
              <dd className="font-mono-tabular mt-0.5 text-lg font-semibold">8 Tema</dd>
            </div>
            <div>
              <dt className="text-[11px] text-stone-300">Bahan Kertas</dt>
              <dd className="font-mono-tabular mt-0.5 text-lg font-semibold">8 Pilihan</dd>
            </div>
            <div>
              <dt className="text-[11px] text-stone-300">Tautan Tamu</dt>
              <dd className="font-mono-tabular mt-0.5 text-lg font-semibold">Publik</dd>
            </div>
          </dl>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          {/* Mobile Wordmark */}
          <div className="mb-6 text-center lg:hidden">
            <div className="font-cormorant text-3xl font-semibold tracking-tight text-stone-900">
              Aksara Atelier
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Akses Pengelola Studio Undangan
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            {/* Mode Switcher (Masuk / Daftar) */}
            {mode !== 'forgot' ? (
              <div className="mb-6 flex border-b border-stone-200">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`relative flex-1 pb-3 text-center text-sm font-semibold transition-colors ${
                    mode === 'login'
                      ? 'text-stone-900'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Masuk (Sign In)
                  {mode === 'login' && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#9A7B4F]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`relative flex-1 pb-3 text-center text-sm font-semibold transition-colors ${
                    mode === 'register'
                      ? 'text-stone-900'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Daftar Akun
                  {mode === 'register' && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#9A7B4F]" />
                  )}
                </button>
              </div>
            ) : (
              <div className="mb-6 flex items-center justify-between border-b border-stone-200 pb-3">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Masuk
                </button>
                <span className="text-xs font-semibold text-[#9A7B4F]">Pemulihan Sandi</span>
              </div>
            )}

            {/* Status Banners */}
            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                aria-live="polite"
                className="mb-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* MODE 1: SIGN IN / LOGIN */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="font-cormorant text-2xl font-semibold text-stone-900">
                    Masuk ke Studio
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Masukkan username dan sandi yang telah Anda buat saat mendaftar.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-username" className="block text-xs font-semibold text-stone-700">
                    Username
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="contoh: studio.aksara"
                      className="w-full rounded-md border border-stone-200 py-2.5 pr-3 pl-9 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-semibold text-stone-700">
                      Sandi
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        switchMode('forgot');
                      }}
                      className="text-xs font-medium text-[#9A7B4F] hover:underline"
                    >
                      Lupa sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan sandi akun"
                      className="w-full rounded-md border border-stone-200 py-2.5 pr-10 pl-9 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                >
                  {loading ? 'Memeriksa Akun...' : 'Masuk ke Aplikasi'}
                </button>

                <p className="pt-1 text-center text-xs text-stone-500">
                  Belum memiliki akun pengelola?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-stone-900 hover:underline"
                  >
                    Daftar sekarang
                  </button>
                </p>
              </form>
            )}

            {/* MODE 2: REGISTER (DAFTAR) */}
            {mode === 'register' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-cormorant text-2xl font-semibold text-stone-900">
                    Daftar Akun Baru
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Verifikasi Gmail atau nomor HP terlebih dahulu, lalu buat username &amp; sandi.
                  </p>
                </div>

                {/* 3-Step Linear Progress */}
                <div className="grid grid-cols-3 gap-2 border-y border-stone-100 py-2.5 text-[11px] font-medium">
                  <div className={regStep === 'contact' ? 'font-semibold text-stone-900' : 'text-stone-400'}>
                    1. Gmail / HP
                  </div>
                  <div className={regStep === 'verify' ? 'font-semibold text-stone-900' : 'text-stone-400'}>
                    2. Verifikasi
                  </div>
                  <div className={regStep === 'credentials' ? 'font-semibold text-stone-900' : 'text-stone-400'}>
                    3. Username &amp; Sandi
                  </div>
                </div>

                {/* Step 1: Contact Entry */}
                {regStep === 'contact' && (
                  <form onSubmit={handleRequestRegisterOtp} className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 rounded-md bg-stone-100 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setContactType('email');
                          setContactInput('');
                          setErrorMsg('');
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition-colors ${
                          contactType === 'email'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Gmail / Email
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setContactType('phone');
                          setContactInput('');
                          setErrorMsg('');
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition-colors ${
                          contactType === 'phone'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                        Nomor HP
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="reg-contact" className="block text-xs font-semibold text-stone-700">
                        {contactType === 'email' ? 'Alamat Gmail / Email' : 'Nomor HP (WhatsApp / Seluler)'}
                      </label>
                      <input
                        id="reg-contact"
                        type={contactType === 'email' ? 'email' : 'tel'}
                        value={contactInput}
                        onChange={(e) => setContactInput(e.target.value)}
                        placeholder={contactType === 'email' ? 'namaanda@gmail.com' : '081234567890'}
                        className="w-full rounded-md border border-stone-200 px-3 py-2.5 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Mengirim Kode...' : 'Kirim Kode Verifikasi'}
                    </button>
                  </form>
                )}

                {/* Step 2: OTP Verification */}
                {regStep === 'verify' && (
                  <form onSubmit={handleVerifyRegisterOtp} className="space-y-4">
                    <div className="rounded-md border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Kode dikirim ke{' '}
                          <strong className="font-mono-tabular text-stone-900">{regMaskedContact}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setRegStep('contact');
                            setErrorMsg('');
                          }}
                          className="shrink-0 font-semibold text-[#9A7B4F] hover:underline"
                        >
                          Ubah
                        </button>
                      </div>

                      {regDeliveryMode === 'preview' && regPreviewOtp && (
                        <div className="mt-2.5 border-t border-stone-200 pt-2.5">
                          <div className="text-[11px] text-stone-500">
                            Kode Verifikasi {contactType === 'email' ? 'Email' : 'Nomor HP'} Anda:
                          </div>
                          <div className="font-mono-tabular mt-1 text-lg font-bold tracking-[0.25em] text-stone-900">
                            {regPreviewOtp}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="reg-otp" className="block text-xs font-semibold text-stone-700">
                        Masukkan 6 Digit Kode Verifikasi
                      </label>
                      <input
                        id="reg-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={regOtpInput}
                        onChange={(e) => setRegOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="font-mono-tabular w-full rounded-md border border-stone-200 px-3 py-2.5 text-center text-lg font-semibold tracking-[0.3em] text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || regOtpInput.length !== 6}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Memverifikasi...' : 'Verifikasi Sekarang'}
                    </button>

                    <div className="text-center text-xs text-stone-500">
                      {resendSeconds > 0 ? (
                        <span className="font-mono-tabular">
                          Kirim ulang kode dalam {resendSeconds} detik
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRequestRegisterOtp()}
                          className="font-semibold text-stone-800 hover:underline"
                        >
                          Kirim ulang kode verifikasi
                        </button>
                      )}
                    </div>
                  </form>
                )}

                {/* Step 3: Create Username & Password */}
                {regStep === 'credentials' && (
                  <form onSubmit={handleCompleteRegister} className="space-y-4">
                    <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Kontak <strong className="font-mono-tabular">{regMaskedContact}</strong> terverifikasi.
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="reg-username" className="block text-xs font-semibold text-stone-700">
                        Buat Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        autoComplete="username"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="contoh: aksara_dev"
                        className="w-full rounded-md border border-stone-200 px-3 py-2.5 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                      <p className="text-[11px] text-stone-500">
                        3–32 karakter (huruf, angka, titik, strip, atau underscore).
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="reg-password" className="block text-xs font-semibold text-stone-700">
                        Buat Sandi
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full rounded-md border border-stone-200 py-2.5 pr-10 pl-3 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          aria-label={showRegPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
                        >
                          {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="reg-confirm" className="block text-xs font-semibold text-stone-700">
                        Konfirmasi Sandi
                      </label>
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Ulangi sandi Anda"
                        className="w-full rounded-md border border-stone-200 px-3 py-2.5 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Menyimpan Akun...' : 'Simpan & Lanjutkan Masuk'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* MODE 3: FORGOT PASSWORD (LUPA SANDI) */}
            {mode === 'forgot' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-cormorant text-2xl font-semibold text-stone-900">
                    Lupa Sandi Akun
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Pulihkan akses akun Anda dengan memverifikasi Gmail atau nomor HP terdaftar.
                  </p>
                </div>

                {forgotStep === 'request' && (
                  <form onSubmit={handleRequestForgot} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="forgot-id" className="block text-xs font-semibold text-stone-700">
                        Username, Gmail, atau Nomor HP Terdaftar
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                          id="forgot-id"
                          type="text"
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="username / nama@gmail.com / 08..."
                          className="w-full rounded-md border border-stone-200 py-2.5 pr-3 pl-9 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Mencari Akun...' : 'Kirim Kode Pemulihan'}
                    </button>
                  </form>
                )}

                {forgotStep === 'verify' && (
                  <form onSubmit={handleVerifyForgotOtp} className="space-y-4">
                    <div className="rounded-md border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Kode pemulihan dikirim ke{' '}
                          <strong className="font-mono-tabular text-stone-900">
                            {forgotMaskedContact}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotStep('request');
                            setErrorMsg('');
                          }}
                          className="shrink-0 font-semibold text-[#9A7B4F] hover:underline"
                        >
                          Ubah
                        </button>
                      </div>

                      {forgotDeliveryMode === 'preview' && forgotPreviewOtp && (
                        <div className="mt-2.5 border-t border-stone-200 pt-2.5">
                          <div className="text-[11px] text-stone-500">Kode Pemulihan Anda:</div>
                          <div className="font-mono-tabular mt-1 text-lg font-bold tracking-[0.25em] text-stone-900">
                            {forgotPreviewOtp}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="forgot-otp" className="block text-xs font-semibold text-stone-700">
                        Masukkan 6 Digit Kode Pemulihan
                      </label>
                      <input
                        id="forgot-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={forgotOtpInput}
                        onChange={(e) => setForgotOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="font-mono-tabular w-full rounded-md border border-stone-200 px-3 py-2.5 text-center text-lg font-semibold tracking-[0.3em] text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || forgotOtpInput.length !== 6}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Memverifikasi...' : 'Verifikasi Kode'}
                    </button>

                    <div className="text-center text-xs text-stone-500">
                      {resendSeconds > 0 ? (
                        <span className="font-mono-tabular">
                          Kirim ulang kode dalam {resendSeconds} detik
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRequestForgot()}
                          className="font-semibold text-stone-800 hover:underline"
                        >
                          Kirim ulang kode pemulihan
                        </button>
                      )}
                    </div>
                  </form>
                )}

                {forgotStep === 'reset' && (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="forgot-new-pass" className="block text-xs font-semibold text-stone-700">
                        Sandi Baru
                      </label>
                      <div className="relative">
                        <input
                          id="forgot-new-pass"
                          type={showForgotPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={forgotNewPassword}
                          onChange={(e) => setForgotNewPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full rounded-md border border-stone-200 py-2.5 pr-10 pl-3 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowForgotPassword((v) => !v)}
                          aria-label={showForgotPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
                        >
                          {showForgotPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="forgot-confirm-pass" className="block text-xs font-semibold text-stone-700">
                        Konfirmasi Sandi Baru
                      </label>
                      <input
                        id="forgot-confirm-pass"
                        type={showForgotPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        placeholder="Ulangi sandi baru"
                        className="w-full rounded-md border border-stone-200 px-3 py-2.5 text-sm text-stone-900 focus:border-[#9A7B4F] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                    >
                      {loading ? 'Menyimpan Sandi...' : 'Simpan Sandi Baru'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
