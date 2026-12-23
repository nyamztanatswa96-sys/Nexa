import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  DollarSign,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  PlayCircle,
  Plus,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import type { AuthStep, StyleCategory } from '../types/nexa';
import { ALL_STYLE_CATEGORIES, ASSETS } from '../data/seed';
import { validateAuthForm, validateHandle, normalizeHandleInput } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';
import { NexaLogo } from './NexaLogo';

interface AuthFlowProps {
  step: AuthStep;
  selectedCategories: StyleCategory[];
  onStepChange: (step: AuthStep) => void;
  onToggleCategory: (category: StyleCategory) => void;
  onCompleteAuth: (payload: {
    name: string;
    email: string;
    handle?: string;
    bio?: string;
    avatarUrl?: string;
    isNewUser: boolean;
    uid?: string;
  }) => void;
  onEmailSignIn?: (email: string, password: string) => Promise<{ uid?: string; name?: string } | null>;
  onEmailSignUp?: (name: string, email: string, password: string) => Promise<{ uid?: string } | null>;
  onGoogleSignIn: () => Promise<void>;
  onGuestEnter: () => void;
  onOpenTutorial?: () => void;
}

export function AuthFlow({
  step,
  selectedCategories,
  onStepChange,
  onToggleCategory,
  onCompleteAuth,
  onEmailSignIn,
  onEmailSignUp,
  onGoogleSignIn,
  onGuestEnter,
  onOpenTutorial,
}: AuthFlowProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    handle?: string;
    whatsapp?: string;
  }>({});
  const [pendingUser, setPendingUser] = useState<{
    name: string;
    email: string;
    isNewUser: boolean;
    uid?: string;
  } | null>(null);

  // Create Profile screen fields
  const [profileOrigin, setProfileOrigin] = useState<AuthStep>('signup');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [handleInput, setHandleInput] = useState('@nexauser');
  const [bioInput, setBioInput] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<StyleCategory>('Minimal');
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // WhatsApp quick sign-in panel
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('+263 ');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent, mode: 'signin' | 'signup') => {
    e.preventDefault();
    setGoogleError(null);
    const validation = validateAuthForm(mode, { name, email, password });
    setErrors(validation.errors);
    if (!validation.valid) return;

    const cleanEmail = email.trim().toLowerCase();
    const resolvedName =
      mode === 'signup'
        ? name.trim()
        : cleanEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());

    setAuthSubmitting(true);
    try {
      if (mode === 'signup') {
        let uid: string | undefined;
        if (onEmailSignUp) {
          const res = await onEmailSignUp(resolvedName, cleanEmail, password);
          uid = res?.uid;
        }
        const autoHandle = normalizeHandleInput(resolvedName.slice(0, 20) || 'nexauser');
        setDisplayNameInput(resolvedName);
        setHandleInput(autoHandle);
        setProfileOrigin('signup');
        setPendingUser({ name: resolvedName, email: cleanEmail, isNewUser: true, uid });
        onStepChange('create-profile');
      } else {
        let uid: string | undefined;
        let finalName = resolvedName;
        if (onEmailSignIn) {
          const res = await onEmailSignIn(cleanEmail, password);
          uid = res?.uid;
          if (res?.name) finalName = res.name;
        }
        onCompleteAuth({ name: finalName, email: cleanEmail, isNewUser: false, uid });
      }
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setGoogleError(
        err instanceof Error && err.message.includes('popup')
          ? 'Google sign-in popup was closed before completing.'
          : 'Could not connect to Google Sign-In right now. Check internet connection or use Email.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = whatsappPhone.replace(/\D/g, '');
    if (digits.length < 8) {
      setErrors({ whatsapp: 'Enter a valid WhatsApp phone number including country code.' });
      return;
    }
    setErrors({});
    setDisplayNameInput('');
    setHandleInput(`@nexa${digits.slice(-4)}`);
    setProfileOrigin('welcome');
    setPendingUser({ name: 'Nexa User', email: `${digits}@whatsapp.nexa`, isNewUser: true });
    setWhatsappOpen(false);
    onStepChange('create-profile');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAvatarError('Photo must be smaller than 4 MB.');
      return;
    }
    setAvatarError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-dvh w-full bg-[#0c0d10] text-white flex flex-col lg:flex-row overflow-hidden">
      {/* Editorial Visual Stage */}
      <div
        className={`relative w-full lg:w-[50%] xl:w-[54%] min-h-[34vh] sm:min-h-[40vh] lg:min-h-dvh bg-[#121316] items-end justify-center overflow-hidden shrink-0 ${
          step === 'create-profile' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <MediaImage
          src={ASSETS.onboardingHero}
          alt="Nexa editorial fashion campaign portrait"
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0c0d10]/92 via-[#0c0d10]/45 to-[#0c0d10]/25 lg:bg-gradient-to-r lg:from-[#0c0d10]/55 lg:via-transparent lg:to-[#0c0d10]"
          aria-hidden="true"
        />
        <div
          className="hidden lg:block absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-[#0c0d10]/95 via-[#0c0d10]/65 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="hidden lg:flex relative z-10 flex-col justify-between h-full w-full p-10 xl:p-14">
          <NexaLogo size="md" showWordmark showTagline wordmarkClassName="text-white" />

          <div className="max-w-md space-y-5 pb-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
                Your World in One App
              </p>
              <h2 className="font-display text-4xl xl:text-5xl font-bold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
                Watch what moves culture. Own the look instantly.
              </h2>
            </div>

            {/* How Nexa Works 5-step summary matching Image 2 */}
            <div className="rounded-2xl bg-black/45 backdrop-blur-md border border-violet-400/20 p-4 space-y-2 text-xs text-white/85">
              <p className="font-display font-bold text-white text-sm">How Nexa Works</p>
              <ol className="space-y-1 list-decimal pl-4">
                <li>Create an account — Google, WhatsApp, or email.</li>
                <li>Explore reels, sports, live streams & Nexa Shop.</li>
                <li>Interact — like, comment, follow, tip LEE & chat.</li>
                <li>Order products safely with EcoCash, Card & LEE Pay.</li>
                <li>Earn by creating, watching & boosting campaigns.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Mobile Brand Overlay */}
        <div className="flex lg:hidden absolute top-5 left-5 z-10">
          <NexaLogo size="sm" showWordmark wordmarkClassName="text-white" />
        </div>
      </div>

      {/* Right Interactive Auth Surface */}
      <main
        className={`relative z-10 flex-1 bg-[#0c0d10] flex flex-col justify-center px-5 py-6 sm:px-10 lg:px-14 xl:px-20 lg:mt-0 lg:rounded-none overflow-y-auto ${
          step === 'create-profile' ? 'mt-0 rounded-none' : '-mt-8 rounded-t-[28px]'
        }`}
      >
        <div className="w-full max-w-[440px] mx-auto">
          {step === 'welcome' && (
            <div className="animate-slide-up space-y-5">
              <div className="space-y-2">
                <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                  Welcome to Nexa
                </h1>
                <p className="text-[14px] leading-relaxed text-neutral-400">
                  Short videos, live streaming, Nexa Shop marketplace, EcoCash & Card payments, and creator rewards in one app.
                </p>
              </div>

              {/* Existing Core Feature Module Cards preserved */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#16181d] border border-white/[0.08]">
                  <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-300 flex items-center justify-center shrink-0">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[14px] font-semibold text-white">Earn Fast</h2>
                    <p className="text-[12px] text-neutral-400 truncate">Earn $10 in 3 days watching reels</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#16181d] border border-white/[0.08]">
                  <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-300 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[14px] font-semibold text-white">Bonus Invite</h2>
                    <p className="text-[12px] text-neutral-400 truncate">Invite friends and get extra rewards</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#16181d] border border-white/[0.08]">
                  <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-300 flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[14px] font-semibold text-white">Instant Withdrawals</h2>
                    <p className="text-[12px] text-neutral-400 truncate">EcoCash, card, bank or crypto anytime</p>
                  </div>
                </div>
              </div>

              {googleError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                  {googleError}
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onStepChange('signin')}
                  className="w-full h-12 rounded-full bg-white text-[#0c0d10] font-display text-[15px] font-semibold hover:bg-neutral-200 active:scale-[0.99] transition-all cursor-pointer"
                >
                  I'm in!
                </button>

                {/* Google & WhatsApp quick buttons matching Image 2 */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={handleGoogleClick}
                    className="h-11 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="w-5 h-5 rounded-full bg-white text-violet-700 font-bold text-[11px] flex items-center justify-center">
                      G
                    </span>
                    <span>{googleLoading ? 'Connecting...' : 'Google'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhatsappOpen((p) => !p)}
                    className="h-11 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>
                </div>

                {whatsappOpen && (
                  <form onSubmit={handleWhatsAppSubmit} className="rounded-2xl bg-[#16181d] border border-white/[0.1] p-3.5 space-y-2.5">
                    <label htmlFor="wa-phone" className="block text-xs font-semibold text-neutral-300">
                      WhatsApp Phone Number
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="wa-phone"
                        type="tel"
                        value={whatsappPhone}
                        onChange={(e) => setWhatsappPhone(e.target.value)}
                        placeholder="+263 77 123 4567"
                        className="flex-1 h-10 px-3 rounded-xl bg-[#0c0d10] border border-white/[0.1] text-sm focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Continue
                      </button>
                    </div>
                    {errors.whatsapp && <p className="text-xs text-rose-400">{errors.whatsapp}</p>}
                  </form>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-neutral-400 pt-1">
                  <button
                    type="button"
                    onClick={() => onStepChange('signup')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Create account
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onGuestEnter}
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-medium transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Continue as Guest (Preview)</span>
                  </button>
                  {onOpenTutorial && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={onOpenTutorial}
                        className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Tutorial</span>
                      </button>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-center text-neutral-500">
                  Each account is isolated per user & device. Guest mode offers locked previews & tutorials only.
                </p>
              </div>
            </div>
          )}

          {(step === 'signin' || step === 'signup') && (
            <div className="animate-slide-up space-y-5">
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    onStepChange('welcome');
                  }}
                  aria-label="Back to welcome"
                  className="w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="space-y-1.5">
                  <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-white">
                    {step === 'signin' ? 'Sign in to Nexa' : 'Create your Nexa account'}
                  </h1>
                  <p className="text-sm text-neutral-400">
                    {step === 'signin'
                      ? 'Sync your saved reels, bag, and reward balance with Firebase.'
                      : 'Set up your profile and customize your style categories.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#16181d] border border-white/[0.07]" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={step === 'signin'}
                  onClick={() => {
                    setErrors({});
                    onStepChange('signin');
                  }}
                  className={`h-10 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    step === 'signin' ? 'bg-white text-[#0c0d10]' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={step === 'signup'}
                  onClick={() => {
                    setErrors({});
                    onStepChange('signup');
                  }}
                  className={`h-10 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    step === 'signup' ? 'bg-white text-[#0c0d10]' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={(e) => handleSubmit(e, step)} noValidate className="space-y-3.5">
                {step === 'signup' && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="block text-xs font-medium text-neutral-300">
                      Full name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#16181d] border border-white/[0.1] text-white placeholder:text-neutral-500 text-sm focus:outline-none focus:border-white/40 transition-colors"
                      />
                    </div>
                    {errors.name && (
                      <p className="text-xs text-rose-400" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-medium text-neutral-300">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@nexa.app"
                      className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#16181d] border border-white/[0.1] text-white placeholder:text-neutral-500 text-sm focus:outline-none focus:border-white/40 transition-colors"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-rose-400" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-neutral-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={step === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full h-12 pl-10 pr-11 rounded-xl bg-[#16181d] border border-white/[0.1] text-white placeholder:text-neutral-500 text-sm focus:outline-none focus:border-white/40 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-rose-400" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-12 rounded-full bg-white text-[#0c0d10] disabled:opacity-60 font-display text-sm font-semibold hover:bg-neutral-200 active:scale-[0.99] transition-all cursor-pointer mt-2"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : step === 'signin'
                      ? 'Sign In'
                      : 'Continue to Create Profile'}
                </button>
              </form>

              {googleError && (
                <p className="text-xs text-rose-400 text-center">{googleError}</p>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleClick}
                  className="w-full h-11 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-full bg-white text-violet-700 font-bold text-xs flex items-center justify-center">
                    G
                  </span>
                  <span>{googleLoading ? 'Signing in with Google...' : 'Sign in with Google'}</span>
                </button>

                <button
                  type="button"
                  onClick={onGuestEnter}
                  className="w-full h-11 rounded-full bg-[#16181d] border border-amber-500/30 text-amber-200 text-sm font-medium hover:bg-[#1e2128] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Continue as Guest (Preview Only)</span>
                </button>
              </div>
            </div>
          )}

          {/* Fixed Create Your Profile screen */}
          {step === 'create-profile' && (
            <div className="animate-slide-up space-y-4">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  onStepChange(profileOrigin);
                }}
                aria-label="Go back"
                className="w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <div className="text-center space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight">Create Your Profile</h1>
                <p className="text-sm text-neutral-400">Let others know who you are on Nexa.</p>
              </div>

              {/* Circular avatar upload with clear placeholder & validation */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload profile photo"
                    className="w-24 h-24 rounded-full overflow-hidden border-2 border-violet-500/70 bg-[#16181d] flex items-center justify-center cursor-pointer"
                  >
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Profile preview" className="w-full h-full object-cover object-top" />
                    ) : (
                      <Camera className="w-8 h-8 text-neutral-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Choose avatar image"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 text-white border-2 border-[#0c0d10] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.6} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={() => setAvatarPreview('')}
                    className="text-[11px] text-neutral-400 hover:text-rose-400 cursor-pointer"
                  >
                    Remove photo
                  </button>
                )}
                {avatarError && <p className="text-xs text-rose-400">{avatarError}</p>}
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="cp-displayname" className="block text-xs font-medium text-neutral-300">
                    Display Name
                  </label>
                  <input
                    id="cp-displayname"
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    placeholder="Your full name or creator name"
                    className="w-full h-11 px-4 rounded-xl bg-[#16181d] border border-white/[0.1] text-white text-sm focus:outline-none focus:border-violet-500"
                  />
                  {errors.name && <p className="text-xs text-rose-400">{errors.name}</p>}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="cp-handle" className="font-medium text-neutral-300">
                      Username
                    </label>
                    {validateHandle(handleInput) && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <Check className="w-3 h-3" /> Available
                      </span>
                    )}
                  </div>
                  <input
                    id="cp-handle"
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(normalizeHandleInput(e.target.value))}
                    placeholder="@username"
                    className="w-full h-11 px-4 rounded-xl bg-[#16181d] border border-white/[0.1] text-white text-sm focus:outline-none focus:border-violet-500"
                  />
                  {errors.handle && <p className="text-xs text-rose-400">{errors.handle}</p>}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="cp-bio" className="font-medium text-neutral-300">
                      Bio (Optional)
                    </label>
                    <span className="text-neutral-500 font-mono-num">{bioInput.length}/150</span>
                  </div>
                  <textarea
                    id="cp-bio"
                    rows={2}
                    maxLength={150}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="Tell us about yourself..."
                    className="w-full p-3 rounded-xl bg-[#16181d] border border-white/[0.1] text-white text-sm focus:outline-none focus:border-violet-500 resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-neutral-300">Primary Category</p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                    {ALL_STYLE_CATEGORIES.map((c) => {
                      const active = primaryCategory === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setPrimaryCategory(c.id)}
                          className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-violet-600 text-white'
                              : 'bg-[#16181d] border border-white/[0.1] text-neutral-300 hover:border-white/30'
                          }`}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const resolvedName = displayNameInput.trim();
                    const normalized = normalizeHandleInput(handleInput);
                    const nextErrors: typeof errors = {};
                    if (resolvedName.length < 2) {
                      nextErrors.name = 'Enter a display name (at least 2 characters).';
                    }
                    if (!validateHandle(normalized)) {
                      nextErrors.handle = 'Enter a valid username like @nexauser (2–30 chars).';
                    }
                    if (Object.keys(nextErrors).length > 0) {
                      setErrors(nextErrors);
                      return;
                    }
                    setErrors({});
                    setHandleInput(normalized);
                    setPendingUser((prev) => ({
                      name: resolvedName,
                      email: prev?.email ?? email ?? 'member@nexa.app',
                      isNewUser: true,
                    }));
                    if (!selectedCategories.includes(primaryCategory)) {
                      onToggleCategory(primaryCategory);
                    }
                    onStepChange('categories');
                  }}
                  className="w-full h-12 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-display text-sm font-semibold transition-colors cursor-pointer"
                >
                  Create Profile
                </button>
              </div>
            </div>
          )}

          {step === 'categories' && (
            <div className="animate-slide-up space-y-6">
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => onStepChange('create-profile')}
                  aria-label="Back to create profile"
                  className="w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="space-y-1.5">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                    Personalize your Category Profile
                  </h1>
                  <p className="text-sm text-neutral-400">
                    Choose the categories prioritized in your Nexa Watch feed and Market.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto no-scrollbar pr-0.5">
                {ALL_STYLE_CATEGORIES.map((cat) => {
                  const selected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onToggleCategory(cat.id)}
                      aria-pressed={selected}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-white text-[#0c0d10] border-white'
                          : 'bg-[#16181d] text-white border-white/[0.08] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display text-sm font-semibold">{cat.label}</span>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </div>
                      <p
                        className={`text-xs leading-snug ${
                          selected ? 'text-neutral-700' : 'text-neutral-400'
                        }`}
                      >
                        {cat.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  const finalUser = pendingUser ?? {
                    name: displayNameInput.trim() || 'Nexa Member',
                    email: email || 'alex@nexa.app',
                    isNewUser: true,
                  };
                  onCompleteAuth({
                    ...finalUser,
                    handle: validateHandle(handleInput) ? handleInput.trim() : undefined,
                    bio: bioInput.trim() || undefined,
                    avatarUrl: avatarPreview || ASSETS.appLogo,
                  });
                }}
                className="w-full h-12 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-display text-sm font-semibold transition-colors cursor-pointer"
              >
                Finish Setup ({selectedCategories.length} selected)
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
