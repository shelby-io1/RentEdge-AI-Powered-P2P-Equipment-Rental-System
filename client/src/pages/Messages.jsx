import React, { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Send, Search, Check, CheckCheck, MessageSquare, Plus, X, Loader2, ArrowLeft, Zap, ShieldCheck
} from 'lucide-react';
import axios from 'axios';

const getFullName = (u) =>
  [u?.firstName, u?.middleName, u?.lastName].filter(Boolean).join(' ') || 'User';

const getInitials = (u) =>
  `${u?.firstName?.[0] || 'U'}${u?.lastName?.[0] || ''}`.toUpperCase();

const QUICK_REPLIES = [
  'Hi, is this equipment available?',
  'Where is pickup located?',
  'Can you offer delivery?'
];

const Messages = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const userId = user?._id || user?.id;

  const [contacts, setContacts] = useState([]);
  const [activeContactId, setActiveContactId] = useState(null);
  const [draftContact, setDraftContact] = useState(null);
  const [attachedEquipment, setAttachedEquipment] = useState(null);
  const [conversationSearch, setConversationSearch] = useState('');
  const [newMessageText, setNewMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // "+ New Chat" Modal state
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  const messagesContainerRef = useRef(null);
  const handledLocationStateRef = useRef(false);

  const markThreadAsRead = useCallback(async (otherUserId) => {
    if (!userId || !otherUserId) return;
    try {
      await axios.put(`/api/messages/read/${otherUserId}/${userId}`);
      window.dispatchEvent(new Event('messages-read'));
    } catch (err) {
      // Ignore transient errors
    }
  }, [userId]);

  const fetchInbox = useCallback(async (silent = false) => {
    if (!userId) {
      if (!silent) setLoading(false);
      return;
    }

    try {
      const res = await axios.get(`/api/messages/user/${userId}`);
      const allMessages = Array.isArray(res.data) ? res.data : [];

      const contactMap = {};
      allMessages.forEach((msg) => {
        const senderId = String(msg.sender?._id || msg.sender || '');
        const otherUser = senderId === String(userId) ? msg.recipient : msg.sender;
        if (!otherUser || !otherUser._id) return;

        const otherId = String(otherUser._id);
        const isAdminContact = otherUser.role === 'admin';
        if (!contactMap[otherId]) {
          contactMap[otherId] = {
            id: otherId,
            name: isAdminContact ? 'RentEdge' : getFullName(otherUser),
            username: otherUser.username || '',
            avatarUrl: otherUser.avatar || '',
            initials: getInitials(otherUser),
            isAdmin: isAdminContact,
            itemTitle: msg.equipment?.title || '',
            equipment: msg.equipment || null,
            lastMessage: msg.text || msg.content || '',
            lastTimestamp: new Date(msg.createdAt).getTime(),
            time: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            unreadCount: 0,
            messages: []
          };
        }

        const entry = contactMap[otherId];
        entry.messages.push(msg);
        entry.lastMessage = msg.text || msg.content || '';
        entry.lastTimestamp = new Date(msg.createdAt).getTime();
        entry.time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (msg.equipment?.title) {
          entry.itemTitle = msg.equipment.title;
          entry.equipment = msg.equipment;
        }
        if (senderId !== String(userId) && !msg.read) {
          entry.unreadCount += 1;
        }
      });

      const sortedContacts = Object.values(contactMap).sort((a, b) => b.lastTimestamp - a.lastTimestamp);
      setContacts(sortedContacts);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [userId]);

  // Handle navigation from "Message Owner" button on EquipmentDetail
  useEffect(() => {
    if (handledLocationStateRef.current) return;
    const incomingRecipient = location.state?.recipient;
    const incomingEquipment = location.state?.equipment || null;

    if (incomingRecipient && incomingRecipient._id && String(incomingRecipient._id) !== String(userId)) {
      handledLocationStateRef.current = true;
      const recipientId = String(incomingRecipient._id);
      setDraftContact({
        id: recipientId,
        name: getFullName(incomingRecipient),
        username: incomingRecipient.username || '',
        avatarUrl: incomingRecipient.avatar || '',
        initials: getInitials(incomingRecipient),
        itemTitle: incomingEquipment?.title || '',
        equipment: incomingEquipment,
        lastMessage: 'Start a conversation...',
        time: 'Now',
        unreadCount: 0,
        messages: []
      });
      setAttachedEquipment(incomingEquipment);
      setActiveContactId(recipientId);
    }
  }, [location.state, userId]);

  // Initial fetch + 3-second live polling
  useEffect(() => {
    fetchInbox(false);
    const interval = setInterval(() => fetchInbox(true), 3000);
    return () => clearInterval(interval);
  }, [fetchInbox]);

  // Combine persisted contacts with any unsent draft contact
  const combinedContacts = React.useMemo(() => {
    if (!draftContact) return contacts;
    const alreadyInList = contacts.some((c) => c.id === draftContact.id);
    if (alreadyInList) return contacts;
    return [draftContact, ...contacts];
  }, [contacts, draftContact]);

  const activeContact = combinedContacts.find((c) => c.id === activeContactId) || null;
  const chatMessages = activeContact?.messages || [];
  const totalUnreadMessages = contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  // Mark active conversation as read whenever unread messages appear
  useEffect(() => {
    if (activeContact && activeContact.unreadCount > 0) {
      markThreadAsRead(activeContact.id).then(() => {
        setContacts((prev) =>
          prev.map((c) =>
            c.id === activeContact.id
              ? {
                  ...c,
                  unreadCount: 0,
                  messages: c.messages.map((m) =>
                    String(m.sender?._id || m.sender) === activeContact.id ? { ...m, read: true } : m
                  )
                }
              : c
          )
        );
      });
    }
  }, [activeContact?.id, activeContact?.unreadCount, markThreadAsRead]);

  // Auto-scroll ONLY the inner chat box to newest message (never scrolls the browser window)
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [activeContactId, chatMessages.length]);

  // Lock background page scroll on mobile while full-screen chat is open & keep bottom aligned on keyboard resize
  useEffect(() => {
    if (!activeContactId) return;
    const isMobile = window.innerWidth < 768;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = 'hidden';
    }
    const handleViewportResize = () => {
      const container = messagesContainerRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    };
    window.visualViewport?.addEventListener('resize', handleViewportResize);
    return () => {
      if (isMobile) document.body.style.overflow = prevOverflow;
      window.visualViewport?.removeEventListener('resize', handleViewportResize);
    };
  }, [activeContactId]);

  // Search users inside "+ New Chat" modal (exact complete @username match)
  const cleanUserQuery = userSearchQuery.trim().toLowerCase().replace(/^@+/, '');
  const isValidUsernameQuery = /^[a-z0-9._]{3,20}$/.test(cleanUserQuery);
  useEffect(() => {
    if (!showNewChatModal) return;

    if (!isValidUsernameQuery) {
      setUserSearchResults([]);
      setSearchingUsers(false);
      return;
    }

    setSearchingUsers(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get('/api/users/search', {
          params: { q: cleanUserQuery, excludeUserId: userId }
        });
        setUserSearchResults(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        setUserSearchResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [showNewChatModal, cleanUserQuery, isValidUsernameQuery, userId]);

  const handleStartChatWithUser = (targetUser) => {
    const targetId = String(targetUser._id);
    const existing = contacts.find((c) => c.id === targetId);
    if (!existing) {
      setDraftContact({
        id: targetId,
        name: getFullName(targetUser),
        username: targetUser.username || '',
        avatarUrl: targetUser.avatar || '',
        initials: getInitials(targetUser),
        itemTitle: '',
        equipment: null,
        lastMessage: 'Start a conversation...',
        time: 'Now',
        unreadCount: 0,
        messages: []
      });
    } else {
      setDraftContact(null);
    }
    setAttachedEquipment(null);
    setActiveContactId(targetId);
    setShowNewChatModal(false);
    setUserSearchQuery('');
    setUserSearchResults([]);
  };

  const sendMessageText = async (textToSend) => {
    const cleanText = textToSend.trim();
    if (!cleanText || !activeContact || !userId || sending) return;

    setSending(true);
    setNewMessageText('');

    try {
      await axios.post('/api/messages', {
        sender: userId,
        recipient: activeContact.id,
        equipment: attachedEquipment?._id || activeContact.equipment?._id || undefined,
        text: cleanText
      });
      setDraftContact(null);
      await fetchInbox(true);
    } catch (err) {
      console.error('Error sending message:', err);
      setNewMessageText(cleanText);
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    sendMessageText(newMessageText);
  };

  const filteredContacts = combinedContacts.filter((c) => {
    if (!conversationSearch.trim()) return true;
    const q = conversationSearch.toLowerCase().replace(/^@+/, '');
    return (
      c.name.toLowerCase().includes(q) ||
      (c.username && c.username.toLowerCase().includes(q)) ||
      (c.itemTitle && c.itemTitle.toLowerCase().includes(q))
    );
  });

  const activeItemTitle = attachedEquipment?.title || activeContact?.itemTitle || '';

  return (
    <div className="w-full p-0 md:px-5 md:py-3">
      <div className="bg-white rounded-none md:rounded-3xl border-0 md:border md:border-gray-200 overflow-hidden md:shadow-sm flex flex-col md:flex-row h-[calc(100dvh-57px)] md:h-[calc(100dvh-88px)] md:min-h-[460px]">
        
        {/* Left Side: Contact List (hidden on mobile when a chat is open) */}
        <div
          className={`w-full md:w-[320px] lg:w-[360px] shrink-0 border-r-0 md:border-r border-gray-200 bg-gray-50/50 flex-col min-h-0 flex-1 md:flex-none ${
            activeContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          
          <div className="p-4 border-b border-gray-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-bold text-sm text-gray-900 truncate">Messages & Chats</h2>
                {totalUnreadMessages > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold shadow-2xs shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages} unread
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setUserSearchQuery('');
                  setUserSearchResults([]);
                  setShowNewChatModal(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-900 hover:bg-black text-white text-[11px] font-semibold rounded-xl shadow-2xs transition-all shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={conversationSearch}
                onChange={(e) => setConversationSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 bg-white text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-gray-900"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                <span>Loading conversations...</span>
              </div>
            ) : filteredContacts.length > 0 ? (
              filteredContacts.map((contact) => {
                const isSelected = activeContact?.id === contact.id;
                const hasUnread = contact.unreadCount > 0;
                return (
                  <div
                    key={contact.id}
                    onClick={() => {
                      setActiveContactId(contact.id);
                      if (contact.id !== draftContact?.id) {
                        setAttachedEquipment(null);
                      }
                    }}
                    className={`relative p-4 pl-5 cursor-pointer transition-all flex items-start gap-3 border-b border-gray-100 ${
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
                    <div className="relative shrink-0">
                      <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden ${
                        hasUnread ? 'bg-gray-900 ring-2 ring-red-500 ring-offset-1' : 'bg-gray-900'
                      }`}>
                        {contact.isAdmin ? (
                          <Zap className="w-4 h-4 fill-white text-white" />
                        ) : contact.avatarUrl ? (
                          <img src={contact.avatarUrl} alt={contact.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{contact.initials}</span>
                        )}
                      </div>
                      {hasUnread && (
                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-red-600 border-2 border-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h4 className={`text-xs truncate ${hasUnread ? 'font-extrabold text-gray-950' : 'font-bold text-gray-900'}`}>
                            {contact.name}
                          </h4>
                          {contact.isAdmin && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gray-900 text-white text-[9px] font-bold shrink-0">
                              <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                              Official
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] shrink-0 ${hasUnread ? 'text-red-600 font-bold' : 'text-gray-400'}`}>
                          {contact.time}
                        </span>
                      </div>
                      {contact.isAdmin ? (
                        <p className="text-[10px] text-emerald-700 font-semibold truncate">Official Announcements</p>
                      ) : contact.username ? (
                        <p className="text-[10px] text-indigo-600 font-semibold truncate">@{contact.username}</p>
                      ) : null}
                      {contact.itemTitle && (
                        <p className="text-[11px] text-gray-500 font-medium truncate mt-0.5">{contact.itemTitle}</p>
                      )}
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className={`text-[11px] truncate ${hasUnread ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                          {contact.lastMessage}
                        </p>
                        {hasUnread && (
                          <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                            {contact.unreadCount > 99 ? '99+' : contact.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center space-y-3 text-gray-400 my-auto">
                <MessageSquare className="w-8 h-8 mx-auto text-gray-300" />
                <p className="text-xs font-medium text-gray-500">No conversations yet</p>
                <p className="text-[11px] text-gray-400">
                  Start a direct chat by clicking <strong>New Chat</strong> or messaging an equipment owner.
                </p>
                <button
                  onClick={() => setShowNewChatModal(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Start a New Chat</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Chat Window (native full-screen 100dvh on mobile when a chat is open) */}
        <div
          className={`min-w-0 flex-col justify-between bg-white min-h-0 ${
            activeContact
              ? 'fixed inset-0 z-50 flex h-[100dvh] w-full md:static md:inset-auto md:z-auto md:h-auto md:flex-1'
              : 'hidden md:flex md:flex-1'
          }`}
        >
          
          {activeContact ? (
            <>
              {/* Chat Header */}
              <div className="px-3 py-2.5 md:p-4 border-b border-gray-200 flex items-center justify-between gap-2 bg-white shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveContactId(null);
                      setDraftContact(null);
                      setAttachedEquipment(null);
                    }}
                    aria-label="Back to conversations"
                    className="md:hidden p-2 -ml-1 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 shrink-0 transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  {activeContact.isAdmin ? (
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Zap className="w-4 h-4 fill-white text-white" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-xs text-gray-900 truncate">{activeContact.name}</h3>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-900 text-white text-[9px] font-bold">
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                            Official
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">Official Announcements · No-reply channel</p>
                      </div>
                    </div>
                  ) : (
                    <Link
                      to={`/user/${activeContact.id}`}
                      className="flex items-center gap-2.5 sm:gap-3 min-w-0 group"
                    >
                      <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 group-hover:ring-2 group-hover:ring-gray-900 group-hover:ring-offset-1 transition-all">
                        {activeContact.avatarUrl ? (
                          <img src={activeContact.avatarUrl} alt={activeContact.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{activeContact.initials}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-xs text-gray-900 truncate group-hover:underline">{activeContact.name}</h3>
                          {activeContact.username && (
                            <span className="text-[11px] text-indigo-600 font-semibold group-hover:underline">@{activeContact.username}</span>
                          )}
                        </div>
                        {activeItemTitle ? (
                          <p className="text-[11px] text-gray-500 font-medium truncate">Re: {activeItemTitle}</p>
                        ) : (
                          <p className="text-[11px] text-gray-400">View profile · Direct Message</p>
                        )}
                      </div>
                    </Link>
                  )}
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                  {activeContact.isAdmin ? (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      Announcements Only
                    </>
                  ) : (
                    'Escrow Protected Chat 🔒'
                  )}
                </span>
              </div>

              {/* Chat Messages */}
              <div
                ref={messagesContainerRef}
                className="flex-1 px-3 py-3 md:p-6 overflow-y-auto overscroll-contain space-y-2.5 md:space-y-3 bg-[#FAF9F6] min-h-0"
              >
                {chatMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 flex items-center justify-center text-gray-400 shadow-2xs">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-800">
                        Say hello to {activeContact.name}
                      </p>
                      {activeItemTitle && (
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Regarding <span className="font-semibold text-gray-700">{activeItemTitle}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-1 max-w-md">
                      {QUICK_REPLIES.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessageText(prompt)}
                          className="px-3 py-1.5 bg-white hover:bg-gray-900 hover:text-white text-gray-700 border border-gray-200 rounded-full text-[11px] font-medium transition-colors shadow-2xs"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  chatMessages.map((msg, idx) => {
                    const senderId = String(msg.sender?._id || msg.sender || '');
                    const isMe = senderId === String(userId);
                    return (
                      <div key={msg._id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-md px-3.5 py-2.5 rounded-2xl text-[13px] md:text-xs space-y-1 shadow-2xs ${
                            isMe
                              ? 'bg-gray-900 text-white rounded-br-none'
                              : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                          }`}
                        >
                          <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.text || msg.content}</p>
                          <div className="flex items-center justify-end gap-1 text-[9px] text-gray-400">
                            <span>
                              {msg.createdAt
                                ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : ''}
                            </span>
                            {isMe && (
                              msg.read ? (
                                <CheckCheck className="w-3.5 h-3.5 text-sky-400" title="Seen" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-gray-400" title="Sent" />
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message Input Bar (Disabled for Official Announcement-Only Admin Channel) */}
              {activeContact.isAdmin ? (
                <div className="px-3 py-3 md:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-gray-200 bg-gray-50 flex items-center justify-center gap-2 text-[11px] sm:text-xs text-gray-500 font-medium shrink-0 text-center">
                  <ShieldCheck className="w-4 h-4 text-gray-600 shrink-0" />
                  <span>This is an official RentEdge announcement channel. Replies are disabled.</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSendMessage}
                  className="px-3 py-2.5 md:p-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-gray-200 bg-white flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    placeholder={`Message ${activeContact.name}...`}
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    className="flex-1 min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-base md:text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newMessageText.trim() || sending}
                    className="p-2.5 bg-gray-900 hover:bg-black disabled:opacity-40 text-white rounded-xl shadow-md transition-all shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-[#FAF9F6]">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 shadow-inner">
                <MessageSquare className="w-6 h-6 text-gray-400" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">Select or start a conversation</h3>
              <p className="text-xs text-gray-500 max-w-sm">
                Click a conversation on the left to read and reply, or start a new chat by entering an exact @username.
              </p>
              <button
                onClick={() => {
                  setUserSearchQuery('');
                  setUserSearchResults([]);
                  setShowNewChatModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>New Chat</span>
              </button>
            </div>
          )}

        </div>

      </div>

      {/* NEW CHAT USER SEARCH MODAL */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Start New Conversation</h3>
                <p className="text-[11px] text-gray-500">Enter an exact @username to find a user</p>
              </div>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  placeholder="Enter complete @username (e.g. ali.raza)"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
              {!isValidUsernameQuery ? (
                <div className="p-8 text-center space-y-1.5">
                  <Search className="w-6 h-6 text-gray-300 mx-auto" />
                  <p className="text-xs font-medium text-gray-500">Enter a complete @username</p>
                  <p className="text-[11px] text-gray-400">
                    For privacy, an account only appears when you type its exact username (3–20 characters).
                  </p>
                </div>
              ) : searchingUsers ? (
                <div className="p-6 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Looking up @{cleanUserQuery}...</span>
                </div>
              ) : userSearchResults.length === 0 ? (
                <div className="p-6 text-center space-y-1">
                  <p className="text-xs font-medium text-gray-500">
                    No user found with username <span className="font-semibold text-gray-700">@{cleanUserQuery}</span>
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Make sure you typed the complete, exact username.
                  </p>
                </div>
              ) : (
                userSearchResults.map((u) => (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => handleStartChatWithUser(u)}
                    className="w-full text-left p-3.5 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                      {u.avatar ? (
                        <img src={u.avatar} alt={getFullName(u)} className="w-full h-full object-cover" />
                      ) : (
                        <span>{getInitials(u)}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-gray-900 truncate">{getFullName(u)}</p>
                      {u.username ? (
                        <p className="text-[11px] font-semibold text-indigo-600 truncate">@{u.username}</p>
                      ) : (
                        <p className="text-[11px] text-gray-400">RentEdge Member</p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Messages;
