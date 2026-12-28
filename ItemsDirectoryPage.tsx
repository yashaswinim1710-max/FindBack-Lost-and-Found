import { useMemo, useState } from 'react';
import { Lock, Plus, Search, X } from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { useFindBack } from '../context/FindBackContext';
import {
  ITEM_CATEGORIES,
  ItemCategory,
  ItemReport,
  ItemType,
  matchesCategoryFilter,
  WorkflowStatusLabel,
} from '../types/findback';

interface ItemsDirectoryPageProps {
  mode: ItemType;
  initialQuery: string;
  initialCategory: ItemCategory | 'All';
  onOpenReport: (type: ItemType) => void;
  onSelectItem: (item: ItemReport) => void;
}

export function ItemsDirectoryPage({
  mode,
  initialQuery,
  initialCategory,
  onOpenReport,
  onSelectItem,
}: ItemsDirectoryPageProps) {
  const { lostItems, foundItems, isLoadingData } = useFindBack();
  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>(
    initialCategory
  );
  const [selectedStatus, setSelectedStatus] = useState<WorkflowStatusLabel | 'all'>('all');

  const sourceList = mode === 'lost' ? lostItems : foundItems;

  const statusOptions: Array<WorkflowStatusLabel | 'all'> =
    mode === 'lost'
      ? ['all', 'Active', 'Returned Safely']
      : ['all', 'Active', 'In Discussion', 'Returned Safely'];

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return sourceList.filter((item) => {
      if (!matchesCategoryFilter(item.category, selectedCategory)) return false;
      if (selectedStatus !== 'all' && item.statusLabel !== selectedStatus) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [sourceList, queryText, selectedCategory, selectedStatus]);

  const clearFilters = () => {
    setQueryText('');
    setSelectedCategory('All');
    setSelectedStatus('all');
  };

  return (
    <div className="bg-[#F8FAFC] min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] mb-2">
              {mode === 'found'
                ? 'Privacy-Protected Recovery Directory'
                : 'Community Lost Reports'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2138] tracking-tight">
              {mode === 'lost' ? 'Lost Items Directory' : 'Found Items Directory'}
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              {mode === 'lost'
                ? 'Browse misplaced belongings reported by registered users by item name, category, and location.'
                : 'Browse recovered items reported by users. Photographs are withheld so only rightful owners can answer the verification question.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenReport(mode)}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'lost'
                ? 'bg-[#0F2138] hover:bg-[#183252]'
                : 'bg-[#0D9488] hover:bg-[#0F766E]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{mode === 'lost' ? 'Report Lost Item' : 'Report Found Item'}</span>
          </button>
        </div>

        {mode === 'found' && (
          <div className="mt-6 flex items-center gap-2.5 text-xs text-[#0F766E] bg-white border border-[#0D9488]/25 rounded-xl px-4 py-3">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Zero-Photo Policy Active:</strong> FindBack never shows photographs of
              found belongings on public listings. Click &ldquo;Verify or Claim&rdquo; to
              answer the finder&apos;s question privately.
            </span>
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 flex items-center">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={`Search ${mode} items by item name, location, or category...`}
                className="w-full pl-10 pr-9 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={() => setQueryText('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-slate-400 hover:text-[#0F2138] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 overflow-x-auto">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedStatus === status
                      ? 'bg-white text-[#0F2138] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F2138]'
                  }`}
                >
                  {status === 'all' ? 'All Statuses' : status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#0F2138] text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-[#0F2138]'
              }`}
            >
              All Categories
            </button>
            {ITEM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#0F2138] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-[#0F2138]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-6 mb-4 flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            Showing {filtered.length} of {sourceList.length} {mode} reports
          </span>
          {(queryText || selectedCategory !== 'All' || selectedStatus !== 'all') && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Grid */}
        {isLoadingData ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
            Loading {mode} item reports from Cloud Firestore...
          </div>
        ) : sourceList.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <h2 className="text-lg font-bold text-[#0F2138] mb-2">
              {mode === 'lost' ? 'No lost items reported yet.' : 'No found items reported yet.'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              When registered users submit a {mode} report, it will appear here immediately.
            </p>
            <button
              type="button"
              onClick={() => onOpenReport(mode)}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg cursor-pointer"
            >
              Report {mode === 'lost' ? 'Lost' : 'Found'} Item
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <h2 className="text-lg font-bold text-[#0F2138] mb-2">
              No matching {mode} items found
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              Try adjusting your search keywords or category filters, or file a new report.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-semibold text-[#0F2138] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={() => onOpenReport(mode)}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg cursor-pointer"
              >
                Report {mode === 'lost' ? 'Lost' : 'Found'} Item
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
