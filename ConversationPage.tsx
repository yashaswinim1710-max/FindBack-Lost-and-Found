import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Lock,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import { isSupportedImageFile } from '../lib/imageCompression';
import { NavRoute } from '../types/findback';

interface ConversationPageProps {
  conversationId: string | null;
  onNavigate: (route: NavRoute) => void;
  onOpenAuth: () => void;
}

export function ConversationPage({
  conversationId,
  onNavigate,
  onOpenAuth,
}: ConversationPageProps) {
  const {
    user,
    foundItems,
    conversations,
    messages,
    sendChatMessage,
  } = useFindBack();

  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const conversation = useMemo(
    () => (conversationId ? conversations.find((c) => c.id === conversationId) ?? null : null),
    [conversations, conversationId]
  );

  const foundItem = useMemo(
    () =>
      conversation
        ? foundItems.find((f) => f.id === conversation.foundItemId) ?? null
        : null,
    [foundItems, conversation]
  );

  const chatMessages = useMemo(
    () =>
      conversation
        ? messages.filter((m) => m.conversationId === conversation.id)
        : [],
    [messages, conversation]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  if (!user) {
    return (
      <div className="bg-[#F8FAFC] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Lock className="w-10 h-10 text-[#0F766E] mx-auto mb-3" />
          <h1 className="text-xl font-bold text-[#0F2138] mb-2">
            Sign In to Access Private Chat
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Private 1-to-1 conversations are strictly accessible only to the finder and the
            claimant in this chat.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold cursor-pointer"
          >
            Login / Register
          </button>
        </div>
      </div>
    );
  }

  if (!conversation || !conversation.participantIds.includes(user.uid)) {
    return (
      <div className="bg-[#F8FAFC] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Lock className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-[#0F2138] mb-2">
            Conversation Unavailable
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Only the finder and the claimant for this conversation can view these private
            messages.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="px-5 py-2.5 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold cursor-pointer"
          >
            Go to My Reports
          </button>
        </div>
      </div>
    );
  }

  const isFinder = user.uid === conversation.finderId;
  const partnerName = isFinder ? conversation.claimantName : conversation.finderName;
  const partnerRole = isFinder ? 'Claimant' : 'Finder';
  const isClosed = conversation.status === 'Closed' || foundItem?.statusLabel === 'Returned Safely';
  const isThankYouGiftChat = Boolean(isClosed && conversation.thankYouGiftOpen);
  const canSendMessages = !isClosed || isThankYouGiftChat;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setError('Please select a valid image file from your gallery.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Photo size must be 10 MB or smaller.');
      return;
    }
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const clearSelectedImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSendMessages) return;
    setError(null);
    setSending(true);
    try {
      await sendChatMessage(conversation, text, imageFile);
      setText('');
      clearSelectedImage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[75vh] py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('account')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2138] hover:text-[#0F766E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Reports</span>
        </button>

        {/* Header Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E] mb-1">
                Private 1-to-1 Conversation · {partnerRole}: {partnerName}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2138]">
                {conversation.foundItemName}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Only you and {partnerName} can read these messages. Emails and phone numbers
                are never shared.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  isClosed
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-[#0D9488]/10 text-[#0F766E]'
                }`}
              >
                {isClosed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Closed · Returned Safely</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Active Discussion</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {!isClosed && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              {isFinder
                ? `Coordinate safe handover here. Once the original owner clicks "I Have Received the Item" on their Lost Item report, both listings become Returned Safely and you earn +100 Good Samaritan points.`
                : `Coordinate safe handover here. After you receive your belonging, open your Lost Item report in My Reports and click "I Have Received the Item" to close both listings.`}
            </div>
          )}

          {isClosed && (
            <div className="p-3.5 rounded-xl bg-[#0D9488]/10 border border-[#0D9488]/25 text-xs text-[#0F2138] space-y-1.5">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>
                  The Lost Item owner confirmed receiving this item. This item is marked{' '}
                  <strong>Returned Safely</strong>
                  {isThankYouGiftChat ? '.' : ' and the conversation is now closed.'}
                </span>
              </div>
              {isThankYouGiftChat && (
                <p className="pl-6.5 text-slate-600 leading-relaxed">
                  Optional Thank-You Gift Discussion: You may voluntarily discuss or arrange a
                  personal thank-you gesture here. There is no obligation to give or accept
                  anything, and this is completely separate from official FindBack reward points.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Message History */}
        <div className="bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-5 sm:p-6 space-y-4 min-h-[320px] max-h-[520px] overflow-y-auto bg-[#F8FAFC]/60">
            {chatMessages.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-slate-500">
                <p className="font-medium text-[#0F2138] mb-1">Conversation started</p>
                <p className="text-xs max-w-sm">
                  Send a message or share a verification photo privately to coordinate a safe
                  handover.
                </p>
              </div>
            ) : (
              chatMessages.map((msg) => {
                const isMine = msg.senderId === user.uid;
                const timeStr = new Date(msg.createdAtMs).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[11px] text-slate-500 mb-1 px-1">
                      <span className="font-semibold text-[#0F2138]">
                        {isMine ? 'You' : msg.senderName}
                      </span>{' '}
                      · <span className="font-mono">{timeStr}</span>
                    </div>
                    <div
                      className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                        isMine
                          ? 'bg-[#0F2138] text-white'
                          : 'bg-white border border-slate-200 text-[#0F2138]'
                      }`}
                    >
                      {msg.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImageUrl(msg.imageUrl!)}
                          className="block rounded-lg overflow-hidden border border-white/15 cursor-pointer"
                        >
                          <img
                            src={msg.imageUrl}
                            alt="Shared attachment in private conversation"
                            className="max-h-60 w-auto object-contain rounded-lg"
                          />
                        </button>
                      )}
                      {msg.text && (
                        <p className="leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          {canSendMessages ? (
            <form
              onSubmit={handleSend}
              className="p-4 bg-white border-t border-slate-200 space-y-3"
            >
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              {imagePreviewUrl && imageFile && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <img
                    src={imagePreviewUrl}
                    alt="Selected attachment preview"
                    className="w-14 h-14 object-cover rounded-lg border border-slate-200"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#0F2138] truncate">
                      {imageFile.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {(imageFile.size / 1024).toFixed(0)} KB · Ready to send
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    aria-label="Remove attached photo"
                    className="p-1.5 text-slate-400 hover:text-[#0F2138] rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="chat-photo-upload"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach photo"
                  aria-label="Attach photo"
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-[#0F2138] hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                >
                  <ImagePlus className="w-5 h-5" />
                </button>

                <input
                  type="text"
                  maxLength={1000}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a private message..."
                  className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />

                <button
                  type="submit"
                  disabled={sending || (!text.trim() && !imageFile)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{sending ? 'Sending...' : 'Send'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 bg-slate-50 border-t border-slate-200 text-center text-xs text-slate-500">
              Messaging is disabled because this item has been confirmed Returned Safely.
            </div>
          )}
        </div>
      </div>

      {/* In-app full image preview modal */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091526]/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImageUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="Close photo preview"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-[#0F2138]/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImageUrl}
              alt="Shared photo preview"
              className="w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
