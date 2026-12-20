import { Calendar, Crown, Trophy, Sparkles } from 'lucide-react';
import { soundFX } from '../../game/audio';

export function SeasonsView() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b-2 border-[#2f2250] pb-4">
        <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Season I: Eclipse of the Abyss
        </h2>
        <p className="text-xs text-[#b9add0] mt-1">
          Competitive season with exclusive cosmetics, seasonal quests, rankings, and community milestone rewards.
        </p>
      </div>

      <div className="pixel-frame p-8 text-center space-y-4 bg-gradient-to-b from-[#180e2b] to-[#0c0717]">
        <Crown className="w-12 h-12 text-[#f5c451] mx-auto animate-pulse" />
        <h3 className="text-base text-white font-bold" style={{ fontFamily: 'var(--font-pixel)' }}>
          Season I Active · Ends in 24 Days
        </h3>
        <p className="text-xs text-[#b9add0] max-w-md mx-auto leading-relaxed">
          Permanent commander progression, heroes, and inventory are securely preserved across season resets. Earn Seasonal Event Tokens through World Boss raids and Dungeons to unlock legendary cosmetics.
        </p>
      </div>
    </div>
  );
}
