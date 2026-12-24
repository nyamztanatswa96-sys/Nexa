import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Globe,
  HelpCircle,
  Link2,
  Lock,
  MessageSquare,
  Repeat2,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { ReelPostSettings, ReelVisibility } from '../types/nexa';
import { AD_AUTH_DURATION_OPTIONS, generateAdVideoCode } from '../utils/studioLogic';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
        checked ? 'bg-teal-500' : 'bg-slate-200 dark:bg-white/15'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

interface MorePostOptionsSheetProps {
  open: boolean;
  settings: ReelPostSettings;
  onChange: (next: ReelPostSettings) => void;
  onClose: () => void;
}

export function MorePostOptionsSheet({
  open,
  settings,
  onChange,
  onClose,
}: MorePostOptionsSheetProps) {
  const [altOpen, setAltOpen] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="More post options"
    >
      <div className="relative z-10 w-full max-w-md max-h-[86vh] flex flex-col bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] shadow-2xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <span className="w-8" />
          <h2 className="font-display text-base font-bold">More</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close more options"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nexa-scroll p-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400">Privacy settings</p>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              <div className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <MessageSquare className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0" />
                  <span className="text-sm font-semibold">Allow comments</span>
                </div>
                <ToggleSwitch
                  checked={settings.allowComments}
                  onChange={(v) => onChange({ ...settings, allowComments: v })}
                  label="Allow comments"
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Repeat2 className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Allow reuse of content</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      Duet, Stitch, stickers, and add to Story
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.allowReuse}
                  onChange={(v) => onChange({ ...settings, allowReuse: v })}
                  label="Allow reuse of content"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400">Advanced settings</p>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              <div className="p-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setAltOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="px-1.5 py-0.5 rounded border border-slate-400 dark:border-white/40 text-[10px] font-bold tracking-tight shrink-0 mt-0.5">
                      ALT
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Add alternative text</p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        {settings.altText
                          ? settings.altText
                          : 'Brief description for viewers using screen readers.'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${altOpen ? 'rotate-90' : ''}`} />
                </button>
                {altOpen && (
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={settings.altText}
                    onChange={(e) => onChange({ ...settings, altText: e.target.value })}
                    placeholder="Describe the outfit, scene, or product clearly..."
                    className="w-full rounded-xl bg-white dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                )}
              </div>

              <div className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Sparkles className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">AI-generated content</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      Add a label when your reel or lookbook was generated or edited with AI.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.aiGenerated}
                  onChange={(v) => onChange({ ...settings, aiGenerated: v })}
                  label="AI-generated content"
                />
              </div>

              <div className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <ScanSearch className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Allow visual search</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      Eligible for visual search so shoppers can find matching products.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.allowVisualSearch}
                  onChange={(v) => onChange({ ...settings, allowVisualSearch: v })}
                  label="Allow visual search"
                />
              </div>

              <div className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Download className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Save to device</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      Automatically save a copy unless a guideline issue is found.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.saveToDevice}
                  onChange={(v) => onChange({ ...settings, saveToDevice: v })}
                  label="Save to device"
                />
              </div>

              <div className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <ShieldCheck className="w-5 h-5 text-slate-600 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Download posts with watermark</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      Applies only to videos and photos posted by your account.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.downloadWithWatermark}
                  onChange={(v) => onChange({ ...settings, downloadWithWatermark: v })}
                  label="Download posts with watermark"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DisclosureAdsModalProps {
  open: boolean;
  settings: ReelPostSettings;
  onSave: (next: ReelPostSettings) => void;
  onClose: () => void;
}

export function DisclosureAdsModal({
  open,
  settings,
  onSave,
  onClose,
}: DisclosureAdsModalProps) {
  const [draft, setDraft] = useState<ReelPostSettings>(settings);
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);
  const [customDays, setCustomDays] = useState(String(settings.adAuthDurationDays || 365));
  const [copiedCode, setCopiedCode] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  if (!open) return null;

  const handleToggleAdAuth = (enabled: boolean) => {
    if (enabled) {
      setDraft((prev) => ({
        ...prev,
        adAuthorization: true,
        adVideoCode: prev.adVideoCode || generateAdVideoCode(String(Date.now())),
      }));
      setPeriodPickerOpen(true);
    } else {
      setDraft((prev) => ({
        ...prev,
        adAuthorization: false,
        anchorAuthorization: false,
        onlyShowAsAds: false,
      }));
    }
  };

  const handleCopyCode = () => {
    if (!draft.adVideoCode) return;
    navigator.clipboard?.writeText(draft.adVideoCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Disclosure and ads setting"
    >
      <div className="relative z-10 w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] shadow-2xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-8 h-8 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-base font-bold">Disclosure and ads setting</h2>
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            aria-label="Ad disclosure help"
            className="w-8 h-8 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <HelpCircle className="w-5 h-5 text-slate-500 dark:text-neutral-300" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nexa-scroll p-5 space-y-5">
          {showHelp && (
            <div className="rounded-2xl bg-violet-500/10 border border-violet-500/25 p-3.5 text-xs text-slate-700 dark:text-neutral-200 leading-relaxed">
              Disclosing commercial content adds a transparent Sponsored label on Watch and protects your creator monetization standing under Nexa Branded Content rules.
            </div>
          )}

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
              Content disclosure settings
            </p>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Disclose commercial content</p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                  Let others know this post promotes a brand or business.
                </p>
              </div>
              <ToggleSwitch
                checked={draft.commercialContent}
                onChange={(v) => setDraft({ ...draft, commercialContent: v })}
                label="Disclose commercial content"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400">Ad settings</p>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Ad authorization</p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                    Permit authorized partners to boost this reel as ad creative.
                  </p>
                </div>
                <ToggleSwitch
                  checked={draft.adAuthorization}
                  onChange={handleToggleAdAuth}
                  label="Ad authorization"
                />
              </div>

              {draft.adAuthorization && (
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold">
                      Authorization lasts {draft.adAuthDurationDays} days
                    </p>
                    <button
                      type="button"
                      onClick={() => setPeriodPickerOpen(true)}
                      className="h-8 px-3 rounded-lg bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-xs font-semibold cursor-pointer"
                    >
                      Extend
                    </button>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Video code</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      Share this unique code with a brand to launch Spark Boost ads.
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-black/30 border border-black/[0.08] dark:border-white/[0.1] font-mono text-xs font-semibold">
                        {draft.adVideoCode || generateAdVideoCode('NEXA')}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="h-9 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
                    <div>
                      <p className="text-sm font-semibold flex items-center gap-1.5">
                        <Link2 className="w-4 h-4 text-slate-500" />
                        Anchor authorization
                      </p>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                        Allow a brand to attach their website, Instant Form, or app link for their campaign.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={draft.anchorAuthorization}
                      onChange={(v) => setDraft({ ...draft, anchorAuthorization: v })}
                      label="Anchor authorization"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400">Display settings</p>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Show through ads only</p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                  Video will be available for ads only and won&apos;t appear publicly on your profile.
                </p>
              </div>
              <ToggleSwitch
                checked={draft.onlyShowAsAds}
                onChange={(v) => setDraft({ ...draft, onlyShowAsAds: v })}
                label="Show through ads only"
              />
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
          <p className="text-[11px] text-slate-500 dark:text-neutral-400 text-center">
            By saving, you agree to the Nexa <strong className="text-slate-700 dark:text-white">Branded Content Policy</strong>.
          </p>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="w-full h-11 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold cursor-pointer transition-colors"
          >
            Save
          </button>
        </div>

        {periodPickerOpen && (
          <div className="absolute inset-0 z-20 flex items-end bg-black/55">
            <div className="w-full bg-white dark:bg-[#1a1d24] rounded-t-3xl p-5 space-y-4 animate-slide-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Select available period</h3>
                <button
                  type="button"
                  onClick={() => setPeriodPickerOpen(false)}
                  aria-label="Close duration picker"
                  className="w-8 h-8 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {AD_AUTH_DURATION_OPTIONS.map((days) => {
                  const selected = draft.adAuthDurationDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, adAuthDurationDays: days }));
                        setCustomDays(String(days));
                      }}
                      className="w-full py-3 flex items-center justify-between text-sm font-medium cursor-pointer"
                    >
                      <span>{days} days</span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selected ? 'border-rose-500' : 'border-slate-300 dark:border-white/25'
                        }`}
                      >
                        {selected && <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />}
                      </span>
                    </button>
                  );
                })}
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Custom period (days)</span>
                  <input
                    type="number"
                    min={1}
                    max={730}
                    value={customDays}
                    onChange={(e) => {
                      setCustomDays(e.target.value);
                      const parsed = Number(e.target.value);
                      if (parsed >= 1 && parsed <= 730) {
                        setDraft((prev) => ({ ...prev, adAuthDurationDays: Math.round(parsed) }));
                      }
                    }}
                    className="w-24 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-white/10 text-right text-sm font-mono-num focus:outline-none"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-neutral-400">
                A unique video code will be ready to share with brands after you authorize and save.
              </p>

              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({
                    ...prev,
                    adAuthorization: true,
                    adVideoCode: prev.adVideoCode || generateAdVideoCode(String(Date.now())),
                  }));
                  setPeriodPickerOpen(false);
                }}
                className="w-full h-11 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold cursor-pointer"
              >
                Authorize
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface VisibilityPickerSheetProps {
  open: boolean;
  value: ReelVisibility;
  onChange: (next: ReelVisibility) => void;
  onClose: () => void;
}

export function VisibilityPickerSheet({
  open,
  value,
  onChange,
  onClose,
}: VisibilityPickerSheetProps) {
  if (!open) return null;

  const options: Array<{ id: ReelVisibility; label: string; desc: string; icon: typeof Globe }> = [
    { id: 'everyone', label: 'Everyone', desc: 'Visible on Watch For You and your public profile', icon: Globe },
    { id: 'friends', label: 'Friends', desc: 'Visible only to followers you follow back', icon: Users },
    { id: 'only-me', label: 'Only me', desc: 'Saved privately inside your locked profile tab', icon: Lock },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Post visibility">
      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#14171c] text-slate-900 dark:text-white rounded-t-3xl sm:rounded-3xl border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-3 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Who can view this post</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close visibility picker"
            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          {options.map(({ id, label, desc, icon: Icon }) => {
            const active = value === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onChange(id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet-600/10 border-violet-500/40'
                    : 'bg-slate-50 dark:bg-white/[0.03] border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">{label}</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">{desc}</p>
                  </div>
                </div>
                {active && <Check className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
