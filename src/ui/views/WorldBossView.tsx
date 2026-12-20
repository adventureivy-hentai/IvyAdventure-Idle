import { useState, useEffect } from 'react';
import { Flame, Swords, Trophy, Shield, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../modules/auth';
import {
  fetchWorldBoss,
  submitBossDamage,
  type WorldBossState,
  type BossDamageRecord,
} from '../../modules/world_boss/worldBossService';
import { collection, doc, query, orderBy, limit, getDocs, onSnapshot, type DocumentSnapshot } from 'firebase/firestore';
import { db } from '../../modules/auth/firebase';
import { soundFX } from '../../game/audio';

export function WorldBossView() {
  const { user } = useAuth();
  const [boss, setBoss] = useState<WorldBossState | null>(null);
  const [rankings, setRankings] = useState<BossDamageRecord[]>([]);
  const [attacking, setAttacking] = useState(false);
  const [myTotalDamage, setMyTotalDamage] = useState<number>(0);

  useEffect(() => {
    async function initBoss() {
      const b = await fetchWorldBoss();
      setBoss(b);
    }
    void initBoss();

    const unsubBoss = onSnapshot(doc(db, 'world_boss', 'abyssal_queen'), (snap: DocumentSnapshot) => {
      if (snap.exists()) setBoss(snap.data() as WorldBossState);
    });

    const rankQuery = query(
      collection(db, 'world_boss', 'abyssal_queen', 'participants'),
      orderBy('damageDealt', 'desc'),
      limit(20),
    );
    const unsubRank = onSnapshot(rankQuery, (snap) => {
      const list: BossDamageRecord[] = [];
      snap.forEach((d) => {
        const data = d.data() as BossDamageRecord;
        list.push(data);
        if (user && data.uid === user.uid) {
          setMyTotalDamage(data.damageDealt);
        }
      });
      setRankings(list);
    });

    return () => {
      unsubBoss();
      unsubRank();
    };
  }, [user]);

  const handleAttack = async () => {
    if (!user || attacking || !boss) return;
    setAttacking(true);
    soundFX.playUiClick();
    try {
      const hitDamage = Math.floor(15000 + Math.random() * 25000);
      await submitBossDamage(hitDamage);
    } catch (e: any) {
      alert(e.message ?? 'Attack failed');
    } finally {
      setAttacking(false);
    }
  };

  const hpPercent = boss ? Math.max(0, Math.min(100, (boss.currentHp / boss.maxHp) * 100)) : 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-4">
        <div>
          <h2 className="text-xl text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
            World Boss Raid: The Abyssal Queen
          </h2>
          <p className="text-xs text-[#b9add0] mt-1">
            Cooperative global boss battle. All authenticated commanders attack together in real-time.
          </p>
        </div>
      </div>

      {/* Boss Display Box */}
      <div className="pixel-frame p-6 relative overflow-hidden bg-gradient-to-b from-[#180e2b] to-[#0c0717] space-y-6">
        <div className="absolute top-3 right-3 px-3 py-1 border border-[#f472b6] text-[#f472b6] font-mono text-xs bg-[#241942]/80">
          Level {boss?.level ?? 50} Raid
        </div>

        <div className="flex flex-col items-center justify-center text-center space-y-2 pt-4">
          <div className="w-20 h-20 border-2 border-[#f472b6] bg-[#241942] flex items-center justify-center shadow-lg animate-pulse">
            <Flame className="w-10 h-10 text-[#f472b6]" />
          </div>
          <h3 className="text-lg text-white font-bold" style={{ fontFamily: 'var(--font-pixel)' }}>
            {boss?.bossName ?? 'The Abyssal Queen'}
          </h3>
          <p className="text-xs text-[#b9add0]">Phase {boss?.phase ?? 1} · Sovereign of the Deep Abyss</p>
        </div>

        {/* Boss HP Bar */}
        <div className="space-y-1.5 max-w-xl mx-auto">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#f472b6]">Boss HP</span>
            <span className="text-white">
              {boss ? boss.currentHp.toLocaleString() : '0'} / {boss ? boss.maxHp.toLocaleString() : '0'} ({hpPercent.toFixed(1)}%)
            </span>
          </div>
          <div className="h-4 w-full border-2 border-[#2f2250] bg-[#0c0717] overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-pink-600 to-purple-600 transition-all duration-300"
              style={{ width: `${hpPercent}%` }}
            />
          </div>
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleAttack}
            disabled={!user || attacking || (boss?.currentHp ?? 0) <= 0}
            className={`pixel-btn-primary px-8 py-3 text-sm flex items-center gap-2 cursor-pointer ${
              !user ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Swords className="w-5 h-5 text-[#f5c451]" />
            <span>{attacking ? 'Striking Boss...' : 'Unleash Vanguard Strike'}</span>
          </button>
        </div>

        {!user && (
          <p className="text-center text-xs text-[#fde68a]">
            Sign in via the Account tab to participate in world boss damage rankings and claim rewards.
          </p>
        )}

        {user && (
          <div className="text-center text-xs text-[#38bdf8] font-mono">
            Your Total Dealt Damage: <span className="text-white font-bold">{myTotalDamage.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Damage Rankings */}
      <div className="space-y-3">
        <h3 className="text-sm text-[#f472b6] flex items-center gap-2" style={{ fontFamily: 'var(--font-pixel)' }}>
          <Trophy className="w-4 h-4 text-[#f5c451]" />
          <span>Top Raid Damage Contributors</span>
        </h3>
        <div className="pixel-frame overflow-hidden">
          <div className="grid grid-cols-12 bg-[#1b1232] px-4 py-2 text-[11px] text-[#f472b6] border-b border-[#2f2250]" style={{ fontFamily: 'var(--font-pixel)' }}>
            <div className="col-span-2 text-center">Rank</div>
            <div className="col-span-6">Commander</div>
            <div className="col-span-4 text-right">Damage Dealt</div>
          </div>
          <div className="divide-y divide-[#2f2250]">
            {rankings.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#82739d]">
                No damage recorded yet. Be the first commander to strike the Abyssal Queen!
              </div>
            ) : (
              rankings.map((r, idx) => (
                <div key={r.uid} className="grid grid-cols-12 items-center px-4 py-2.5 text-xs hover:bg-[#150e27]">
                  <div className="col-span-2 text-center font-mono font-bold text-[#f5c451]">#{idx + 1}</div>
                  <div className="col-span-6 font-medium text-white truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {r.username}
                  </div>
                  <div className="col-span-4 text-right font-mono text-[#38bdf8]">
                    {r.damageDealt.toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
