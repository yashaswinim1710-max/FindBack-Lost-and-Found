import { ShieldCheck, X } from 'lucide-react';
import { AuthMode, AuthPanel } from './AuthPanel';
import { AuthActionResult } from '../context/FindBackContext';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  onAuthenticated?: (result: AuthActionResult) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#091526]/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-7 relative my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login dialog"
          className="absolute top-5 right-5 w-9 h-9 rounded-lg text-slate-400 hover:text-[#0F2138] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-8">
          <div className="w-10 h-10 rounded-xl bg-[#0D9488]/10 text-[#0F766E] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 id="auth-modal-title" className="text-xl font-bold text-[#0F2138]">
              FindBack Account
            </h2>
            <p className="text-xs text-slate-500">
              Sign in or register to submit reports and private claims
            </p>
          </div>
        </div>

        <AuthPanel
          initialMode={initialMode}
          onAuthenticated={(res) => {
            onAuthenticated?.(res);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
