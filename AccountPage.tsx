import { FormEvent, useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  LogOut,
  Mail,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { ThankYouGiftPrompt } from '../components/ThankYouGiftPrompt';
import { useFindBack } from '../context/FindBackContext';
import { computeSamaritanTier } from '../data/sampleData';
import { ItemReport, ItemType } from '../types/findback';

interface AccountPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenReport: (type: ItemType) => void;
  onSelectItem: (item: ItemReport) => void;
  onOpenConversation: (conversationId: string) => void;
}

export function AccountPage({
  onOpenAuth,
  onOpenReport,
  onSelectItem,
  onOpenConversation,
}: AccountPageProps) {
  const {
    user,
    userProfile,
    samaritanProfile,
    lostItems,
    foundItems,
    myClaimResponses,
    incomingClaimResponses,
    conversations,
    rewardTransactions,
    authNotice,
    clearAuthNotice,
    selectClaimantAndStartChat,
    markLostItemReceived,
    updateNeighborhood,
    resendVerificationEmail,
    logout,
  } = useFindBack();

  const [district, setDistrict] = useState(
    samaritanProfile?.district || userProfile?.neighborhood || 'Central District'
  );
  const [savingDistrict, setSavingDistrict] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [confirmingLostId, setConfirmingLostId] = useState<string | null>(null);
  const [selectedFoundMatchId, setSelectedFoundMatchId] = useState<string>('');
  const [submittingReceipt, setSubmittingReceipt] = useState(false);

  useEffect(() => {
    const next = samaritanProfile?.district || userProfile?.neighborhood;
    if (next) {
      setDistrict(next);
    }
  }, [samaritanProfile?.district, userProfile?.neighborhood]);

  if (!user) {
    return (
      <div className="bg-[#F8FAFC] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#0D9488]/10 text-[#0F766E] flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2138] mb-2">
            Sign in to View My Reports &amp; Account
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Manage your lost and found reports, answer reviews, private conversations, and
            verified Good Samaritan rewards.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="py-2.5 px-4 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="py-2.5 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myLostReports = lostItems.filter((item) => item.reporterId === user.uid);
  const myFoundReports = foundItems.filter((item) => item.reporterId === user.uid);
  const completedReturns = [
    ...myLostReports.filter((i) => i.statusLabel === 'Returned Safely'),
    ...myFoundReports.filter((i) => i.statusLabel === 'Returned Safely'),
    ...foundItems.filter(
      (i) =>
        i.statusLabel === 'Returned Safely' &&
        conversations.some((c) => c.foundItemId === i.id && c.claimantId === user.uid)
    ),
  ];

  const rewardBalance = userProfile?.rewardBalance ?? samaritanProfile?.points ?? 0;
  const itemsReturnedCount =
    samaritanProfile?.itemsReturned ?? userProfile?.itemsReturned ?? 0;
  const tierBadge = computeSamaritanTier(rewardBalance, itemsReturnedCount);
  const matchableFoundItems = foundItems.filter(
    (f) => !f.isLegacy && f.statusLabel !== 'Returned Safely' && f.reporterId !== user.uid
  );
  const registrationDate = userProfile?.createdAtMs
    ? new Date(userProfile.createdAtMs).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently registered';

  const handleSaveDistrict = async (e: FormEvent) => {
    e.preventDefault();
    setSavingDistrict(true);
    setSavedNotice(false);
    try {
      await updateNeighborhood(district);
      setSavedNotice(true);
    } finally {
      setSavingDistrict(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyError(null);
    try {
      await resendVerificationEmail();
      setVerifySent(true);
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
    }
  };

  const handleSelectClaimant = async (responseId: string) => {
    const resp = incomingClaimResponses.find((r) => r.id === responseId);
    if (!resp) return;
    const foundItem = foundItems.find((f) => f.id === resp.foundItemId);
    if (!foundItem) return;

    setActionError(null);
    setSelectingId(responseId);
    try {
      const convId = await selectClaimantAndStartChat(foundItem, resp);
      onOpenConversation(convId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setSelectingId(null);
    }
  };

  const openLostConfirmPrompt = (lostItem: ItemReport) => {
    setActionError(null);
    setConfirmingLostId(lostItem.id);
    const directMatch =
      matchableFoundItems.find((f) =>
        conversations.some((c) => c.foundItemId === f.id && c.claimantId === user.uid)
      ) ||
      matchableFoundItems.find((f) =>
        myClaimResponses.some((r) => r.foundItemId === f.id)
      );
    setSelectedFoundMatchId(directMatch?.id ?? '');
  };

  const handleConfirmLostReceived = async (lostItem: ItemReport) => {
    setActionError(null);
    setSubmittingReceipt(true);
    try {
      const matchedFound = selectedFoundMatchId
        ? matchableFoundItems.find((f) => f.id === selectedFoundMatchId) ?? null
        : null;
      await markLostItemReceived(lostItem, matchedFound);
      setConfirmingLostId(null);
      setSelectedFoundMatchId('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to mark lost item returned.'
      );
    } finally {
      setSubmittingReceipt(false);
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {authNotice && (
          <div
            role="status"
            className="bg-white border border-[#0D9488]/35 rounded-xl p-4 flex items-start justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
                  {authNotice.kind === 'registered'
                    ? authNotice.provider === 'google'
                      ? 'First-Time Google Registration'
                      : 'New Account Registered'
                    : authNotice.provider === 'google'
                      ? 'Returning Google Login'
                      : 'Account Login'}
                </p>
                <p className="text-sm text-[#0F2138] mt-0.5">{authNotice.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearAuthNotice}
              aria-label="Dismiss notice"
              className="p-1 text-slate-400 hover:text-[#0F2138] rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!user.emailVerified && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-xs text-amber-900">
              <Mail className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Verify your email address ({user.email})</p>
                <p className="mt-0.5">
                  {verifySent
                    ? 'A verification link has been sent to your inbox.'
                    : verifyError ||
                      'We sent a verification link when you registered. Confirming your email keeps account recovery secure.'}
                </p>
              </div>
            </div>
            {!verifySent && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="px-3.5 py-1.5 text-xs font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Resend Verification Email
              </button>
            )}
          </div>
        )}

        {/* Account Overview */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] mb-1">
              My Reports &amp; FindBack Account
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2138]">
              {userProfile?.displayName || user.displayName || 'Community Member'}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1.5">
              <span>{userProfile?.email || user.email} · Private email hidden</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Registered {registrationDate}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center gap-3">
              <Award className="w-5 h-5 text-[#0D9488]" />
              <div>
                <p className="text-xs text-slate-500">Reward Balance</p>
                <p className="text-sm font-bold text-[#0F2138] font-mono tabular-nums">
                  {rewardBalance} pts · {tierBadge}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* District Preference */}
        <form
          onSubmit={handleSaveDistrict}
          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-sm font-bold text-[#0F2138]">Home District</h2>
            <p className="text-xs text-slate-500">
              Displayed next to your name on the Verified Contributors table once you earn
              points.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={80}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
            <button
              type="submit"
              disabled={savingDistrict}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {savingDistrict ? 'Saving...' : 'Save'}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        </form>

        {/* Private Conversations */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#0F2138]">
                Private Conversations ({conversations.length})
              </h2>
              <p className="text-xs text-slate-500">
                Independent 1-to-1 chats between you and a finder or claimant. Strictly
                private to participants.
              </p>
            </div>
          </div>

          {conversations.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              No private conversations yet. Start a chat from any claimant response on your
              found reports.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {conversations.map((conv) => {
                const isFinder = conv.finderId === user.uid;
                const partner = isFinder ? conv.claimantName : conv.finderName;
                const relatedFound = foundItems.find((f) => f.id === conv.foundItemId);
                const convStatus =
                  conv.status === 'Closed' || relatedFound?.statusLabel === 'Returned Safely'
                    ? 'Closed'
                    : 'Active';
                return (
                  <div
                    key={conv.id}
                    className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#0F766E]">
                          {isFinder ? `Claimant: ${partner}` : `Finder: ${partner}`}
                        </span>
                        <span className="font-mono text-slate-500">{convStatus}</span>
                      </div>
                      <p className="font-bold text-[#0F2138] text-sm">{conv.foundItemName}</p>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                        {conv.lastMessageText || 'Conversation opened — send a message'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Open Chat</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Verification Answers Inbox & My Active Claims */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#0F2138] mb-1">
              Answers on Your Found Reports ({incomingClaimResponses.length})
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Privately review every claimant&apos;s answer and start separate 1-to-1 chats
              independently.
            </p>

            {actionError && (
              <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {actionError}
              </div>
            )}

            {incomingClaimResponses.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No claimant answers received yet.
              </p>
            ) : (
              <div className="space-y-3">
                {incomingClaimResponses.map((resp) => {
                  const foundItem = foundItems.find((f) => f.id === resp.foundItemId);
                  const existingConv = conversations.find(
                    (c) => c.foundItemId === resp.foundItemId && c.claimantId === resp.claimantId
                  );
                  const canStartChat =
                    !existingConv && foundItem && foundItem.statusLabel !== 'Returned Safely';

                  return (
                    <div
                      key={resp.id}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0F2138]">{resp.foundItemName}</span>
                        <span className="font-semibold text-[#0F766E]">
                          {foundItem?.statusLabel === 'Returned Safely' ||
                          resp.status === 'closed'
                            ? 'Returned Safely'
                            : existingConv
                              ? 'Chat Active'
                              : 'Pending Review'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">From: {resp.claimantName}</p>
                      <p className="text-sm text-slate-700">{resp.answer}</p>
                      {existingConv ? (
                        <button
                          type="button"
                          onClick={() => onOpenConversation(existingConv.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2138] bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Open Chat</span>
                        </button>
                      ) : canStartChat ? (
                        <button
                          type="button"
                          disabled={selectingId !== null}
                          onClick={() => handleSelectClaimant(resp.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>
                            {selectingId === resp.id ? 'Starting Chat...' : 'Start Chat'}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#0F2138] mb-1">
              Your Active Claims ({myClaimResponses.length})
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Verification answers you submitted on other users&apos; found item reports.
            </p>

            {myClaimResponses.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                You have not submitted any verification answers yet.
              </p>
            ) : (
              <div className="space-y-3">
                {myClaimResponses.map((resp) => {
                  const foundItem = foundItems.find((f) => f.id === resp.foundItemId);
                  const myConv = conversations.find(
                    (c) => c.foundItemId === resp.foundItemId && c.claimantId === user.uid
                  );
                  return (
                    <div
                      key={resp.id}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0F2138]">{resp.foundItemName}</span>
                        <span className="font-semibold text-[#0F766E]">
                          {foundItem?.statusLabel === 'Returned Safely' ||
                          resp.status === 'closed'
                            ? 'Returned Safely'
                            : myConv || resp.status === 'selected'
                              ? 'Chat Ready'
                              : 'Pending Review'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{resp.answer}</p>
                      {myConv && (
                        <button
                          type="button"
                          onClick={() => onOpenConversation(myConv.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Open Chat</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* My Lost Reports */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-[#0F2138]">
                My Lost Reports ({myLostReports.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm &ldquo;I Have Received the Item&rdquo; once your lost belonging is
                back with you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg cursor-pointer"
            >
              Report Lost
            </button>
          </div>

          {myLostReports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              You have not filed any lost item reports yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {myLostReports.map((item) => (
                <div key={item.id} className="space-y-2">
                  <ItemCard item={item} onSelect={onSelectItem} />
                  {item.statusLabel === 'Active' && confirmingLostId !== item.id && (
                    <button
                      type="button"
                      onClick={() => openLostConfirmPrompt(item)}
                      className="w-full py-2 px-3 text-xs font-semibold text-[#0F766E] bg-white border border-[#0D9488]/30 hover:bg-[#0D9488]/10 rounded-lg transition-colors cursor-pointer"
                    >
                      I Have Received the Item
                    </button>
                  )}
                  {item.statusLabel === 'Active' && confirmingLostId === item.id && (
                    <div className="p-3.5 rounded-xl bg-white border border-[#0D9488]/40 space-y-2.5">
                      <p className="text-xs font-bold text-[#0F2138]">
                        Are you sure you have received your item?
                      </p>
                      {matchableFoundItems.length > 0 && (
                        <div>
                          <label
                            htmlFor={`lost-match-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            Matching Found Item (awards +100 pts to finder)
                          </label>
                          <select
                            id={`lost-match-${item.id}`}
                            value={selectedFoundMatchId}
                            onChange={(e) => setSelectedFoundMatchId(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-[#0F2138] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                          >
                            <option value="">
                              Recovered outside FindBack (no matching found report)
                            </option>
                            {matchableFoundItems.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.title} · {f.location} ({f.reporterName})
                                {conversations.some(
                                  (c) => c.foundItemId === f.id && c.claimantId === user.uid
                                )
                                  ? ' (Private chat)'
                                  : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submittingReceipt}
                          onClick={() => handleConfirmLostReceived(item)}
                          className="flex-1 py-1.5 px-3 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg cursor-pointer"
                        >
                          {submittingReceipt ? 'Confirming...' : 'Yes, Confirm Receipt'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingLostId(null)}
                          className="py-1.5 px-3 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  {item.statusLabel === 'Returned Safely' && item.matchedFoundItemId && (
                    <ThankYouGiftPrompt
                      lostItemId={item.id}
                      matchedFoundItemId={item.matchedFoundItemId}
                      onOpenConversation={onOpenConversation}
                      compact
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Found Reports */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-[#0F2138]">
                My Found Reports ({myFoundReports.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any found report to review private answers or open the active
                conversation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenReport('found')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg cursor-pointer"
            >
              Report Found
            </button>
          </div>

          {myFoundReports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              You have not filed any found item reports yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {myFoundReports.map((item) => (
                <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
              ))}
            </div>
          )}
        </div>

        {/* Completed Item Returns & Verified Reward Ledger */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F2138]">
                Completed Item Returns ({completedReturns.length}) &amp; Reward History (
                {rewardTransactions.length})
              </h2>
              <p className="text-xs text-slate-500">
                Immutable ledger entries for your one-time welcome bonus (+25 pts) and
                verified item returns (+100 pts) confirmed by the original Lost Item owner.
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#0F766E] tabular-nums">
              Balance: {rewardBalance} pts
            </span>
          </div>

          {rewardTransactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              No recent reward transactions recorded since this update. Additional points
              (+100 pts) are credited once per item when the original Lost Item owner
              confirms safe receipt.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {rewardTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-[#0F2138]">
                      {tx.reason === 'welcome_bonus'
                        ? 'Welcome Bonus (First Registration)'
                        : 'Verified Item Return'}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      {new Date(tx.createdAtMs).toLocaleDateString()} ·{' '}
                      {tx.reason === 'welcome_bonus'
                        ? 'One-time signup reward'
                        : `Item ${tx.itemId}`}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#0F766E] tabular-nums">
                    +{tx.pointsAwarded} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
