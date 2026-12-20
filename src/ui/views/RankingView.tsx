import { useState, useEffect } from 'react';
import { Trophy, Crown, Award, Shield } from 'lucide-react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../modules/auth/firebase';
import type { PublicProfile } from '../../modules/multiplayer/multiplayerService';

export function RankingView() {
  const [topCommanders, setTopCommanders] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRankings() {
      try {
        const q = query(collection(db, 'public_profiles'), orderBy('squadPower', 'desc'), limit(50));
        const snap = await getDocs(q);
        const list: PublicProfile[] = [];
        snap.forEach((d) => list.push(d.data() as PublicProfile));
        setTopCommanders(list);
      } catch (e) {
        console.error('Failed to load rankings:', e);
      } finally {
        setLoading(false);
      }
    }
    void loadRankings();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b-2 border-[#2f2250] pb-4">
        <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Realm Leaderboards
        </h2>
        <p className="text-xs text-[#b9add0] mt-1">
          Top commanders ranked globally by squad power and stage progression across authenticated cloud records.
        </p>
      </div>

      <div className="pixel-frame overflow-hidden">
        <div className="grid grid-cols-12 bg-[#1b1232] px-4 py-2.5 text-[11px] text-[#f472b6] border-b border-[#2f2250]" style={{ fontFamily: 'var(--font-pixel)' }}>
          <div className="col-span-1 text-center">Rank</div>
          <div className="col-span-5">Commander</div>
          <div className="col-span-2 text-center">Level</div>
          <div className="col-span-2 text-center">Stage</div>
          <div className="col-span-2 text-right">Squad Power</div>
        </div>
        <div className="divide-y divide-[#2f2250]">
          {topCommanders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#82739d]">
              {loading ? 'Loading realm leaderboards...' : 'No public commander records found yet.'}
            </div>
          ) : (
            topCommanders.map((c, index) => (
              <div key={c.uid} className="grid grid-cols-12 items-center px-4 py-3 text-xs hover:bg-[#150e27]">
                <div className="col-span-1 flex items-center justify-center font-mono font-bold">
                  {index === 0 ? (
                    <Crown className="w-4 h-4 text-[#f5c451]" />
                  ) : index === 1 ? (
                    <Trophy className="w-4 h-4 text-[#cbd5e1]" />
                  ) : index === 2 ? (
                    <Award className="w-4 h-4 text-[#b45309]" />
                  ) : (
                    `#${index + 1}`
                  )}
                </div>
                <div className="col-span-5 font-medium text-white truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
                  {c.username}
                </div>
                <div className="col-span-2 text-center font-mono text-[#b9add0]">Lv.{c.commanderLevel}</div>
                <div className="col-span-2 text-center font-mono text-[#f5c451]">Stage {c.activeStage}</div>
                <div className="col-span-2 text-right font-mono font-bold text-[#38bdf8]">
                  {c.squadPower.toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
