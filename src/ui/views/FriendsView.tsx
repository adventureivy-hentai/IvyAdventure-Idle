import { useState, useEffect } from 'react';
import { UserPlus, Users, Search, ShieldAlert, Check, X, UserX, MessageSquare } from 'lucide-react';
import { useAuth } from '../../modules/auth';
import {
  searchPublicProfiles,
  sendFriendRequest,
  acceptFriendRequest,
  removeFriendship,
  blockUser,
  reportPlayer,
  type PublicProfile,
} from '../../modules/multiplayer/multiplayerService';
import { collection, query, where, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../modules/auth/firebase';
import { soundFX } from '../../game/audio';

export function FriendsView() {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<'friends' | 'requests' | 'search'>('friends');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [friendsList, setFriendsList] = useState<PublicProfile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<PublicProfile | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Fetch friendships and requests
    async function loadData() {
      try {
        // Fetch friend requests directed at me
        const reqQuery = query(
          collection(db, 'friend_requests'),
          where('receiverUid', '==', user!.uid),
          where('status', '==', 'pending'),
        );
        const reqSnap = await getDocs(reqQuery);
        const reqs: any[] = [];
        reqSnap.forEach((d) => reqs.push(d.data()));
        setIncomingRequests(reqs);

        // Fetch friendships
        const fQuery1 = query(collection(db, 'friendships'), where('userA', '==', user!.uid));
        const fQuery2 = query(collection(db, 'friendships'), where('userB', '==', user!.uid));
        const [snap1, snap2] = await Promise.all([getDocs(fQuery1), getDocs(fQuery2)]);
        const friendUids = new Set<string>();
        snap1.forEach((d) => friendUids.add(d.data().userB));
        snap2.forEach((d) => friendUids.add(d.data().userA));

        const friends: PublicProfile[] = [];
        for (const fUid of friendUids) {
          const p = await searchPublicProfiles(fUid);
          const found = p.find((x) => x.uid === fUid);
          if (found) friends.push(found);
        }
        setFriendsList(friends);
      } catch (e) {
        console.error('Failed to load friends:', e);
      }
    }
    void loadData();
  }, [user]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setLoading(true);
    soundFX.playUiClick();
    try {
      const res = await searchPublicProfiles(searchTerm);
      setSearchResults(res.filter((p) => p.uid !== user?.uid));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (targetUid: string, targetName: string) => {
    soundFX.playUiClick();
    try {
      await sendFriendRequest(targetUid, targetName);
      alert('Friend request sent successfully!');
    } catch (e: any) {
      alert(e.message ?? 'Failed to send request');
    }
  };

  const handleAccept = async (reqId: string, senderUid: string) => {
    soundFX.playUiClick();
    try {
      await acceptFriendRequest(reqId, senderUid);
      setIncomingRequests((prev) => prev.filter((r) => r.id !== reqId));
      alert('Friend request accepted!');
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleBlock = async (uid: string) => {
    if (!confirm('Are you sure you want to block this player?')) return;
    soundFX.playUiClick();
    try {
      await blockUser(uid);
      alert('Player blocked.');
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleReport = async () => {
    if (!selectedProfile || !reportReason.trim()) return;
    soundFX.playUiClick();
    try {
      await reportPlayer(selectedProfile.uid, reportReason);
      alert('Player reported to administrators.');
      setShowReportModal(false);
      setReportReason('');
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (!user) {
    return (
      <div className="p-6 pixel-frame-ornate max-w-xl mx-auto text-center space-y-4">
        <h2 className="text-lg text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Authentication Required
        </h2>
        <p className="text-sm text-[#b9add0]">
          Please sign in to your authenticated account in the Account tab to access multiplayer friends, guilds, and social features.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-4">
        <div>
          <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Friends & Social
          </h2>
          <p className="text-xs text-[#b9add0] mt-1">
            Connect with real commanders, manage friendships, and inspect public progression.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#150e27] border-2 border-[#2f2250] p-1">
          <button
            type="button"
            onClick={() => setTab('friends')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'friends' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Friends ({friendsList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'requests' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Requests ({incomingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('search')}
            className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
              tab === 'search' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Find Players
          </button>
        </div>
      </div>

      {/* Tab Content: Friends */}
      {tab === 'friends' && (
        <div className="space-y-3">
          {friendsList.length === 0 ? (
            <div className="pixel-frame p-6 text-center text-sm text-[#82739d]">
              No friends added yet. Use "Find Players" to search for commanders by username.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {friendsList.map((f) => (
                <div key={f.uid} className="pixel-frame p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-white truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
                      {f.username}
                    </div>
                    <div className="text-xs text-[#b9add0] mt-0.5">
                      Lv.{f.commanderLevel} · Power: {f.squadPower.toLocaleString()} · Stage {f.activeStage}
                    </div>
                    {f.guildName && <div className="text-[10px] text-[#f5c451] mt-1">Guild: {f.guildName}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(f)}
                      className="pixel-btn-secondary p-2 text-xs"
                      title="Inspect Profile"
                    >
                      <Users className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBlock(f.uid)}
                      className="p-2 border border-red-500/40 bg-red-950/40 text-red-300 hover:bg-red-900/60"
                      title="Block Player"
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Requests */}
      {tab === 'requests' && (
        <div className="space-y-3">
          {incomingRequests.length === 0 ? (
            <div className="pixel-frame p-6 text-center text-sm text-[#82739d]">
              No pending incoming friend requests.
            </div>
          ) : (
            <div className="space-y-2">
              {incomingRequests.map((r) => (
                <div key={r.id} className="pixel-frame p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-sm text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                      {r.senderUsername}
                    </div>
                    <div className="text-xs text-[#b9add0]">Wants to connect as your friend</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAccept(r.id, r.senderUid)}
                      className="pixel-btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Search */}
      {tab === 'search' && (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#82739d]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search commander username..."
                className="w-full pl-9 pr-3 py-2 border-2 border-[#2f2250] bg-[#150e27] text-sm text-white focus:outline-none focus:border-[#f472b6]"
              />
            </div>
            <button type="submit" disabled={loading} className="pixel-btn-primary px-4 py-2 text-xs">
              Search
            </button>
          </form>

          <div className="space-y-3">
            {searchResults.map((p) => (
              <div key={p.uid} className="pixel-frame p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-sm text-white truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
                    {p.username}
                  </div>
                  <div className="text-xs text-[#b9add0]">
                    Lv.{p.commanderLevel} · Power: {p.squadPower.toLocaleString()} · Stage {p.activeStage}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendRequest(p.uid, p.username)}
                    className="pixel-btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Friend</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile Inspection Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md pixel-frame-ornate p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2f2250] pb-2.5">
              <h3 className="text-sm text-white" style={{ fontFamily: 'var(--font-pixel)' }}>
                Commander Dossier
              </h3>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="text-[#82739d] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="text-base font-bold text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
                {selectedProfile.username}
              </div>
              <div className="text-[#b9add0]">UID: {selectedProfile.uid}</div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="border border-[#2f2250] bg-[#150e27] p-2">
                  <div className="text-[#82739d]">Commander Level</div>
                  <div className="text-sm text-white font-mono mt-1">Lv.{selectedProfile.commanderLevel}</div>
                </div>
                <div className="border border-[#2f2250] bg-[#150e27] p-2">
                  <div className="text-[#82739d]">Squad Power</div>
                  <div className="text-sm text-[#38bdf8] font-mono mt-1">
                    {selectedProfile.squadPower.toLocaleString()}
                  </div>
                </div>
                <div className="border border-[#2f2250] bg-[#150e27] p-2">
                  <div className="text-[#82739d]">Highest Stage</div>
                  <div className="text-sm text-[#f5c451] font-mono mt-1">Stage {selectedProfile.activeStage}</div>
                </div>
                <div className="border border-[#2f2250] bg-[#150e27] p-2">
                  <div className="text-[#82739d]">Guild</div>
                  <div className="text-sm text-white font-mono mt-1 truncate">
                    {selectedProfile.guildName ?? 'None'}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#2f2250]">
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="px-3 py-1.5 border border-red-500/40 bg-red-950/40 text-red-300 text-xs flex items-center gap-1.5 hover:bg-red-900/60"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Report Player</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="pixel-btn-secondary px-4 py-1.5 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm pixel-frame-ornate p-5 space-y-4">
            <h3 className="text-sm text-red-400" style={{ fontFamily: 'var(--font-pixel)' }}>
              Report Player
            </h3>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe reason for reporting (harassment, cheating, inappropriate username)..."
              className="w-full h-24 p-2.5 border-2 border-[#2f2250] bg-[#150e27] text-xs text-white focus:outline-none focus:border-red-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="pixel-btn-secondary px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button type="button" onClick={handleReport} className="pixel-btn-primary px-3 py-1.5 text-xs bg-red-700">
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
