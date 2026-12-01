import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Send, Check, CheckCheck, MessageSquare, ArrowLeft, Loader2, ExternalLink, ShieldCheck
} from 'lucide-react';
import axios from 'axios';

const getFullName = (u) =>
  [u?.firstName, u?.middleName, u?.lastName].filter(Boolean).join(' ') || 'User';

const getInitials = (u) =>
  `${u?.firstName?.[0] || 'U'}${u?.lastName?.[0] || ''}`.toUpperCase();

const ADMIN_QUICK_REPLIES = [
  'Reminder: Keep all rental payments inside RentEdge Escrow for full protection.',
  'Your account verification is currently under review ✓',
  'Important update from the RentEdge Moderation Team.'
];

const AdminMessagesPanel = ({ initialUser = null, onClearInitialUser, onUnreadChange }) => {
  const [adminId, setAdminId] = useState(null);
  const [threads, setThreads] = useState([]);
  const [draftUser, setDraftUser] = useState(null);
  const [activeUserId, setActiveUserId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const chatContainerRef = useRef(null);

  const fetchAdminMessages = useCallback(async (silent = false) => {
    try {
      const res = await axios.get('/api/admin/messages');
      const currentAdminId = String(res.data?.adminId || '');
      const allMessages = Array.isArray(res.data?.messages) ? res.data.messages : [];
      if (currentAdminId) setAdminId(currentAdminId);

      const map = {};
      allMessages.forEach((msg) => {
        const senderId = String(msg.sender?._id || msg.sender || '');
        const other = senderId === currentAdminId ? msg.recipient : msg.sender;
        if (!other || !other._id) return;

        const otherId = String(other._id);
        if (!map[otherId]) {
          map[otherId] = {
            id: otherId,
            name: getFullName(other),
            username: other.username || '',
            email: other.email || '',
            avatar: other.avatar || '',
            initials: getInitials(other),
            isVerified: Boolean(other.isVerified),
            isSuspended: Boolean(other.isSuspended),
            lastMessage: msg.text || '',
            lastTimestamp: new Date(msg.createdAt).getTime(),
            time: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            unreadCount: 0,
            messages: []
          };
        }

        const entry = map[otherId];
        entry.messages.push(msg);
        entry.lastMessage = msg.text || '';
        entry.lastTimestamp = new Date(msg.createdAt).getTime();
        entry.time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (senderId !== currentAdminId && !msg.read) {
          entry.unreadCount += 1;
        }
      });

      const sorted = Object.values(map).sort((a, b) => b.lastTimestamp - a.lastTimestamp);
      setThreads(sorted);
      const totalUnread = sorted.reduce((sum, t) => sum + t.unreadCount, 0);
      if (onUnreadChange) onUnreadChange(totalUnread);
    } catch (err) {
      console.error('Admin messages fetch error:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [onUnreadChange]);

  useEffect(() => {
    fetchAdminMessages(false);
    const interval = setInterval(() => fetchAdminMessages(true), 4000);
    return () => clearInterval(interval);
  }, [fetchAdminMessages]);

  // Jump straight to a user's thread when opened from User Inspector
  useEffect(() => {
    if (initialUser && initialUser._id) {
      const targetId = String(initialUser._id);
      setDraftUser({
        id: targetId,
        name: getFullName(initialUser),
        username: initialUser.username || '',
        email: initialUser.email || '',
        avatar: initialUser.avatar || '',
        initials: getInitials(initialUser),
        isVerified: Boolean(initialUser.isVerified),
        isSuspended: Boolean(initialUser.isSuspended),
        lastMessage: 'Start a conversation...',
        lastTimestamp: Date.now(),
        time: 'Now',
        unreadCount: 0,
        messages: []
      });
      setActiveUserId(targetId);
      if (onClearInitialUser) onClearInitialUser();
    }
  }, [initialUser, onClearInitialUser]);

  const combinedThreads = React.useMemo(() => {
    if (!draftUser) return threads;
    if (threads.some((t) => t.id === draftUser.id)) return threads;
    return [draftUser, ...threads];
  }, [threads, draftUser]);

  const activeThread = combinedThreads.find((t) => t.id === activeUserId) || null;
  const activeMessages = activeThread?.messages || [];

  // Mark selected thread as read
  useEffect(() => {
    if (activeThread && activeThread.unreadCount > 0) {
      axios
        .put(`/api/admin/messages/read/${activeThread.id}`)
        .then(() => {
          setThreads((prev) => {
            const updated = prev.map((t) =>
              t.id === activeThread.id
                ? {
                    ...t,
                    unreadCount: 0,
                    messages: t.messages.map((m) =>
                      String(m.sender?._id || m.sender) === activeThread.id ? { ...m, read: true } : m
                    )
                  }
                : t
            );
            const totalUnread = updated.reduce((sum, t) => sum + t.unreadCount, 0);
            if (onUnreadChange) onUnreadChange(totalUnread);
            return updated;
          });
        })
        .catch(() => {});
    }
  }, [activeThread?.id, activeThread?.unreadCount, onUnreadChange]);

  // Auto-scroll inner chat container only
  useEffect(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [activeUserId, activeMessages.length]);

  const handleSendReply = async (textToSend) => {
    const clean = String(textToSend || '').trim();
    if (!clean || !activeThread || sending) return;

    setSendError('');
    setSending(true);
    try {
      await axios.post('/api/admin/messages', {
        recipientId: activeThread.id,
        text: clean
      });
      setReplyText('');
      if (draftUser && draftUser.id === activeThread.id) {
        setDraftUser(null);
      }
      await fetchAdminMessages(true);
    } catch (err) {
      setSendError(err.response?.data?.message || 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const filteredThreads = combinedThreads.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().replace(/^@+/, '');
    return (
      t.name.toLowerCase().includes(q) ||
      (t.username && t.username.toLowerCase().includes(q)) ||
      (t.email && t.email.toLowerCase().includes(q))
    );
  });

  const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs flex flex-col md:flex-row h-[calc(100vh-220px)] sm:h-[calc(100vh-210px)] min-h-[480px]">
      {/* Left: User Conversation List */}
      <div
        className={`w-full md:w-[300px] lg:w-[330px] shrink-0 border-r-0 md:border-r border-gray-200 bg-gray-50/50 flex-col min-h-0 flex-1 md:flex-none ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 sm:p-4 border-b border-gray-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-xs text-gray-900">User Notices ({combinedThreads.length})</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-semibold">
              One-way
            </span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user, @username, email..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:border-gray-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading inbox...</span>
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-gray-400">
              <MessageSquare className="w-7 h-7 mx-auto text-gray-300" />
              <p className="text-xs font-medium text-gray-500">No support conversations yet</p>
              <p className="text-[11px] text-gray-400">
                New users automatically receive your welcome DM on signup, and any replies appear here.
              </p>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const isSelected = activeThread?.id === t.id;
              const hasUnread = t.unreadCount > 0;
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveUserId(t.id)}
                  className={`relative p-3.5 pl-4 cursor-pointer transition-all flex items-start gap-3 border-b border-gray-100 ${
                    isSelected
                      ? 'bg-white shadow-2xs z-10'
                      : hasUnread
                        ? 'bg-red-50/75 hover:bg-red-50'
                        : 'hover:bg-gray-100/70'
                  }`}
                >
                  {isSelected ? (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-gray-900 rounded-r-full" />
                  ) : hasUnread ? (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-red-500 rounded-r-full" />
                  ) : null}
                  <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-[11px] overflow-hidden shrink-0">
                    {t.avatar ? (
                      <img src={t.avatar} alt={t.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{t.initials}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs truncate ${hasUnread ? 'font-extrabold text-gray-950' : 'font-bold text-gray-900'}`}>
                        {t.name}
                      </p>
                      <span className={`text-[10px] shrink-0 ${hasUnread ? 'text-red-600 font-bold' : 'text-gray-400'}`}>
                        {t.time}
                      </span>
                    </div>
                    {t.username && (
                      <p className="text-[10px] text-indigo-600 font-semibold truncate">@{t.username}</p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className={`text-[11px] truncate ${hasUnread ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                        {t.lastMessage}
                      </p>
                      {hasUnread && (
                        <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Active Conversation Window */}
      <div
        className={`flex-1 min-w-0 flex-col justify-between bg-white min-h-0 ${
          activeThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeThread ? (
          <>
            {/* Thread Header */}
            <div className="p-3 sm:p-4 border-b border-gray-200 flex items-center justify-between gap-2 bg-white shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveUserId(null)}
                  aria-label="Back to threads"
                  className="md:hidden p-2 -ml-1 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                  {activeThread.avatar ? (
                    <img src={activeThread.avatar} alt={activeThread.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{activeThread.initials}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="font-bold text-xs text-gray-900 truncate">{activeThread.name}</h4>
                    {activeThread.isVerified && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded-full font-semibold">
                        Verified ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 truncate">
                    {activeThread.username ? `@${activeThread.username} · ` : ''}
                    {activeThread.email}
                  </p>
                </div>
              </div>

              <Link
                to={`/user/${activeThread.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
            </div>

            {/* Messages Feed */}
            <div
              ref={chatContainerRef}
              className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3 bg-[#FAF9F6] min-h-0"
            >
              {activeMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-gray-400">
                  <ShieldCheck className="w-7 h-7 text-gray-300" />
                  <p className="text-xs font-semibold text-gray-700">Send a direct message to {activeThread.name}</p>
                  <p className="text-[11px] text-gray-400">Your notice appears from RentEdge with the Official badge.</p>
                </div>
              ) : (
                activeMessages.map((msg, idx) => {
                  const senderId = String(msg.sender?._id || msg.sender || '');
                  const isFromAdmin = adminId && senderId === adminId;
                  return (
                    <div key={msg._id || idx} className={`flex ${isFromAdmin ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-xs sm:max-w-md px-3.5 py-2.5 rounded-2xl text-xs space-y-1 shadow-2xs ${
                          isFromAdmin
                            ? 'bg-gray-900 text-white rounded-br-none'
                            : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
                        <div className="flex items-center justify-end gap-1 text-[9px] text-gray-400">
                          <span>
                            {msg.createdAt
                              ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : ''}
                          </span>
                          {isFromAdmin &&
                            (msg.read ? (
                              <CheckCheck className="w-3.5 h-3.5 text-sky-400" title="Seen by user" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-gray-400" title="Delivered" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Reply Chips + Composer */}
            <div className="border-t border-gray-200 bg-white p-3 sm:p-4 space-y-2.5 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {ADMIN_QUICK_REPLIES.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendReply(prompt)}
                    disabled={sending}
                    className="shrink-0 px-2.5 py-1 rounded-full bg-gray-100 hover:bg-gray-900 hover:text-white text-gray-700 text-[10px] font-semibold transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {sendError && (
                <p className="text-[11px] text-red-600 font-medium">{sendError}</p>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendReply(replyText);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Send an official announcement to ${activeThread.name}...`}
                  className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="px-4 py-2.5 bg-gray-900 hover:bg-black disabled:opacity-50 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2 text-gray-400">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400">
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-gray-800">RentEdge Official Announcements</p>
            <p className="text-xs text-gray-500 max-w-xs">
              Select a user on the left to review automated system alerts or send a one-way official announcement.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminMessagesPanel;
