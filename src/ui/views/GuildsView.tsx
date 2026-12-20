import { useState, useEffect } from 'react';
import { Shield, Plus, Users, Search, Crown, Sparkles, Send } from 'lucide-react';
import { useAuth } from '../../modules/auth';
import {
  createGuild,
  applyToGuild,
  type GuildRecordData,
  type GuildMemberRecordData,
} from '../../modules/multiplayer/multiplayerService';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../modules/auth/firebase';
import { soundFX } from '../../game/audio';

export function GuildsView() {
  const { user, profile } = useAuth();
  const [guildList, setGuildList] = useState<GuildRecordData[]>([]);
  const [myGuild, setMyGuild] = useState<GuildRecordData | null>(null);
  const [members, setMembers] = useState<GuildMemberRecordData[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [guildName, setGuildName] = useState('');
  const [guildTag, setGuildTag] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadGuilds() {
      try {
        const snap = await getDocs(collection(db, 'guilds'));
        const list: GuildRecordData[] = [];
        snap.forEach((d) => list.push(d.data() as GuildRecordData));
        setGuildList(list);

        if (profile?.guildId) {
          const gDoc = await getDoc(doc(db, 'guilds', profile.guildId));
          if (gDoc.exists()) {
            setMyGuild(gDoc.data() as GuildRecordData);
            const mSnap = await getDocs(collection(db, 'guilds', profile.guildId, 'members'));
            const mList: GuildMemberRecordData[] = [];
            mSnap.forEach((m) => mList.push(m.data() as GuildMemberRecordData));
            setMembers(mList);
          }
        }
      } catch (e) {
        console.error('Failed to load guilds:', e);
      }
    }
    void loadGuilds();
  }, [profile]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guildName.trim() || !guildTag.trim()) return;
    setLoading(true);
    soundFX.playUiClick();
    try {
      await createGuild(guildName.trim(), guildTag.trim().slice(0, 4));
      alert('Guild successfully founded!');
      setShowCreateModal(false);
      window.location.reload();
    } catch (err: any) {
      alert(err.message ?? 'Failed to create guild');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (guildId: string) => {
    soundFX.playUiClick();
    try {
      await applyToGuild(guildId);
      alert('Application submitted to guild officers.');
    } catch (err: any) {
      alert(err.message ?? 'Failed to apply');
    }
  };

  if (!user) {
    return (
      <div className="p-6 pixel-frame-ornate max-w-xl mx-auto text-center space-y-4">
        <h2 className="text-lg text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Authentication Required
        </h2>
        <p className="text-sm text-[#b9add0]">
          Please sign in to your authenticated account in the Account tab to create or join guilds.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-4">
        <div>
          <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Guild Headquarters
          </h2>
          <p className="text-xs text-[#b9add0] mt-1">
            Join forces with allied commanders, complete guild missions, and grow together.
          </p>
        </div>
        {!myGuild && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="pixel-btn-primary px-4 py-2 text-xs flex items-center gap-2"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Plus className="w-4 h-4" />
            <span>Found Guild</span>
          </button>
        )}
      </div>

      {myGuild ? (
        <div className="space-y-6">
          <div className="pixel-frame p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#2f2250] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 border border-[#f472b6] text-[#f472b6] font-mono text-xs">
                    [{myGuild.tag}]
                  </span>
                  <h3 className="text-lg text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {myGuild.name}
                  </h3>
                </div>
                <div className="text-xs text-[#b9add0] mt-1">
                  Level {myGuild.level} · Members {myGuild.membersCount}/{myGuild.maxMembers} · Leader:{' '}
                  {myGuild.leaderUsername}
                </div>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-3 text-xs">
                <div className="text-[#82739d]">Announcement</div>
                <div className="text-white mt-1">{myGuild.announcement}</div>
              </div>
            </div>

            <div>
              <h4 className="text-xs text-[#f472b6] mb-3" style={{ fontFamily: 'var(--font-pixel)' }}>
                Guild Members ({members.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {members.map((m) => (
                  <div key={m.uid} className="border border-[#2f2250] bg-[#150e27] p-3 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-xs text-white flex items-center gap-1.5">
                        {m.role === 'leader' && <Crown className="w-3.5 h-3.5 text-[#f5c451]" />}
                        <span>{m.username}</span>
                      </div>
                      <div className="text-[10px] text-[#82739d] mt-0.5 uppercase tracking-wider">
                        Role: {m.role}
                      </div>
                    </div>
                    <div className="font-mono text-xs text-[#38bdf8]">
                      Contrib: {m.weeklyContribution.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-sm text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Available Guilds
          </h3>
          {guildList.length === 0 ? (
            <div className="pixel-frame p-6 text-center text-sm text-[#82739d]">
              No guilds founded yet. Be the first to found a legendary guild!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {guildList.map((g) => (
                <div key={g.id} className="pixel-frame p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#f472b6]">[{g.tag}]</span>
                      <span className="font-medium text-sm text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                        {g.name}
                      </span>
                    </div>
                    <div className="text-xs text-[#b9add0] mt-1">
                      Lv.{g.level} · Members {g.membersCount}/{g.maxMembers} · Leader: {g.leaderUsername}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApply(g.id)}
                    className="pixel-btn-primary px-3 py-1.5 text-xs"
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-md pixel-frame-ornate p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2f2250] pb-2">
              <h3 className="text-sm text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                Found New Guild
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#82739d] hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#b9add0] mb-1">Guild Name</label>
                <input
                  type="text"
                  value={guildName}
                  onChange={(e) => setGuildName(e.target.value)}
                  maxLength={30}
                  placeholder="e.g. Night Vanguard"
                  required
                  className="w-full p-2 border-2 border-[#2f2250] bg-[#150e27] text-white focus:outline-none focus:border-[#f472b6]"
                />
              </div>
              <div>
                <label className="block text-[#b9add0] mb-1">Guild Tag (2-4 letters)</label>
                <input
                  type="text"
                  value={guildTag}
                  onChange={(e) => setGuildTag(e.target.value)}
                  maxLength={4}
                  placeholder="e.g. NVG"
                  required
                  className="w-full p-2 border-2 border-[#2f2250] bg-[#150e27] text-white uppercase font-mono focus:outline-none focus:border-[#f472b6]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#2f2250]">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="pixel-btn-secondary px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={loading} className="pixel-btn-primary px-4 py-2 text-xs">
                Found Guild
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
