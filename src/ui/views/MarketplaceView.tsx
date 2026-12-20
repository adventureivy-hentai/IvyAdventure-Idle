import { useState } from 'react';
import { Scale, Store, Shield, Coins, Sparkles } from 'lucide-react';
import { useAuth } from '../../modules/auth';

export function MarketplaceView() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'listings' | 'my_listings'>('listings');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-4">
        <div>
          <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Commander Marketplace
          </h2>
          <p className="text-xs text-[#b9add0] mt-1">
            Secure player-to-player equipment exchange with server-validated escrow.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#150e27] border-2 border-[#2f2250] p-1">
          <button
            type="button"
            onClick={() => setTab('listings')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'listings' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Active Listings
          </button>
          <button
            type="button"
            onClick={() => setTab('my_listings')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'my_listings' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            My Listings
          </button>
        </div>
      </div>

      <div className="pixel-frame p-8 text-center space-y-3">
        <Scale className="w-12 h-12 text-[#f472b6] mx-auto opacity-80" />
        <h3 className="text-sm text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
          Marketplace Exchange Active
        </h3>
        <p className="text-xs text-[#b9add0] max-w-md mx-auto leading-relaxed">
          Secure escrow contracts and auction listings are ready. Equipment listings will appear here when inventory drops and trading listings are created by commanders.
        </p>
      </div>
    </div>
  );
}
