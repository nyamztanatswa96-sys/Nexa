import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import type { ServiceBooking, ServiceCategory, ServiceOffering } from '../types/nexa';
import { SEED_SERVICES } from '../data/services';
import { filterRealisticServices } from '../utils/musicProfileLogic';
import { formatCompactCount, formatCurrency } from '../utils/nexaLogic';
import { MediaImage } from './MediaImage';

const SERVICE_CATEGORIES: ServiceCategory[] = [
  'All',
  'Music',
  'Delivery',
  'Production',
  'Tech Support',
  'Protection',
];

const PAYMENT_METHODS = [
  'Card ·••• 4821',
  'EcoCash Mobile Money',
  'Nexa Cash Balance',
  'LEE Token Pay',
] as const;

interface ServicesSectionProps {
  bookings: ServiceBooking[];
  onBookService: (booking: ServiceBooking) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function ServicesSection({
  bookings,
  onBookService,
  title = 'Verified Services',
  subtitle = 'Book insured delivery, studio mixing, 4K creator shoots, live DJs, repairs, and NexaCare+ protection.',
  compact = false,
}: ServicesSectionProps) {
  const [category, setCategory] = useState<ServiceCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedService, setSelectedService] = useState<ServiceOffering | null>(null);

  // Booking form state
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [location, setLocation] = useState('Harare CBD');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(
    () => filterRealisticServices(SEED_SERVICES, category, query),
    [category, query]
  );

  const openBooking = (srv: ServiceOffering) => {
    setSelectedService(srv);
    setLocation(srv.location.split('·')[0].split(',')[0].trim() || 'Harare CBD');
    setNotes('');
    setFormError('');
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;
    if (!preferredDate) {
      setFormError('Choose a preferred date for your booking.');
      return;
    }
    if (location.trim().length < 3) {
      setFormError('Enter a city, studio, or delivery address.');
      return;
    }
    const booking: ServiceBooking = {
      id: `BKG-${Date.now().toString().slice(-6)}`,
      serviceId: selectedService.id,
      serviceTitle: selectedService.title,
      provider: selectedService.provider,
      price: selectedService.price,
      date: preferredDate,
      location: location.trim(),
      notes: notes.trim(),
      paymentMethod,
      status: 'Confirmed',
      createdAt: 'Just now',
    };
    onBookService(booking);
    setSelectedService(null);
  };

  return (
    <div className="space-y-5">
      {/* Section Heading & Search */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <span>{title}</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Insured
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 max-w-2xl">
            {subtitle}
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services..."
            aria-label="Search verified services"
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        role="tablist"
        aria-label="Service categories"
      >
        {SERVICE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat)}
              className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-[#0c0d10]'
                  : 'bg-white dark:bg-[#16181d] text-slate-600 dark:text-neutral-300 border border-black/[0.08] dark:border-white/[0.08] hover:border-slate-400 dark:hover:border-white/25'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Your Booked Services */}
      {bookings.length > 0 && (
        <section className="rounded-2xl bg-emerald-500/8 dark:bg-emerald-500/10 border border-emerald-500/25 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-emerald-800 dark:text-emerald-300">
              Your Booked Services ({bookings.length})
            </h3>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              Buyer Protection Active
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {bookings.slice(0, 4).map((bk) => (
              <div
                key={bk.id}
                className="rounded-xl bg-white dark:bg-[#14171c] border border-emerald-500/20 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold truncate">{bk.serviceTitle}</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                    {bk.id} · {bk.date} · {bk.location}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {bk.status} · {bk.paymentMethod}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-bold shrink-0">
                  {formatCurrency(bk.price)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Services Grid */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08]">
          <p className="font-display font-semibold">No matching services</p>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Try switching categories or clearing your search.
          </p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
          {filtered.map((srv) => (
            <article
              key={srv.id}
              className="rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between hover:border-violet-500/40 transition-colors"
            >
              <div>
                <div className="relative aspect-[16/10] bg-neutral-900 overflow-hidden">
                  <MediaImage
                    src={srv.imageUrl}
                    alt={srv.title}
                    showHdBadge
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px] font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-300" />
                      {srv.turnaround}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {srv.rating} ({formatCompactCount(srv.completedCount)})
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 inline-flex items-center gap-1">
                        <span>{srv.provider}</span>
                        {srv.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                        <span className="text-slate-400 dark:text-neutral-500">· {srv.category}</span>
                      </p>
                      <h3 className="font-display text-base font-bold leading-snug mt-0.5">
                        {srv.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
                    {srv.summary}
                  </p>

                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 inline-flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{srv.location}</span>
                  </p>

                  <ul className="space-y-1 pt-1 border-t border-black/[0.06] dark:border-white/[0.06]">
                    {srv.includes.map((inc) => (
                      <li key={inc} className="text-[11.5px] text-slate-600 dark:text-neutral-300 flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono-num text-xl font-bold leading-none">
                    {formatCurrency(srv.price)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                    {srv.pricingUnit}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openBooking(srv)}
                  className="h-10 px-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#0c0d10] hover:opacity-90 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Book Service
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* In-App Booking Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Book ${selectedService.title}`}
        >
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSelectedService(null)} />
          <form
            onSubmit={handleConfirmBooking}
            className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#14171c] text-slate-900 dark:text-white border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto animate-slide-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                  {selectedService.provider} · {selectedService.category}
                </p>
                <h3 className="font-display text-lg font-bold leading-snug">
                  {selectedService.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 font-mono-num mt-0.5">
                  {formatCurrency(selectedService.price)} {selectedService.pricingUnit} · {selectedService.turnaround}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close booking form"
                className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="booking-date" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                  Preferred Date
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="booking-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="booking-location" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                  City / Address / Studio
                </label>
                <input
                  id="booking-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter delivery or studio location"
                  className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="booking-payment" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Payment Method
              </label>
              <select
                id="booking-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="booking-notes" className="block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Project / Delivery Notes (optional)
              </label>
              <textarea
                id="booking-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Include reference link, song BPM, device model, or handoff instructions..."
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#0c0d10] border border-black/[0.08] dark:border-white/[0.1] text-sm focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Protected by Nexa Service Guarantee · Free rescheduling up to 12 hours prior.</span>
            </div>

            {formError && <p className="text-xs text-rose-500 font-medium">{formError}</p>}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="h-11 rounded-full border border-black/[0.14] dark:border-white/[0.16] text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm · {formatCurrency(selectedService.price)}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
