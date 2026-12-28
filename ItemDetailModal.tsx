import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import {
  BLUEPRINT_CONSTRAINTS,
  ClaimResponse,
  ITEM_CATEGORIES,
  ItemCategory,
  ItemReport,
} from '../types/findback';
import { CategoryIcon } from './CategoryIcon';
import { ThankYouGiftPrompt } from './ThankYouGiftPrompt';

interface ItemDetailModalProps {
  item: ItemReport | null;
  onClose: () => void;
  onRequireAuth?: () => void;
  onOpenConversation?: (conversationId: string) => void;
}

export function ItemDetailModal({
  item,
  onClose,
  onRequireAuth,
  onOpenConversation,
}: ItemDetailModalProps) {
  const {
    user,
    foundItems,
    conversations,
    incomingClaimResponses,
    myClaimResponses,
    signInWithGoogle,
    submitClaimResponse,
    selectClaimantAndStartChat,
    markLostItemReceived,
    updateLostItem,
    updateFoundItem,
    deleteReport,
  } = useFindBack();

  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [receiptArmed, setReceiptArmed] = useState(false);
  const [selectedFoundMatchId, setSelectedFoundMatchId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Edit / delete state
  const [isEditing, setIsEditing] = useState(false);
  const [editItemName, setEditItemName] = useState('');
  const [editCategory, setEditCategory] = useState<ItemCategory>('Electronics');
  const [editLocation, setEditLocation] = useState('');
  const [editQuestion, setEditQuestion] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const matchableFoundItems = useMemo(() => {
    if (!user) return [];
    return foundItems.filter(
      (f) => !f.isLegacy && f.statusLabel !== 'Returned Safely' && f.reporterId !== user.uid
    );
  }, [foundItems, user]);

  useEffect(() => {
    if (item) {
      setIsEditing(false);
      setConfirmingDelete(false);
      setReceiptArmed(false);
      setError(null);
      setSubmitted(false);
      setAnswer('');
      setEditItemName(item.title);
      setEditCategory(item.category);
      setEditLocation(item.location);
      setEditQuestion(item.verificationPrompt);

      if (item.type === 'lost' && user) {
        const directMatch =
          matchableFoundItems.find((f) =>
            conversations.some((c) => c.foundItemId === f.id && c.claimantId === user.uid)
          ) ||
          matchableFoundItems.find((f) =>
            myClaimResponses.some((r) => r.foundItemId === f.id)
          );
        setSelectedFoundMatchId(directMatch?.id ?? '');
      } else {
        setSelectedFoundMatchId('');
      }
    }
  }, [item?.id, user, matchableFoundItems, conversations, myClaimResponses]);

  if (!item) return null;

  const isFound = item.type === 'found';
  const isOwner = Boolean(user && user.uid === item.reporterId);

  // Private answers for this found item (strictly scoped by context + rules)
  const finderResponses = isOwner && isFound
    ? incomingClaimResponses.filter((r) => r.foundItemId === item.id)
    : [];
  const myResponse = !isOwner && isFound
    ? myClaimResponses.find((r) => r.foundItemId === item.id)
    : undefined;
  const myConversation =
    user && isFound && !isOwner
      ? conversations.find((c) => c.foundItemId === item.id && c.claimantId === user.uid)
      : undefined;

  const handleClose = () => {
    setAnswer('');
    setError(null);
    setSubmitted(false);
    setIsEditing(false);
    setConfirmingDelete(false);
    setReceiptArmed(false);
    onClose();
  };

  const handleAnswerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      answer.trim().length < BLUEPRINT_CONSTRAINTS.claim.answerMin ||
      answer.trim().length > BLUEPRINT_CONSTRAINTS.claim.answerMax
    ) {
      setError(
        `Please enter between ${BLUEPRINT_CONSTRAINTS.claim.answerMin} and ${BLUEPRINT_CONSTRAINTS.claim.answerMax} characters.`
      );
      return;
    }

    setSubmitting(true);
    try {
      if (!user) {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          setSubmitting(false);
          return;
        }
      }
      await submitClaimResponse(item, answer);
      setSubmitted(true);
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectClaimant = async (resp: ClaimResponse) => {
    setError(null);
    setSelectingId(resp.id);
    try {
      const convId = await selectClaimantAndStartChat(item, resp);
      handleClose();
      onOpenConversation?.(convId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setSelectingId(null);
    }
  };

  const handleConfirmLostReceipt = async () => {
    if (isFound) return;
    setError(null);
    setConfirmingReceipt(true);
    try {
      const matchedFound = selectedFoundMatchId
        ? matchableFoundItems.find((f) => f.id === selectedFoundMatchId) ?? null
        : null;
      await markLostItemReceived(item, matchedFound);
      setReceiptArmed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm item receipt.');
    } finally {
      setConfirmingReceipt(false);
    }
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingEdit(true);
    try {
      if (isFound) {
        await updateFoundItem(item.id, {
          itemName: editItemName,
          category: editCategory,
          foundLocation: editLocation,
          verificationQuestion: editQuestion,
        });
      } else {
        await updateLostItem(item.id, {
          itemName: editItemName,
          category: editCategory,
          lostLocation: editLocation,
        });
      }
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update report.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      await deleteReport(item);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete report.');
      setDeleting(false);
    }
  };

  const canEdit = isOwner && item.statusLabel === 'Active';
  const canDelete = isOwner && (!isFound || item.statusLabel === 'Active');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091526]/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-8 relative my-8">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close item details"
          className="absolute top-5 right-5 w-9 h-9 rounded-lg text-slate-400 hover:text-[#0F2138] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Metadata header (unboxed) */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-4 pr-10">
          <span className="font-semibold text-[#0F2138]">
            {isFound ? 'Found Item' : 'Lost Item'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{item.dateEvent}</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-[#0F766E]">{item.statusLabel}</span>
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <h2 id="detail-modal-title" className="text-xl font-bold text-[#0F2138]">
              Edit Your {isFound ? 'Found' : 'Lost'} Report
            </h2>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="edit-name" className="block text-xs font-semibold text-[#0F2138] mb-1">
                Item Name
              </label>
              <input
                id="edit-name"
                type="text"
                required
                maxLength={BLUEPRINT_CONSTRAINTS.item.nameMax}
                value={editItemName}
                onChange={(e) => setEditItemName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-category"
                className="block text-xs font-semibold text-[#0F2138] mb-1"
              >
                Category
              </label>
              <select
                id="edit-category"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="edit-location" className="block text-xs font-semibold text-[#0F2138] mb-1">
                {isFound
                  ? 'Location Where the Item Was Found'
                  : 'Location Where the Item Was Lost'}
              </label>
              <input
                id="edit-location"
                type="text"
                required
                maxLength={BLUEPRINT_CONSTRAINTS.item.locationMax}
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            {isFound && (
              <div>
                <label htmlFor="edit-prompt" className="block text-xs font-semibold text-[#0F2138] mb-1">
                  One Question About the Found Item
                </label>
                <input
                  id="edit-prompt"
                  type="text"
                  required
                  maxLength={BLUEPRINT_CONSTRAINTS.item.verificationPromptMax}
                  value={editQuestion}
                  onChange={(e) => setEditQuestion(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setError(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-start gap-4 mb-5">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  isFound
                    ? 'bg-[#0D9488]/10 text-[#0F766E]'
                    : 'bg-[#0F2138]/8 text-[#0F2138]'
                }`}
              >
                <CategoryIcon category={item.category} className="w-6 h-6" />
              </div>
              <div>
                <h2 id="detail-modal-title" className="text-xl font-bold text-[#0F2138] leading-snug">
                  {item.title}
                </h2>
                <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{item.location}</span>
                </div>
              </div>
            </div>

            {isFound && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 mb-5">
                <Lock className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Photographs of found belongings are withheld on FindBack. Answer the
                  finder&apos;s question below so they can verify ownership privately and open
                  a 1-to-1 chat.
                </p>
              </div>
            )}

            <div className="space-y-4 mb-6">
              {item.description && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">Report Summary</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.description}</p>
                </div>
              )}

              {isFound && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2138] mb-1">
                    <ShieldCheck className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                    <span>Verification Question From Finder</span>
                  </div>
                  {user ? (
                    <p className="text-sm text-slate-700">{item.verificationPrompt}</p>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Sign in or register to view the verification question and submit a private
                      answer.
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Reported by {item.reporterName}</span>
                <span className="text-slate-400">Stored in Cloud Firestore</span>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* LOST ITEM WORKFLOW */}
            {!isFound && (
              isOwner ? (
                <div className="pt-5 border-t border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0F2138]">Manage Your Lost Report</h3>
                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setIsEditing(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2138] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      )}

                      {item.statusLabel === 'Active' && !receiptArmed && (
                        <button
                          type="button"
                          onClick={() => setReceiptArmed(true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
                        >
                          I Have Received the Item
                        </button>
                      )}

                      {canDelete && (
                        !confirmingDelete ? (
                          <button
                            type="button"
                            onClick={() => setConfirmingDelete(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={handleDelete}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg cursor-pointer"
                            >
                              {deleting ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingDelete(false)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {item.statusLabel === 'Active' && receiptArmed && (
                    <div className="p-4 rounded-xl bg-[#0D9488]/8 border border-[#0D9488]/30 space-y-3">
                      <p className="text-sm font-bold text-[#0F2138]">
                        Are you sure you have received your item?
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Confirming will mark your lost report as Returned Safely. If a
                        FindBack finder returned it, select their Found Item below so both
                        reports close and the finder receives +100 reward points.
                      </p>

                      {matchableFoundItems.length > 0 && (
                        <div>
                          <label
                            htmlFor="modal-matched-found"
                            className="block text-xs font-semibold text-[#0F2138] mb-1"
                          >
                            Matching Found Item (Optional)
                          </label>
                          <select
                            id="modal-matched-found"
                            value={selectedFoundMatchId}
                            onChange={(e) => setSelectedFoundMatchId(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-[#0F2138] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                          >
                            <option value="">
                              Recovered outside FindBack (no matching found report)
                            </option>
                            {matchableFoundItems.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.title} · Found at {f.location} by {f.reporterName}
                                {conversations.some(
                                  (c) => c.foundItemId === f.id && c.claimantId === user?.uid
                                )
                                  ? ' (Private chat with you)'
                                  : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={confirmingReceipt}
                          onClick={handleConfirmLostReceipt}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg cursor-pointer"
                        >
                          {confirmingReceipt ? 'Confirming...' : 'Yes, I Received My Item'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptArmed(false)}
                          className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {item.statusLabel === 'Returned Safely' && (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-[#0D9488]/10 text-xs font-medium text-[#0F766E] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          You confirmed receiving this item. Status: Returned Safely.
                        </span>
                      </div>
                      {item.matchedFoundItemId && onOpenConversation && (
                        <ThankYouGiftPrompt
                          lostItemId={item.id}
                          matchedFoundItemId={item.matchedFoundItemId}
                          onOpenConversation={(convId) => {
                            handleClose();
                            onOpenConversation(convId);
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="pt-5 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
                  {item.statusLabel === 'Returned Safely' ? (
                    <span className="inline-flex items-center gap-2 font-medium text-[#0F766E] text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      This lost item has been returned safely to its owner.
                    </span>
                  ) : (
                    'If you found a matching belonging, submit a Found Report using "Report Found" so the owner can verify ownership privately.'
                  )}
                </div>
              )
            )}

            {/* FOUND ITEM WORKFLOW */}
            {isFound && isOwner && (
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F2138]">
                    Answers on Your Found Report ({finderResponses.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2138] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    )}

                    {canDelete && (
                      !confirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmingDelete(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={handleDelete}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            {deleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingDelete(false)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {item.statusLabel === 'In Discussion' && (
                  <p className="text-xs text-[#0F766E] bg-[#0D9488]/6 border border-[#0D9488]/20 rounded-lg p-3">
                    You can start or open separate private 1-to-1 chats with any claimant below.
                    Once the original owner confirms &ldquo;I Have Received the Item&rdquo; on
                    their Lost Item report, both reports become Returned Safely and you earn
                    +100 points.
                  </p>
                )}

                {finderResponses.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No answers submitted yet. You will receive a notification when someone
                    answers your verification question.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {finderResponses.map((resp) => {
                      const existingConv = conversations.find(
                        (c) => c.foundItemId === item.id && c.claimantId === resp.claimantId
                      );
                      const hasChat = Boolean(existingConv);
                      return (
                        <div
                          key={resp.id}
                          className={`p-3.5 rounded-xl border space-y-2 ${
                            hasChat || resp.status === 'closed'
                              ? 'border-[#0D9488] bg-[#0D9488]/5'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#0F2138]">
                              {resp.claimantName}
                            </span>
                            <span className="font-medium text-[#0F766E]">
                              {item.statusLabel === 'Returned Safely' || resp.status === 'closed'
                                ? 'Returned Safely'
                                : hasChat
                                  ? 'Private Chat Active'
                                  : 'Pending Review'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{resp.answer}</p>

                          <div className="pt-1">
                            {existingConv && onOpenConversation ? (
                              <button
                                type="button"
                                onClick={() => {
                                  handleClose();
                                  onOpenConversation(existingConv.id);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open Chat</span>
                              </button>
                            ) : item.statusLabel !== 'Returned Safely' ? (
                              <button
                                type="button"
                                disabled={selectingId !== null}
                                onClick={() => handleSelectClaimant(resp)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {selectingId === resp.id
                                    ? 'Starting Chat...'
                                    : 'Start Chat'}
                                </span>
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* FOUND ITEM: NON-FINDER FLOWS */}
            {isFound && !isOwner && (
              item.statusLabel === 'Returned Safely' ? (
                <div className="pt-5 border-t border-slate-200 flex items-center gap-2 text-sm font-medium text-[#0F766E]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>This belonging has already been returned safely.</span>
                </div>
              ) : myConversation ? (
                <div className="pt-5 border-t border-slate-200 space-y-3">
                  <div className="p-4 rounded-xl bg-[#0D9488]/10 border border-[#0D9488]/25 text-xs text-[#0F2138]">
                    <p className="font-bold text-sm mb-1">
                      Private Conversation Ready
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      Use this private 1-to-1 conversation with the finder to share verification
                      photos or coordinate handover. After receiving your belonging, open your
                      Lost Item report in My Reports and click &ldquo;I Have Received the
                      Item&rdquo;.
                    </p>
                  </div>

                  {onOpenConversation && (
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          const cid = myConversation.id;
                          handleClose();
                          onOpenConversation(cid);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Chat</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : submitted || myResponse ? (
                <div className="pt-5 border-t border-slate-200 space-y-3">
                  <div className="p-4 rounded-xl bg-[#0D9488]/10 text-[#0F2138] text-sm flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Verification Answer Submitted</p>
                      {myResponse && (
                        <p className="text-xs text-slate-700 mt-1">
                          Your answer: &ldquo;{myResponse.answer}&rdquo;
                        </p>
                      )}
                      <p className="text-xs text-slate-600 mt-1">
                        Your answer is visible strictly to the finder. You will be notified if
                        the finder starts a private chat with you.
                      </p>
                    </div>
                  </div>
                </div>
              ) : !user ? (
                <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Sign in or register to view the verification question and submit a private
                    answer.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (onRequireAuth) {
                        onRequireAuth();
                      } else {
                        signInWithGoogle();
                      }
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Login / Register
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAnswerSubmit} className="pt-5 border-t border-slate-200 space-y-3">
                  <label
                    htmlFor="claim-answer"
                    className="block text-xs font-semibold text-[#0F2138]"
                  >
                    Your Private Answer (Visible Only to the Finder)
                  </label>

                  <textarea
                    id="claim-answer"
                    rows={3}
                    required
                    maxLength={BLUEPRINT_CONSTRAINTS.claim.answerMax}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Answer the finder's verification question with specific details..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Private to you and the finder
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2138] hover:bg-[#183252] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {submitting ? 'Submitting...' : 'Submit Answer'}
                    </button>
                  </div>
                </form>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
