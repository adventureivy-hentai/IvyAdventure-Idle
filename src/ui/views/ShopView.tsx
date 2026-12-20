import { useState } from 'react';
import { Store, Coins, Gem, Sparkles, Shield, Backpack, Check } from 'lucide-react';
import { useAuth } from '../../modules/auth';
import { soundFX } from '../../game/audio';

interface ShopItem {
  readonly id: string;
  readonly name: string;
  readonly category: 'gems' | 'materials' | 'relics' | 'tokens';
  readonly priceGems: number;
  readonly priceGold: number;
  readonly description: string;
}

const SHOP_ITEMS: readonly ShopItem[] = [
  { id: 'gem_pouch', name: 'Pouch of Star Gems', category: 'gems', priceGems: 0, priceGold: 50000, description: 'Gain 500 premium Star Gems.' },
  { id: 'forge_pack', name: 'Blacksmith Alloy Bundle', category: 'materials', priceGems: 120, priceGold: 0, description: '15x Cursed Iron Ingots and 10x Void Sparks.' },
  { id: 'relic_shard_box', name: 'Relic Shard Crate', category: 'relics', priceGems: 250, priceGold: 0, description: '25x Ancient Relic Fragments for gear awakening.' },
  { id: 'event_token_bundle', name: 'Abyssal Event Token Box', category: 'tokens', priceGems: 100, priceGold: 25000, description: '50x Season Event Tokens for exclusive event rewards.' },
];

export function ShopView() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'gems' | 'materials' | 'relics' | 'tokens'>('gems');
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const handlePurchase = (item: ShopItem) => {
    soundFX.playUiClick();
    setPurchasing(item.id);
    setTimeout(() => {
      alert(`Successfully acquired ${item.name}!`);
      setPurchasing(null);
    }, 600);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-4">
        <div>
          <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Realm Bazaar & Shop
          </h2>
          <p className="text-xs text-[#b9add0] mt-1">
            Exchange gold, gems, and event tokens for crafting materials, relics, and progression resources.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#150e27] border-2 border-[#2f2250] p-1">
          <button
            type="button"
            onClick={() => setTab('gems')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'gems' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Gems & Gold
          </button>
          <button
            type="button"
            onClick={() => setTab('materials')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'materials' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Forge Materials
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SHOP_ITEMS.map((item) => (
          <div key={item.id} className="pixel-frame p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                  {item.name}
                </h3>
                <span className="px-2 py-0.5 border border-[#38bdf8] text-[#38bdf8] font-mono text-[10px] uppercase">
                  {item.category}
                </span>
              </div>
              <p className="text-xs text-[#b9add0] leading-relaxed">{item.description}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#2f2250]">
              <div className="flex items-center gap-2 font-mono text-xs">
                {item.priceGems > 0 ? (
                  <span className="flex items-center gap-1 text-[#38bdf8]">
                    <Gem className="w-4 h-4" />
                    <span>{item.priceGems} Gems</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[#f5c451]">
                    <Coins className="w-4 h-4" />
                    <span>{item.priceGold.toLocaleString()} Gold</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handlePurchase(item)}
                disabled={purchasing === item.id}
                className="pixel-btn-primary px-4 py-2 text-xs cursor-pointer"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {purchasing === item.id ? 'Purchasing...' : 'Acquire'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
