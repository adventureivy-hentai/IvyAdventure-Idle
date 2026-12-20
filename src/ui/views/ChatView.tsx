import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Shield, Globe, Users, Lock } from 'lucide-react';
import { useAuth } from '../../modules/auth';
import {
  sendGlobalChatMessage,
  sendGuildChatMessage,
  type ChatMessageData,
} from '../../modules/multiplayer/multiplayerService';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../modules/auth/firebase';
import { soundFX } from '../../game/audio';

export function ChatView() {
  const { user, profile } = useAuth();
  const [channel, setChannel] = useState<'global' | 'guild'>('global');
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let unsubscribe = () => {};
    if (channel === 'global') {
      const q = query(collection(db, 'global_chat'), orderBy('createdAt', 'asc'), limit(50));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const msgs: ChatMessageData[] = [];
        snapshot.forEach((doc) => msgs.push({ id: doc.id, ...doc.data() } as ChatMessageData));
        setMessages(msgs);
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    } else if (channel === 'guild' && profile?.guildId) {
      const q = query(collection(db, 'guilds', profile.guildId, 'chat'), orderBy('createdAt', 'asc'), limit(50));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const msgs: ChatMessageData[] = [];
        snapshot.forEach((doc) => msgs.push({ id: doc.id, ...doc.data() } as ChatMessageData));
        setMessages(msgs);
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    }
    return () => unsubscribe();
  }, [channel, profile?.guildId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setSending(true);
    soundFX.playUiClick();
    try {
      if (channel === 'global') {
        await sendGlobalChatMessage(text);
      } else if (channel === 'guild' && profile?.guildId) {
        await sendGuildChatMessage(profile.guildId, text);
      }
      setText('');
    } catch (err: any) {
      alert(err.message ?? 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="p-6 pixel-frame-ornate max-w-xl mx-auto text-center space-y-4">
        <h2 className="text-lg text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
          Authentication Required
        </h2>
        <p className="text-sm text-[#b9add0]">
          Please sign in to your authenticated account in the Account tab to participate in realm and guild chat.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col space-y-4">
      {/* Header & Channel Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#2f2250] pb-3 shrink-0">
        <div>
          <h2 className="text-xl text-[#f1ecf9]" style={{ fontFamily: 'var(--font-pixel)' }}>
            Realm Communications
          </h2>
          <p className="text-xs text-[#b9add0] mt-0.5">
            Real-time chat synchronized securely via Firestore with spam protection and rate limits.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#150e27] border-2 border-[#2f2250] p-1">
          <button
            type="button"
            onClick={() => setChannel('global')}
            className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
              channel === 'global' ? 'bg-[#241942] text-white border border-[#f472b6]' : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Global Realm</span>
          </button>
          <button
            type="button"
            onClick={() => setChannel('guild')}
            disabled={!profile?.guildId}
            className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
              !profile?.guildId
                ? 'opacity-50 cursor-not-allowed text-[#82739d]'
                : channel === 'guild'
                  ? 'bg-[#241942] text-white border border-[#f472b6]'
                  : 'text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Guild Chat</span>
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 pixel-frame p-4 overflow-y-auto space-y-3 min-h-0 bg-[#0c0817]">
        {channel === 'guild' && !profile?.guildId ? (
          <div className="h-full flex items-center justify-center text-center text-sm text-[#82739d]">
            You must join or create a guild to participate in guild chat.
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-sm text-[#82739d]">
            No messages recorded in this channel yet. Say hello to the realm!
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`p-3 border ${
                m.senderUid === user.uid
                  ? 'border-[#4e3882] bg-[#1a1130] ml-8'
                  : 'border-[#2f2250] bg-[#120b22] mr-8'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-bold text-[#f472b6]" style={{ fontFamily: 'var(--font-pixel)' }}>
                  {m.senderUsername}
                </span>
                <span className="text-[10px] text-[#82739d] font-mono">
                  {m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString() : 'Just now'}
                </span>
              </div>
              <p className="text-xs text-[#f1ecf9] break-words leading-relaxed">{m.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="flex gap-2 shrink-0">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={
            channel === 'guild' && !profile?.guildId
              ? 'Join a guild first...'
              : 'Type a message (max 300 chars)...'
          }
          disabled={channel === 'guild' && !profile?.guildId}
          className="flex-1 px-3 py-2 border-2 border-[#2f2250] bg-[#150e27] text-xs text-white focus:outline-none focus:border-[#f472b6]"
        />
        <button
          type="submit"
          disabled={sending || (channel === 'guild' && !profile?.guildId)}
          className="pixel-btn-primary px-5 py-2 text-xs flex items-center gap-2 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
