import { Award, CheckCircle2 } from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import { BADGE_TIERS, computeSamaritanTier } from '../data/sampleData';
import { ItemType } from '../types/findback';

interface RewardsPageProps {
  onOpenReport: (type: ItemType) => void;
  onOpenAuth: () => void;
}

export function RewardsPage({ onOpenReport, onOpenAuth }: RewardsPageProps) {
  const { user, userProfile, samaritanProfile, leaderboard } = useFindBack();

  const currentPoints = userProfile?.rewardBalance ?? samaritanProfile?.points ?? 0;
  const currentItemsReturned =
    samaritanProfile?.itemsReturned ?? userProfile?.itemsReturned ?? 0;
  const currentTier = computeSamaritanTier(currentPoints, currentItemsReturned);
  const nextTier = BADGE_TIERS.find(
    (t) => t.minPoints > currentPoints || t.minReturns > currentItemsReturned
  );
  const progressPct = nextTier
    ? Math.min(
        100,
        Math.round(
          Math.min(
            currentPoints / Math.max(1, nextTier.minPoints),
            nextTier.minReturns > 0 ? currentItemsReturned / nextTier.minReturns : 1
          ) * 100
        )
      )
    : 100;

  return (
    <div className="bg-[#F8FAFC] min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Personal Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-[#0F2138] text-white rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-teal-300 mb-2">
                Good Samaritan Rewards
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
                Points Earned Through Verified Returns
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                FindBack keeps rewards simple and genuine. Every newly registered user
                receives 25 welcome points once upon first registration, and +100 points are
                awarded to the finder only when the original Lost Item owner confirms physically
                receiving their returned item.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="font-mono text-xl font-bold text-teal-300 tabular-nums">
                  25 pts
                </p>
                <p className="text-xs text-slate-300 mt-1">One-time welcome bonus on signup</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-teal-300 tabular-nums">
                  +100 pts
                </p>
                <p className="text-xs text-slate-300 mt-1">Verified item return completed</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-teal-300 tabular-nums">
                  0 pts
                </p>
                <p className="text-xs text-slate-300 mt-1">Subsequent logins or unverified claims</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-8 flex flex-col justify-between">
            {user && samaritanProfile ? (
              <>
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold text-[#0F766E]">
                      Your Active Standing
                    </span>
                    <span className="text-xs font-bold text-[#0F2138]">
                      {currentTier}
                    </span>
                  </div>
                  <p className="text-4xl font-extrabold text-[#0F2138] font-mono tabular-nums">
                    {currentPoints.toLocaleString()} pts
                  </p>
                  <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    {samaritanProfile.itemsReturned} verified items returned ·{' '}
                    {samaritanProfile.district}
                  </p>

                  <div className="mt-6">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                      <span>
                        {nextTier
                          ? `Progress to ${nextTier.tier} (${nextTier.minPoints} pts)`
                          : 'Highest Tier Reached'}
                      </span>
                      <span className="font-mono tabular-nums">{progressPct}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0D9488] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onOpenReport('found')}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Report a Found Item
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col justify-between h-full">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#0D9488]/10 text-[#0F766E] flex items-center justify-center mb-4">
                    <Award className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-[#0F2138] mb-2">
                    Track Your Good Samaritan Points
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Sign in or register to track your real verified return count, current
                    point balance, and Good Samaritan badge progress.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-6 w-full py-2.5 px-4 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Login / Register to View Rewards
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Badge Tiers */}
        <div>
          <h2 className="text-2xl font-bold text-[#0F2138] mb-6">
            Good Samaritan Badge Tiers
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BADGE_TIERS.map((badge) => {
              const unlocked = user
                ? currentPoints >= badge.minPoints &&
                  currentItemsReturned >= badge.minReturns
                : false;
              return (
                <div
                  key={badge.tier}
                  className={`bg-white border rounded-xl p-6 flex flex-col justify-between ${
                    unlocked ? 'border-[#0D9488]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-semibold text-[#0F766E] tabular-nums">
                        {badge.minReturns > 0
                          ? `${badge.minPoints}+ pts · ${badge.minReturns}+ returns`
                          : `${badge.minPoints}+ points`}
                      </span>
                      {unlocked && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Earned
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-[#0F2138] mb-2">{badge.tier}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {badge.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Genuine Contributors Leaderboard */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-bold text-[#0F2138]">
                Verified Contributors Leaderboard
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Only registered users who have completed verified item returns appear here.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {leaderboard.length}{' '}
              {leaderboard.length === 1 ? 'verified contributor' : 'verified contributors'}
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No verified returns recorded yet. Contributors appear here only after a real
              ownership claim is verified and completed.
            </div>
          ) : (
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Rank</th>
                    <th className="py-3 pr-4">Contributor</th>
                    <th className="py-3 pr-4">District</th>
                    <th className="py-3 pr-4">Badge Tier</th>
                    <th className="py-3 pr-4 text-right">Items Returned</th>
                    <th className="py-3 text-right">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {leaderboard.map((entry, idx) => {
                    const isMe = user?.uid === entry.userId;
                    return (
                      <tr
                        key={entry.userId}
                        className={isMe ? 'bg-[#0D9488]/6' : 'hover:bg-slate-50'}
                      >
                        <td className="py-3.5 pr-4 font-mono font-bold text-[#0F2138] tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#0F2138]">
                          {entry.displayName} {isMe ? '(You)' : ''}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">{entry.district}</td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-[#0F766E]">
                          {entry.tierBadge}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono text-slate-700 tabular-nums">
                          {entry.itemsReturned}
                        </td>
                        <td className="py-3.5 text-right font-mono font-bold text-[#0F2138] tabular-nums">
                          {entry.points.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
