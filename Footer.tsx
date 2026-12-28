import { NavRoute, ItemType } from '../types/findback';

interface FooterProps {
  onNavigate: (route: NavRoute) => void;
  onOpenReport: (type: ItemType) => void;
  onOpenAuth: () => void;
}

export function Footer({ onNavigate, onOpenReport, onOpenAuth }: FooterProps) {
  return (
    <footer className="bg-[#091526] text-slate-300 border-t border-[#183252]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-xl font-extrabold tracking-tight text-white cursor-pointer"
            >
              FindBack
            </button>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-sm">
              A privacy-first lost and found network built for transit commuters, campuses,
              and neighborhoods. Found item photographs are never published so rightful
              owners can verify belongings securely.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-3">Directory</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('lost')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Lost Items
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('found')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Found Items
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Rewards
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-3">Actions</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenReport('lost')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Report Lost
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenReport('found')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Report Found
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  About FindBack
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-white mb-3">Verification Standard</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every found report masks visual photos and serial identifiers, using structured
              ownership prompts before arranging a safe public handover.
            </p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 FindBack – Lost and Found. Community Recovery Platform.</p>
          <div className="flex items-center gap-6">
            <span>Privacy-First Found Listings</span>
            <span>Verified Ownership Claims</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
