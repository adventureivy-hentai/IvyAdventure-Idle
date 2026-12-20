import { Calendar, Sparkles, Shield, Gift, Trophy } from 'lucide-react';
import { soundFX } from '../../game/audio';

export function GlobalEventsView() {
  const events = [
    {
      id: 'inv_01',
      title: 'Monster Invasion: Shadow Rift',
      description: 'Defeat void wraiths invading realm biomes to collect Event Tokens and Forge Ingots.',
      progress: 7420,
      target: 10000,
      endsIn: '3 days remaining',
    },
    {
      id: 'hunt_01',
      title: 'Community Treasure Hunt',
      description: 'Clear Dungeons and Eclipse Tower floors together to unlock milestone Gem caches for all active commanders.',
      progress: 35120,
      target: 50000,
      endsIn: '5 days remaining',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b-2 border-[#2f2250] pb-4">
        <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Global Realm Events & Invasions
        </h2>
        <p className="text-xs text-[#b9add0] mt-1">
          Cooperative server-wide objectives rewarding teamwork and milestone participation.
        </p>
      </div>

      <div className="space-y-4">
        {events.map((ev) => {
          const pct = Math.min(100, (ev.progress / ev.target) * 100);
          return (
            <div key={ev.id} className="pixel-frame p-6 space-y-4 bg-gradient-to-r from-[#150e27] to-[#1f1238]">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {ev.title}
                  </h3>
                  <p className="text-xs text-[#b9add0] mt-1">{ev.description}</p>
                </div>
                <span className="px-2.5 py-1 border border-[#38bdf8] text-[#38bdf8] font-mono text-[10px]">
                  {ev.endsIn}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#b9add0]">Community Objective Progress</span>
                  <span className="text-white">
                    {ev.progress.toLocaleString()} / {ev.target.toLocaleString()} ({pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-3 w-full border-2 border-[#2f2250] bg-[#0c0717] p-0.5">
                  <div className="h-full bg-[#f472b6]" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    alert('Participate in World Boss and Dungeons to contribute to this global event!');
                  }}
                  className="pixel-btn-primary px-4 py-2 text-xs"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  Participate
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
