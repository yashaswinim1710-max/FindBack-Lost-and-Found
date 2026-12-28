import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { ItemCard } from '../components/ItemCard';
import { useFindBack } from '../context/FindBackContext';
import { BADGE_TIERS, CATEGORY_DETAILS } from '../data/sampleData';
import {
  ITEM_CATEGORIES,
  ItemCategory,
  ItemReport,
  ItemType,
  matchesCategoryFilter,
  NavRoute,
} from '../types/findback';

interface HomePageProps {
  onNavigate: (route: NavRoute) => void;
  onSelectCategory: (category: ItemCategory, targetRoute?: 'lost' | 'found') => void;
  onOpenReport: (type: ItemType) => void;
  onSelectItem: (item: ItemReport) => void;
  onSearchSubmit: (query: string, category: ItemCategory | 'All', scope: 'lost' | 'found') => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    number: '01.',
    title: 'Register or log in.',
    description:
      'Sign in with your verified account so every report and verification response is tied to an authenticated user.',
  },
  {
    number: '02.',
    title: 'Report a lost or found item.',
    description:
      'Log the item name, category, and location (plus one verification question for found items). Found reports never display photographs.',
  },
  {
    number: '03.',
    title: 'Search and submit a verification answer.',
    description:
      'Browse the Lost Items and Found Items directories by name, category, and location, then click Verify or Claim to answer privately.',
  },
  {
    number: '04.',
    title: 'Finder chats privately with claimants.',
    description:
      'Only the finder reviews all submitted answers and can start separate, private 1-to-1 conversations with each claimant.',
  },
  {
    number: '05.',
    title: 'Confirm safe return.',
    description:
      'Coordinate in private chat and let the original owner click "I Have Received the Item" on their Lost Item report to mark both reports Returned Safely and award +100 points.',
  },
];

export function HomePage({
  onNavigate,
  onSelectCategory,
  onOpenReport,
  onSelectItem,
  onSearchSubmit,
}: HomePageProps) {
  const {
    user,
    samaritanProfile,
    items,
    lostItems,
    foundItems,
    leaderboard,
    isLoadingData,
  } = useFindBack();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchCategory, setSearchCategory] = useState<ItemCategory | 'All'>('All');
  const [searchScope, setSearchScope] = useState<'found' | 'lost'>('found');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [handoverImgFailed, setHandoverImgFailed] = useState(false);
  const [emblemImgFailed, setEmblemImgFailed] = useState(false);

  const recentLost = useMemo(() => lostItems.slice(0, 3), [lostItems]);
  const recentFound = useMemo(() => foundItems.slice(0, 3), [foundItems]);
  const topSamaritans = useMemo(() => leaderboard.slice(0, 5), [leaderboard]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ITEM_CATEGORIES.forEach((cat) => {
      counts[cat] = 0;
    });
    items.forEach((item) => {
      if (item.statusLabel !== 'Returned Safely') {
        const bucket =
          item.category === 'Mobiles' || item.category === 'Laptops'
            ? 'Electronics'
            : item.category;
        counts[bucket] = (counts[bucket] || 0) + 1;
      }
    });
    return counts;
  }, [items]);

  const instantMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter((item) => {
        if (!matchesCategoryFilter(item.category, searchCategory)) return false;
        return (
          item.title.toLowerCase().includes(q) ||
          (item.description?.toLowerCase().includes(q) ?? false) ||
          item.location.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 3);
  }, [items, searchTerm, searchCategory]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchTerm, searchCategory, searchScope);
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left column: Proposition + Dual CTAs + Search */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#0F766E] mb-3">
                FindBack – Lost and Found · Privacy-First Verification
              </p>

              <h1
                className="font-display font-extrabold text-[#0F2138] tracking-tight leading-[1.08] mb-5"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Lost Something? Let&apos;s Bring It Back!
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-7">
                FindBack is a community lost-and-found platform for campuses, transit riders,
                and local neighborhoods. To protect owners from false claims, photographs of
                found belongings are never published—matches happen through private
                ownership verification.
              </p>

              {/* Report Lost & Report Found Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 mb-8">
                <button
                  type="button"
                  onClick={() => onOpenReport('lost')}
                  className="px-6 py-3 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  Report Lost
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReport('found')}
                  className="px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2138]"
                >
                  Report Found
                </button>
              </div>

              {/* Integrated Search Bar */}
              <form
                onSubmit={handleSearch}
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="relative flex-1 flex items-center">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search watches, bottles, laptops, keys, or locations..."
                    aria-label="Search lost and found items"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2138] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>

                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value as ItemCategory | 'All')}
                  aria-label="Filter by category"
                  className="px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2138] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="All">All Categories</option>
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={searchScope}
                  onChange={(e) => setSearchScope(e.target.value as 'found' | 'lost')}
                  aria-label="Search scope"
                  className="px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2138] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="found">Found Items</option>
                  <option value="lost">Lost Items</option>
                </select>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </form>

              {/* Instant Live Search Results Preview when typing */}
              {searchTerm.trim().length > 0 && (
                <div className="mt-3 bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span>Instant matches for &ldquo;{searchTerm.trim()}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => onSearchSubmit(searchTerm, searchCategory, searchScope)}
                      className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      View all in directory
                    </button>
                  </div>
                  {instantMatches.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No matching reports in the database yet. Try another keyword or file a
                      new report.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {instantMatches.map((match) => (
                        <button
                          key={match.id}
                          type="button"
                          onClick={() => onSelectItem(match)}
                          className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F2138] truncate">
                              {match.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {match.type === 'found' ? 'Found' : 'Lost'} · {match.category} ·{' '}
                              {match.location}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right column: Editorial Visual */}
            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-[#0F2138] relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_civic_hub_1797047589677.jpg"
                    alt="Modern community transit atrium representing FindBack lost and found recovery"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white bg-gradient-to-br from-[#0F2138] to-[#0F766E]">
                    <ShieldCheck className="w-12 h-12 text-teal-300 mb-3" />
                    <p className="text-lg font-bold">FindBack Recovery Network</p>
                    <p className="text-xs text-slate-300 mt-1 max-w-xs">
                      Privacy-protected lost and found reporting with private ownership checks.
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091526]/90 via-[#091526]/45 to-transparent p-6">
                  <p className="text-xs font-medium text-teal-300 mb-1">
                    Zero-Photo Privacy Standard
                  </p>
                  <p className="text-sm text-white leading-snug">
                    Found belongings omit photographs so rightful owners can prove
                    identifying details privately.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Honest Platform Summary Strip (no fabricated metrics) */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-bold text-[#0F2138]">No Found-Item Photos</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Found listings intentionally exclude images so only the real owner knows unique
                details.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-[#0F766E]">Private Ownership Checks</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Verification questions and answers stay protected between the claimant and
                report owner.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-[#0F2138]">Real-Time Firestore Records</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Every report, category count, and verified return on FindBack comes directly
                from live database records.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Cards */}
      <section className="bg-[#F8FAFC] py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2138] tracking-tight">
                Browse by Category
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Live counts of active lost and found reports stored in Cloud Firestore.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('found')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#0F2138] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse all found listings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CATEGORY_DETAILS.map((cat) => {
              const count = categoryCounts[cat.name] ?? 0;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => onSelectCategory(cat.name, 'found')}
                  className="group text-left bg-white border border-slate-200 hover:border-[#0D9488] rounded-xl p-5 transition-colors duration-150 flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#0F2138]/6 group-hover:bg-[#0D9488]/12 text-[#0F2138] group-hover:text-[#0F766E] flex items-center justify-center mb-4 transition-colors">
                      <CategoryIcon category={cat.name} className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#0F2138] mb-1">{cat.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{cat.subtitle}</p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#0F2138] tabular-nums">
                      {count} {count === 1 ? 'active report' : 'active reports'}
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F766E] transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Recent Lost Items & Recent Found Items */}
      <section className="bg-white py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Recent Lost Items */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2138] tracking-tight">
                  Recent Lost Items
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">
                  Active lost item reports from registered users.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lost')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2138] hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View all lost items ({lostItems.length})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {isLoadingData ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Loading lost item reports...
              </div>
            ) : recentLost.length === 0 ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-10 text-center">
                <p className="text-sm font-medium text-slate-700 mb-3">
                  No lost items reported yet.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenReport('lost')}
                  className="px-4 py-2 rounded-lg bg-[#0F2138] hover:bg-[#183252] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Report a Lost Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentLost.map((item) => (
                  <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
                ))}
              </div>
            )}
          </div>

          {/* Recent Found Items (Strictly NO photographs) */}
          <div className="pt-12 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2138] tracking-tight">
                  Recent Found Items
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">
                  Recovered belongings reported by users. Photographs are withheld so ownership
                  is verified truthfully.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('found')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#0F2138] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View all found items ({foundItems.length})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-[#0F766E] bg-[#0D9488]/6 border border-[#0D9488]/20 rounded-lg px-4 py-2.5 mb-7">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Privacy-Protected Directory: No photographs of found belongings are displayed
                on FindBack.
              </span>
            </div>

            {isLoadingData ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Loading found item reports...
              </div>
            ) : recentFound.length === 0 ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-10 text-center">
                <p className="text-sm font-medium text-slate-700 mb-3">
                  No found items reported yet.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenReport('found')}
                  className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Report a Found Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentFound.map((item) => (
                  <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. How FindBack Works */}
      <section className="bg-[#F8FAFC] py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-white">
                {!handoverImgFailed ? (
                  <img
                    src="/src/assets/images/verification_handover_1797047591525.jpg"
                    alt="Safe public handover after private ownership verification"
                    referrerPolicy="no-referrer"
                    onError={() => setHandoverImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100 text-[#0F2138]">
                    <ShieldCheck className="w-10 h-10 text-[#0D9488] mb-3" />
                    <p className="font-bold">Private Verification Workflow</p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2138] tracking-tight mb-3">
                How FindBack Works
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-7 max-w-xl">
                Five clear steps to report, match, verify, and safely return misplaced
                belongings.
              </p>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {HOW_IT_WORKS_STEPS.map((step) => (
                  <div key={step.number} className="py-4 flex items-start gap-5">
                    <span className="font-mono text-sm font-bold text-[#0D9488] tabular-nums pt-0.5">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#0F2138]">{step.title}</h3>
                      <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Good Samaritan Rewards Preview (Real Points & Verified Contributors Only) */}
      <section className="bg-[#0F2138] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left column: Points & Badges */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-semibold text-teal-300 mb-2">
                  Good Samaritan Program
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Points for Verified Returns Only
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed mt-2.5">
                  Every newly registered user receives 25 welcome points once upon first
                  registration. Additional points (+100 pts) are awarded to the finder only
                  after the original Lost Item owner confirms receiving their item.
                </p>
              </div>

              {/* Emblem Visual */}
              <div className="rounded-xl overflow-hidden border border-white/15 bg-[#091526] aspect-[4/3]">
                {!emblemImgFailed ? (
                  <img
                    src="/src/assets/images/samaritan_emblem_1797047590129.jpg"
                    alt="Good Samaritan community recognition emblem"
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6">
                    <Award className="w-12 h-12 text-teal-300" />
                  </div>
                )}
              </div>

              {/* Badge Milestones Grid */}
              <div className="grid grid-cols-2 gap-3">
                {BADGE_TIERS.map((b) => (
                  <div
                    key={b.tier}
                    className="p-3.5 rounded-xl bg-white/6 border border-white/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-white">{b.tier}</span>
                      <span className="font-mono text-xs text-teal-300 tabular-nums">
                        {b.minPoints}+ pts
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">{b.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right column: Genuine Contributors Preview */}
            <div className="lg:col-span-7 bg-white text-[#0F2138] rounded-2xl border border-slate-200 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200">
                <div>
                  <h3 className="text-xl font-bold text-[#0F2138]">
                    Verified Contributors
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Registered members who have completed verified returns
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Rewards Page</span>
                </button>
              </div>

              {user && samaritanProfile && (
                <div className="mt-4 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Your Current Balance</p>
                    <p className="text-sm font-bold text-[#0F2138]">
                      {samaritanProfile.displayName} · {samaritanProfile.tierBadge}
                    </p>
                  </div>
                  <p className="font-mono text-lg font-extrabold text-[#0F766E] tabular-nums">
                    {samaritanProfile.points.toLocaleString()} pts
                  </p>
                </div>
              )}

              {topSamaritans.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No verified returns recorded yet. Points appear here once a member
                  completes a verified item return.
                </div>
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-3">Rank</th>
                        <th className="py-3 pr-3">Member</th>
                        <th className="py-3 pr-3">Badge</th>
                        <th className="py-3 pr-3 text-right">Returned</th>
                        <th className="py-3 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {topSamaritans.map((person, index) => (
                        <tr key={person.userId} className="hover:bg-slate-50/80">
                          <td className="py-3.5 pr-3 font-mono font-bold text-[#0F2138] tabular-nums">
                            #{index + 1}
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-[#0F2138]">
                              {person.displayName}
                            </div>
                            <div className="text-xs text-slate-500">{person.district}</div>
                          </td>
                          <td className="py-3.5 pr-3 text-xs font-semibold text-[#0F766E]">
                            {person.tierBadge}
                          </td>
                          <td className="py-3.5 pr-3 text-right font-mono text-slate-600 tabular-nums">
                            {person.itemsReturned}
                          </td>
                          <td className="py-3.5 text-right font-mono font-bold text-[#0F2138] tabular-nums">
                            {person.points.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-[#0F2138]">Point Policy:</span> 25
                  welcome pts on first signup · +100 pts per Verified Return
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReport('found')}
                  className="text-xs font-semibold text-[#0F766E] hover:text-[#0F2138] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log a Found Item →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
