import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';

interface ThankYouGiftPromptProps {
  lostItemId: string;
  matchedFoundItemId: string;
  onOpenConversation: (conversationId: string) => void;
  compact?: boolean;
}

function getDismissKey(lostItemId: string): string {
  return `findback_gift_prompt_dismissed_${lostItemId}`;
}

export function ThankYouGiftPrompt({
  lostItemId,
  matchedFoundItemId,
  onOpenConversation,
  compact = false,
}: ThankYouGiftPromptProps) {
  const { openThankYouGiftChat } = useFindBack();
  const [dismissed, setDismissed] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(getDismissKey(lostItemId)) === '1');
    } catch {
      setDismissed(false);
    }
  }, [lostItemId]);

  if (dismissed) return null;

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(getDismissKey(lostItemId), '1');
    } catch {
      // Non-fatal
    }
    setDismissed(true);
  };

  const handleGiveGift = async () => {
    setError(null);
    setOpening(true);
    try {
      const convId = await openThankYouGiftChat(matchedFoundItemId);
      onOpenConversation(convId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to open your private conversation right now.'
      );
    } finally {
      setOpening(false);
    }
  };

  return (
    <div
      className={`rounded-xl bg-[#F8FAFC] border border-slate-200 ${
        compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-[#0D9488]/10 text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
          <Gift className="w-4 h-4" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold text-[#0F2138] leading-relaxed">
          Would you like to give a personal thank-you gift to the person who found and returned your item? (Optional)
        </p>
      </div>

      <p className="text-[11px] text-slate-600 leading-relaxed pl-9">
        Your gesture is completely up to you. You may choose to give them a small gift, a token of appreciation, or something meaningful as a thank-you for their help. This is separate from the reward points provided by FindBack.
      </p>

      {error && (
        <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pl-9">
        <button
          type="button"
          disabled={opening}
          onClick={handleGiveGift}
          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          {opening ? 'Opening Chat...' : "Yes, I'd like to give something"}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          No, thank you
        </button>
      </div>
    </div>
  );
}
