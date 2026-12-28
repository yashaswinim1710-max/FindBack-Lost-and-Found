import { useState } from 'react';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { ItemType } from '../types/findback';

interface AboutPageProps {
  onOpenReport: (type: ItemType) => void;
}

export function AboutPage({ onOpenReport }: AboutPageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="bg-white min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Intro Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#0F766E] mb-2">
              About FindBack – Lost and Found
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2138] tracking-tight mb-4">
              Built on Privacy-First Ownership Verification
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mb-4">
              Traditional lost-and-found boards often publish photos of wallets, phones, and
              keys, making it easy for anyone to copy identifying details and submit false
              claims. FindBack reverses that approach.
            </p>
            <p className="text-base text-slate-600 leading-relaxed mb-6">
              FindBack never displays photographs of found belongings. Instead, registered
              users log the item category, general location, and a private verification
              question. Only signed-in claimants can submit a private response for the
              reporter to review.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenReport('lost')}
                className="px-5 py-2.5 rounded-xl bg-[#0F2138] hover:bg-[#183252] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Report Lost Item
              </button>
              <button
                type="button"
                onClick={() => onOpenReport('found')}
                className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Report Found Item
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/verification_handover_1797047591525.jpg"
                  alt="Safe item return after private ownership verification"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-[#0F2138]">
                  <ShieldCheck className="w-12 h-12 text-[#0D9488]" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Three Honest Privacy & Security Pillars */}
        <div className="pt-10 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
            <Lock className="w-5 h-5 text-[#0F766E] mb-3" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F2138] mb-2">
              Zero Found-Item Photos
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Found item listings omit photographs so unique marks, card details, and lock
              screens stay undisclosed until ownership is verified.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
            <ShieldCheck className="w-5 h-5 text-[#0F766E] mb-3" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F2138] mb-2">
              Private Verification &amp; Isolated Emails
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Account emails remain isolated in owner-only Firestore documents, and
              submitted verification answers are readable strictly by the claimant and
              report owner.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
            <UserCheck className="w-5 h-5 text-[#0F766E] mb-3" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F2138] mb-2">
              Authenticated Ownership Control
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Only signed-in users can submit reports or verification claims, and Firestore
              security rules allow users to edit or delete only their own reports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
