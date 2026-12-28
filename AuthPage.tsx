import { CheckCircle2, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { AuthMode, AuthPanel } from '../components/AuthPanel';
import { AuthActionResult, useFindBack } from '../context/FindBackContext';
import { NavRoute } from '../types/findback';

interface AuthPageProps {
  initialMode?: AuthMode;
  onNavigate: (route: NavRoute) => void;
}

export function AuthPage({ initialMode = 'login', onNavigate }: AuthPageProps) {
  const { user, userProfile, authNotice, logout } = useFindBack();

  const handleAuthenticated = (_res: AuthActionResult) => {
    onNavigate('account');
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[78vh] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Info Panel */}
          <div className="lg:col-span-5 bg-[#0F2138] text-white rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-teal-300 mb-2">
                FindBack Account Access
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4">
                Sign In or Create Your FindBack Account
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed mb-8">
                One account per user across Google and Email authentication. Report lost or
                found belongings, verify ownership privately, and track your verified
                return balance.
              </p>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <UserPlus className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">
                      Automatic First-Time Google Registration
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                      First-time Google users are registered automatically; returning users
                      log right back into their existing profile.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">25 Welcome Points on Signup</p>
                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                      Every newly registered account receives 25 welcome points once. Returning
                      logins retain existing points, and +100 pts are awarded only after a
                      verified item return is completed.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Lock className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Private Email &amp; Claims</p>
                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                      Your email address and verification answers are never displayed on
                      public listings.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 text-xs text-slate-300">
              Need to check existing reports first?{' '}
              <button
                type="button"
                onClick={() => onNavigate('found')}
                className="text-teal-300 font-semibold hover:underline cursor-pointer"
              >
                Browse Found Items →
              </button>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
            {user ? (
              <div className="py-4 space-y-5">
                <div className="p-4 rounded-xl bg-[#0D9488]/10 border border-[#0D9488]/25 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#0F2138]">
                      {authNotice
                        ? authNotice.kind === 'registered'
                          ? 'First-Time Registration Complete'
                          : 'Returning Account Login'
                        : 'Signed In to FindBack'}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {authNotice?.message ||
                        `Signed in as ${userProfile?.displayName || user.displayName || user.email}.`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('account')}
                    className="px-5 py-2.5 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold cursor-pointer"
                  >
                    Go to My Account
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <AuthPanel initialMode={initialMode} onAuthenticated={handleAuthenticated} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
