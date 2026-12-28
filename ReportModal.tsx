import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import {
  BLUEPRINT_CONSTRAINTS,
  ITEM_CATEGORIES,
  ItemCategory,
  ItemType,
} from '../types/findback';

interface ReportModalProps {
  isOpen: boolean;
  initialType: ItemType;
  onClose: () => void;
  onSuccess?: (type: ItemType) => void;
  onRequireAuth?: () => void;
}

export function ReportModal({
  isOpen,
  initialType,
  onClose,
  onSuccess,
  onRequireAuth,
}: ReportModalProps) {
  const { user, signInWithGoogle, createLostItem, createFoundItem } = useFindBack();

  const [type, setType] = useState<ItemType>(initialType);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [location, setLocation] = useState('');
  const [verificationQuestion, setVerificationQuestion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setError(null);
      setPublished(false);
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setItemName('');
    setCategory('Electronics');
    setLocation('');
    setVerificationQuestion('');
    setError(null);
    setPublished(false);
    onClose();
  };

  const validateFields = (): string | null => {
    const n = itemName.trim();
    const l = location.trim();
    const q = verificationQuestion.trim();

    if (
      n.length < BLUEPRINT_CONSTRAINTS.item.nameMin ||
      n.length > BLUEPRINT_CONSTRAINTS.item.nameMax
    ) {
      return `Item Name must be between ${BLUEPRINT_CONSTRAINTS.item.nameMin} and ${BLUEPRINT_CONSTRAINTS.item.nameMax} characters.`;
    }
    if (
      l.length < BLUEPRINT_CONSTRAINTS.item.locationMin ||
      l.length > BLUEPRINT_CONSTRAINTS.item.locationMax
    ) {
      return `Location must be between ${BLUEPRINT_CONSTRAINTS.item.locationMin} and ${BLUEPRINT_CONSTRAINTS.item.locationMax} characters.`;
    }
    if (type === 'found') {
      if (
        q.length < BLUEPRINT_CONSTRAINTS.item.verificationPromptMin ||
        q.length > BLUEPRINT_CONSTRAINTS.item.verificationPromptMax
      ) {
        return `Verification question must be between ${BLUEPRINT_CONSTRAINTS.item.verificationPromptMin} and ${BLUEPRINT_CONSTRAINTS.item.verificationPromptMax} characters.`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateFields();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!user) {
      if (onRequireAuth) {
        onRequireAuth();
        return;
      }
      setSubmitting(true);
      try {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          setError('Please sign in or register to submit your report.');
          setSubmitting(false);
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to sign in.');
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (type === 'lost') {
        await createLostItem({
          itemName,
          category,
          lostLocation: location,
        });
      } else {
        await createFoundItem({
          itemName,
          category,
          foundLocation: location,
          verificationQuestion,
        });
      }

      setPublished(true);
      onSuccess?.(type);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091526]/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-8 relative my-8">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close report form"
          className="absolute top-5 right-5 w-9 h-9 rounded-lg text-slate-400 hover:text-[#0F2138] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {published ? (
          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#0D9488]/10 text-[#0F766E] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-[#0F2138] mb-2">
              {type === 'found' ? 'Found Report Published' : 'Lost Report Published'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-6">
              {type === 'found'
                ? 'Your found report is now live without photographs. Claimants can answer your verification question privately so you can review responses and select the owner.'
                : 'Your lost report is now live with Active status. You can manage it or confirm once you receive your item from your account.'}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="px-6 py-2.5 rounded-lg bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Return to Directory
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 id="report-modal-title" className="text-2xl font-bold text-[#0F2138]">
                {type === 'lost' ? 'Report a Lost Belonging' : 'Report a Found Belonging'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                All reports sync securely with Cloud Firestore.
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setType('lost');
                  setError(null);
                }}
                className={`py-2 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  type === 'lost'
                    ? 'bg-white text-[#0F2138] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2138]'
                }`}
              >
                Report Lost
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('found');
                  setError(null);
                }}
                className={`py-2 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  type === 'found'
                    ? 'bg-[#0F2138] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2138]'
                }`}
              >
                Report Found
              </button>
            </div>

            {type === 'found' && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0D9488]/6 border border-[#0D9488]/20 text-xs text-[#0F2138] mb-5">
                <Lock className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong>Privacy Policy:</strong> Photographs of found belongings are never
                  shown on listings. Ask one clear question below so only the true owner can
                  prove ownership.
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Field 1: Item Name */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="report-item-name" className="text-xs font-semibold text-[#0F2138]">
                    Item Name
                  </label>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {itemName.length}/{BLUEPRINT_CONSTRAINTS.item.nameMax}
                  </span>
                </div>
                <input
                  id="report-item-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_CONSTRAINTS.item.nameMax}
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder={
                    type === 'lost'
                      ? 'e.g., Stainless Water Bottle, Watch, or Navy Wallet'
                      : 'e.g., Steel Water Bottle, Lunch Box, or Backpack'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-transparent"
                />
              </div>

              {/* Field 2: Category */}
              <div>
                <label
                  htmlFor="report-category"
                  className="block text-xs font-semibold text-[#0F2138] mb-1.5"
                >
                  Category
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Field 3: Location Where Lost / Found */}
              <div>
                <label
                  htmlFor="report-location"
                  className="block text-xs font-semibold text-[#0F2138] mb-1.5"
                >
                  {type === 'lost'
                    ? 'Location Where the Item Was Lost'
                    : 'Location Where the Item Was Found'}
                </label>
                <input
                  id="report-location"
                  type="text"
                  required
                  maxLength={BLUEPRINT_CONSTRAINTS.item.locationMax}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={
                    type === 'lost'
                      ? 'e.g., Main Library Reading Hall, 2nd Floor'
                      : 'e.g., Engineering Block Cafeteria, Table 4'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              {/* Field 4 (Found Only): One Question About the Found Item */}
              {type === 'found' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="report-verification"
                      className="text-xs font-semibold text-[#0F2138]"
                    >
                      One Question About the Found Item
                    </label>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {verificationQuestion.length}/
                      {BLUEPRINT_CONSTRAINTS.item.verificationPromptMax}
                    </span>
                  </div>
                  <input
                    id="report-verification"
                    type="text"
                    required
                    maxLength={BLUEPRINT_CONSTRAINTS.item.verificationPromptMax}
                    value={verificationQuestion}
                    onChange={(e) => setVerificationQuestion(e.target.value)}
                    placeholder="e.g., What is the small sticker attached to the bottom of the bottle?"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Only you can view all submitted answers and start private 1-to-1 conversations
                    with claimants.
                  </p>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0F2138] rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {submitting
                    ? 'Submitting...'
                    : !user
                      ? 'Sign in / Register to Submit'
                      : type === 'lost'
                        ? 'Submit Lost Report'
                        : 'Submit Found Report'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
