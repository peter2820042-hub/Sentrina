import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';
import '../components/modals/SendNoticeModal.css';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { ProfileIcon, MenuIcon, NotificationIcon, ChatIcon } from '../assets/Icons';
import apiClient from '../apiClient';

const Header = ({ pageName, pageSubtitle, onLogout, user, onToggleSidebar }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationPage, setNotificationPage] = useState(1);
  const [notificationTotalPages, setNotificationTotalPages] = useState(1);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatConversations, setChatConversations] = useState([]);
  const [chatSearch, setChatSearch] = useState('');
  const [activeHomeownerId, setActiveHomeownerId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatActionMessageId, setChatActionMessageId] = useState(null);
  const [editingChatMessageId, setEditingChatMessageId] = useState(null);
  const [chatEditDraft, setChatEditDraft] = useState('');
  const [chatConfirmation, setChatConfirmation] = useState(null);
  const [chatError, setChatError] = useState('');
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);
  const activeHomeownerIdRef = useRef(activeHomeownerId);
  activeHomeownerIdRef.current = activeHomeownerId;

  const toggleProfileDropdown = () => {
    setIsProfileOpen(!isProfileOpen);
    setIsNotificationOpen(false);
  };

  const toggleNotificationDropdown = () => {
    setIsNotificationOpen(!isNotificationOpen);
    setIsProfileOpen(false);
    setIsChatOpen(false);
  };

  const toggleChat = () => {
    setIsChatOpen((open) => !open);
    setIsProfileOpen(false);
    setIsNotificationOpen(false);
  };

  const handleProfileClick = () => {
    navigate('/profile');
    setIsProfileOpen(false);
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
    setIsProfileOpen(false);
    setIsNotificationOpen(false);
  };

  const fetchNotifications = async () => {
    if (!user?.id || !user?.role) return;
    try {
      const params = new URLSearchParams();
      params.set('page', notificationPage);
      params.set('limit', '10');

      const res = await fetch(`/api/notifications/my-notifications?${params.toString()}`, {
        headers: {}
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data?.data) ? data.data : [];
        setNotifications(list);
        setUnreadCount(list.filter(n => (n.status || '').toLowerCase() === 'unread').length);
        setNotificationTotalPages(data?.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleNotificationClick = async (notification) => {
    if ((notification.status || '').toLowerCase() === 'unread') {
      try {
        const response = await fetch(`/api/notifications/${notification.id}/read`, {
          method: 'PUT',
          headers: {}
        });
        if (!response.ok) {
          throw new Error(`Failed to mark notification as read (${response.status})`);
        }
        setNotifications(prev => prev.map(n => (n.id === notification.id ? { ...n, status: 'read' } : n)));
        setUnreadCount(prev => Math.max(prev - 1, 0));
        window.dispatchEvent(new Event('notifications_updated'));
      } catch (err) {
        console.error('Error marking notification as read:', err);
      }
    }
    setIsNotificationOpen(false);
    setSelectedNotification(notification);
  };

  const getNotificationDestination = (notification) => {
    const role = user?.role;
    const type = (notification.type || '').toLowerCase();
    if (role === 'homeowner') {
      if (type.includes('bill') || type.includes('due') || type.includes('invoice')) {
        return { path: '/bills', label: 'Go to Bills & Pay' };
      } else if (type.includes('violation')) {
        return { path: '/violations', label: 'View Violations' };
      } else if (type.includes('payment')) {
        return { path: '/history', label: 'View Payment History' };
      }
    } else if (role === 'admin') {
      if (type.includes('bill')) {
        return { path: '/billing', label: 'View Billing' };
      } else if (type.includes('violation')) {
        return { path: '/violations', label: 'View Violations' };
      } else if (type.includes('payment')) {
        return { path: '/payments', label: 'View Payments' };
      }
    } else if (role === 'staff') {
      if (type.includes('bill')) {
        return { path: '/billing', label: 'View Billing' };
      } else if (type.includes('violation')) {
        return { path: '/violations', label: 'View Violations' };
      } else if (type.includes('payment')) {
        return { path: '/payments', label: 'View Payments' };
      }
    }
    return null;
  };

  const handleMarkAllRead = async () => {
    try {
      const response = await fetch('/api/notifications/mark-all-read', {
        method: 'PUT',
        headers: {}
      });
      if (!response.ok) {
        throw new Error(`Failed to mark notifications as read (${response.status})`);
      }
      setNotifications(prev => prev.map(n => ({ ...n, status: 'read' })));
      setUnreadCount(0);
      window.dispatchEvent(new Event('notifications_updated'));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const fetchChatConversations = async () => {
    try {
      const response = await apiClient.get('/api/chat/conversations');
      const list = Array.isArray(response?.data) ? response.data : [];
      setChatConversations(list);

      if (list.length > 0) {
        setActiveHomeownerId((current) => (
          current && list.some((item) => String(item.id) === String(current))
            ? current
            : list[0].id
        ));
      }
    } catch (error) {
      console.error('Error fetching chat conversations:', error);
    }
  };

  const fetchChatMessages = async (homeownerId) => {
    if (!homeownerId) return;
    setChatLoading(true);
    try {
      const response = await apiClient.get(`/api/chat/threads/${homeownerId}/messages`);
      setChatMessages(Array.isArray(response?.data) ? response.data : []);
      await apiClient.put(`/api/chat/threads/${homeownerId}/read`);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChatMessage = async (event) => {
    event.preventDefault();
    const body = chatDraft.trim();
    if (!body || !activeHomeownerId || chatSending) return;

    setChatSending(true);
    try {
      await apiClient.post(`/api/chat/threads/${activeHomeownerId}/messages`, { body });
      setChatDraft('');
      await fetchChatMessages(activeHomeownerId);
      await fetchChatConversations();
    } catch (error) {
      console.error('Error sending chat message:', error);
    } finally {
      setChatSending(false);
    }
  };

  const handleEditChatMessage = (message) => {
    setEditingChatMessageId(message.id);
    setChatEditDraft(message.body);
    setChatActionMessageId(null);
  };

  const handleSaveChatEdit = async (event, message) => {
    event.preventDefault();
    const body = chatEditDraft.trim();
    if (!body || !activeHomeownerId) return;

    try {
      setChatError('');
      const response = await apiClient.put(
        `/api/chat/threads/${activeHomeownerId}/messages/${message.id}`,
        { body }
      );
      setChatMessages((prev) => prev.map(
        (item) => String(item.id) === String(message.id) ? response.data : item
      ));
      setEditingChatMessageId(null);
      setChatEditDraft('');
    } catch (error) {
      console.error('Error editing chat message:', error);
      setChatError(error.message || 'Unable to edit this message.');
    }
  };

  const handleRemoveChatMessage = (message) => {
    if (!activeHomeownerId) return;
    setChatActionMessageId(null);
    setChatConfirmation({
      action: 'remove',
      message,
      homeownerId: activeHomeownerId,
      loading: false
    });
  };

  const handleUnsendChatMessage = (message) => {
    if (!activeHomeownerId) return;
    setChatActionMessageId(null);
    setChatConfirmation({
      action: 'unsend',
      message,
      homeownerId: activeHomeownerId,
      loading: false
    });
  };

  const confirmChatAction = async () => {
    if (!chatConfirmation || chatConfirmation.loading) return;
    const pending = chatConfirmation;
    setChatConfirmation({ ...pending, loading: true });

    try {
      setChatError('');
      if (pending.action === 'remove') {
        await apiClient.post(
          `/api/chat/threads/${pending.homeownerId}/messages/${pending.message.id}/remove`,
          {}
        );
        setChatMessages((prev) => prev.filter(
          (item) => String(item.id) !== String(pending.message.id)
        ));
      } else {
        const response = await apiClient.delete(
          `/api/chat/threads/${pending.homeownerId}/messages/${pending.message.id}`
        );
        setChatMessages((prev) => prev.map(
          (item) => String(item.id) === String(pending.message.id) ? response.data : item
        ));
        await fetchChatConversations();
      }
      setChatConfirmation(null);
    } catch (error) {
      console.error(`Error ${pending.action === 'remove' ? 'removing' : 'unsending'} chat message:`, error);
      setChatConfirmation({
        ...pending,
        loading: false,
        error: error.message || 'The chat action could not be completed.'
      });
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, notificationPage]);

  useEffect(() => {
    if (!isChatOpen) return;
    fetchChatConversations();
    const interval = setInterval(fetchChatConversations, 15000);
    return () => clearInterval(interval);
  }, [isChatOpen, user]);

  useEffect(() => {
    if (!isChatOpen || !activeHomeownerId) return;
    fetchChatMessages(activeHomeownerId);
    const interval = setInterval(() => fetchChatMessages(activeHomeownerId), 5000);
    return () => clearInterval(interval);
  }, [isChatOpen, activeHomeownerId]);

  useEffect(() => {
    if (!user?.id || !user?.role) return;

    let mounted = true;
    const socketRef = { current: null };

    import('socket.io-client')
      .then((module) => {
        if (!mounted) return;
        const socketIo = module.io || module.default || module;
        if (typeof socketIo !== 'function') return;

        const socket = socketIo('/', {
          transports: ['websocket', 'polling'],
        });
        socketRef.current = socket;

        const userType = user.role === 'homeowner' ? 'homeowner' : user.role === 'staff' ? 'staff' : 'admin';

        socket.on('connect', () => {
          socket.emit('join', { userId: user.id, userType });
        });

        socket.on('dashboard_update', () => {
          window.dispatchEvent(new Event('dashboard_update'));
        });

        socket.on('newNotification', (payload) => {
          if (!mounted) return;
          setNotifications(prev => {
            const exists = prev.some(n => n.id && n.id === payload.id);
            if (exists) return prev;
            const next = [payload, ...prev].slice(0, 10);
            setUnreadCount(next.filter(n => (n.status || '').toLowerCase() === 'unread').length);
            return next;
          });
        });

        socket.on('chat_message', (payload) => {
          if (!mounted) return;
          setChatConversations((prev) => prev.map((item) => (
            String(item.id) === String(payload.homeowner_id)
              ? { ...item, last_message: payload.body, last_message_at: payload.created_at }
              : item
          )));
          setChatMessages((prev) => (
            String(payload.homeowner_id) === String(activeHomeownerIdRef.current)
              ? (prev.some((message) => String(message.id) === String(payload.id)) ? prev : [...prev, payload])
              : prev
          ));
        });

        socket.on('chat_message_updated', (payload) => {
          if (!mounted) return;
          if (String(payload.homeowner_id) === String(activeHomeownerIdRef.current)) {
            setChatMessages((prev) => prev.map(
              (message) => String(message.id) === String(payload.id) ? payload : message
            ));
          }
        });

        socket.on('chat_message_unsent', (payload) => {
          if (!mounted) return;
          if (String(payload.homeowner_id) === String(activeHomeownerIdRef.current)) {
            setChatMessages((prev) => prev.map(
              (message) => String(message.id) === String(payload.id) ? payload : message
            ));
          }
        });

        socket.on('chat_message_removed', (payload) => {
          if (!mounted) return;
          if (String(payload.homeowner_id) === String(activeHomeownerIdRef.current)) {
            setChatMessages((prev) => prev.filter(
              (message) => String(message.id) !== String(payload.message_id)
            ));
          }
        });

        socket.on('chat_read_receipt', (payload) => {
          if (!mounted || String(payload.homeowner_id) !== String(activeHomeownerIdRef.current)) return;
          const messageIds = new Set((payload.message_ids || []).map(String));
          setChatMessages((prev) => prev.map((message) => (
            messageIds.has(String(message.id))
              ? { ...message, read_at: payload.read_at }
              : message
          )));
        });
      })
      .catch((err) => {
        console.warn('Socket.io connection bypassed or unavailable:', err);
      });

    return () => {
      mounted = false;
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'bill':
      case 'bill_update':
        return (
          <div className="notif-icon-circle bill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
        );
      case 'violation':
      case 'violation_update':
        return (
          <div className="notif-icon-circle violation">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
        );
      case 'payment':
        return (
          <div className="notif-icon-circle payment">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 21V4h6a5 5 0 0 1 0 10H7" />
              <line x1="5" y1="8" x2="16" y2="8" />
              <line x1="5" y1="12" x2="16" y2="12" />
            </svg>
          </div>
        );
      case 'announcement':
      case 'notice':
      default:
        return (
          <div className="notif-icon-circle notice">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
        );
    }
  };

  return (
    <>
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          {onToggleSidebar && (
            <button
              className="header-icon-btn sidebar-toggle-btn"
              onClick={onToggleSidebar}
              title="Toggle Sidebar"
              type="button"
            >
              <span className="icon-wrapper">
                <MenuIcon width={22} height={22} />
              </span>
            </button>
          )}
          {pageName && (
            <div className="header-title-group">
              <h1 className="page-name">{pageName}</h1>
              {pageSubtitle && <p className="page-subtitle">{pageSubtitle}</p>}
            </div>
          )}
        </div>
        <div className="header-icon-actions">
          <div className="chat-dropdown">
            <button
              className="header-icon-btn chat-toggle"
              onClick={toggleChat}
              title="Chat"
              aria-label="Open chat"
              aria-expanded={isChatOpen}
              aria-haspopup="true"
              type="button"
            >
              <span className="icon-wrapper">
                <ChatIcon width={22} height={22} />
              </span>
              {chatConversations.some((conversation) => (conversation.unread_count || 0) > 0) && (
                <span className="notification-badge chat-badge">!</span>
              )}
            </button>
            {isChatOpen && (
              <div className="chat-dropdown-menu open">
                <div className="chat-header">
                  <div>
                    <h3>{user?.role === 'homeowner' ? 'Support Chat' : 'Resident Chats'}</h3>
                    <p>{user?.role === 'homeowner' ? 'Admin and staff' : 'Homeowners'}</p>
                  </div>
                  <button
                    type="button"
                    className="chat-close-btn"
                    onClick={() => setIsChatOpen(false)}
                    aria-label="Close chat"
                  >
                    ×
                  </button>
                </div>
                <div className="chat-body">
                  {user?.role !== 'homeowner' && (
                    <div className="chat-conversation-list">
                      <input
                        className="chat-search"
                        type="search"
                        value={chatSearch}
                        onChange={(event) => setChatSearch(event.target.value)}
                        placeholder="Search homeowners..."
                        aria-label="Search homeowners"
                      />
                      {chatConversations
                        .filter((conversation) => {
                          const query = chatSearch.trim().toLowerCase();
                          if (!query) return true;
                          return [
                            conversation.full_name,
                            conversation.block,
                            conversation.lot_number
                          ].some((value) => String(value || '').toLowerCase().includes(query));
                        })
                        .map((conversation) => (
                        <button
                          type="button"
                          key={conversation.id}
                          className={`chat-conversation ${String(activeHomeownerId) === String(conversation.id) ? 'active' : ''}`}
                          onClick={() => setActiveHomeownerId(conversation.id)}
                        >
                          <div className="chat-avatar">
                            {(conversation.full_name || 'H').charAt(0).toUpperCase()}
                          </div>
                          <div className="chat-conversation-info">
                            <strong>{conversation.full_name || 'Homeowner'}</strong>
                            <span>
                              {conversation.block || conversation.lot_number
                                ? `Block ${conversation.block || '-'} · Lot ${conversation.lot_number || '-'}`
                                : 'Homeowner'}
                            </span>
                          </div>
                          {(conversation.unread_count || 0) > 0 && (
                            <span className="chat-unread">{conversation.unread_count}</span>
                          )}
                        </button>
                      ))}
                      {chatConversations.length > 0 && !chatConversations.some((conversation) => (
                        [
                          conversation.full_name,
                          conversation.block,
                          conversation.lot_number
                        ].some((value) => String(value || '').toLowerCase().includes(chatSearch.trim().toLowerCase()))
                      )) && (
                        <div className="chat-search-empty">No homeowners found.</div>
                      )}
                    </div>
                  )}
                  <div className="chat-thread">
                    {chatError && <div className="chat-error" role="alert">{chatError}</div>}
                    <div className="chat-messages">
                      {chatLoading && chatMessages.length === 0 ? (
                        <div className="chat-empty">Loading messages...</div>
                      ) : chatMessages.length === 0 ? (
                        <div className="chat-empty">
                          <strong>No messages yet</strong>
                          <p>Send a message to start the conversation.</p>
                        </div>
                      ) : (
                        chatMessages.map((message) => {
                          const isOwn = String(message.sender_id) === String(user?.id)
                            && String(message.sender_role) === String(user?.role);
                          return (
                            <div
                              key={message.id}
                              className={`chat-message ${isOwn ? 'own' : ''}`}
                            >
                              {String(editingChatMessageId) === String(message.id) ? (
                                <form
                                  className="chat-edit-form"
                                  onSubmit={(event) => handleSaveChatEdit(event, message)}
                                >
                                  <input
                                    value={chatEditDraft}
                                    onChange={(event) => setChatEditDraft(event.target.value)}
                                    maxLength={2000}
                                    aria-label="Edit message"
                                    autoFocus
                                  />
                                  <div className="chat-edit-actions">
                                    <button type="submit" disabled={!chatEditDraft.trim()}>
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingChatMessageId(null);
                                        setChatEditDraft('');
                                      }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                <>
                                  <div className={`chat-message-bubble ${message.unsent_at ? 'unsent' : ''}`}>
                                    {message.unsent_at
                                      ? (isOwn ? 'You unsent a message' : 'This message was unsent')
                                      : message.body}
                                  </div>
                                  <div className="chat-message-meta">
                                    <span>
                                      {message.created_at
                                        ? new Date(message.created_at).toLocaleTimeString('en-PH', {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                          })
                                        : ''}
                                    </span>
                                    {message.edited_at && !message.unsent_at && <span>(edited)</span>}
                                    {isOwn && !message.unsent_at && (
                                      <span className="chat-delivery-status">
                                        {message.read_at
                                          ? 'Seen'
                                          : message.delivered_at
                                            ? 'Delivered'
                                            : 'Sent'}
                                      </span>
                                    )}
                                    <div className="chat-message-actions">
                                      <button
                                        type="button"
                                        className="chat-message-actions-trigger"
                                        onClick={() => setChatActionMessageId(
                                          String(chatActionMessageId) === String(message.id) ? null : message.id
                                        )}
                                        aria-label="Message actions"
                                        aria-expanded={String(chatActionMessageId) === String(message.id)}
                                      >
                                        ···
                                      </button>
                                      {String(chatActionMessageId) === String(message.id) && (
                                        <div className="chat-message-actions-menu">
                                          {isOwn && !message.unsent_at && (
                                            <button type="button" onClick={() => handleEditChatMessage(message)}>
                                              Edit
                                            </button>
                                          )}
                                          <button type="button" onClick={() => handleRemoveChatMessage(message)}>
                                            Remove for me
                                          </button>
                                          {isOwn && !message.unsent_at && (
                                            <button
                                              type="button"
                                              className="unsend"
                                              onClick={() => handleUnsendChatMessage(message)}
                                            >
                                              Unsend for everyone
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                    <form className="chat-compose" onSubmit={handleSendChatMessage}>
                      <input
                        value={chatDraft}
                        onChange={(event) => setChatDraft(event.target.value)}
                        placeholder="Type a message..."
                        maxLength={2000}
                        disabled={!activeHomeownerId || chatSending}
                        aria-label="Chat message"
                      />
                      <button
                        type="submit"
                        disabled={!chatDraft.trim() || !activeHomeownerId || chatSending}
                        aria-label="Send message"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
            <ConfirmDialog
              show={Boolean(chatConfirmation)}
              title={chatConfirmation?.action === 'unsend' ? 'Unsend Message' : 'Remove Message'}
              message={chatConfirmation?.error || (chatConfirmation?.action === 'unsend'
                ? 'This message will be unsent for everyone. The chat will show that it was unsent.'
                : 'This message will be removed only from your chat.')}
              confirmText={chatConfirmation?.action === 'unsend' ? 'Unsend' : 'Remove'}
              cancelText="Cancel"
              confirmVariant="danger"
              loading={Boolean(chatConfirmation?.loading)}
              onConfirm={confirmChatAction}
              onCancel={() => {
                if (!chatConfirmation?.loading) setChatConfirmation(null);
              }}
            />
          </div>
          <div className="notification-dropdown" ref={notificationRef}>
            <button
              className="header-icon-btn notification-toggle"
              onClick={toggleNotificationDropdown}
              title="Notifications"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              aria-expanded={isNotificationOpen}
              aria-haspopup="true"
              type="button"
            >
              <span className="icon-wrapper">
                <NotificationIcon width={22} height={22} />
              </span>
              {unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            {isNotificationOpen && (
              <div className="notification-dropdown-menu open">
                <div className="notification-dropdown-header">
                  <div className="notification-heading">
                    <div className="notification-heading-title">
                      <h3>Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="notification-count">{unreadCount} new</span>
                      )}
                    </div>
                    <p>Updates and activity for your account</p>
                  </div>
                  {unreadCount > 0 && (
                    <button className="mark-all-read-btn" onClick={handleMarkAllRead} type="button">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="notification-dropdown-body">
                  {notifications.length === 0 ? (
                    <div className="notification-empty">
                      <div className="notification-empty-icon">
                        <NotificationIcon width={23} height={23} />
                      </div>
                      <strong>You're all caught up</strong>
                      <p>New updates will appear here.</p>
                    </div>
                  ) : (
                    <>
                      {notifications.map(notification => (
                        <button
                          key={notification.id}
                          className={`notification-item ${(notification.status || '').toLowerCase() === 'unread' ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(notification)}
                          type="button"
                        >
                          <div className="notification-icon">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="notification-content">
                            <div className="notification-title">{notification.title || 'Notification'}</div>
                            {notification.message && (
                              <div className="notification-message">{notification.message}</div>
                            )}
                            <div className="notification-time">
                              {formatDate(notification.created_at)} • {formatTime(notification.created_at)}
                            </div>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
                {notificationTotalPages > 1 && notifications.length > 0 && (
                  <div className="notification-dropdown-pagination">
                    <button
                      className="notification-page-btn"
                      onClick={() => setNotificationPage(1)}
                      disabled={notificationPage === 1}
                      aria-label="First page"
                      type="button"
                    >
                      «
                    </button>
                    <button
                      className="notification-page-btn"
                      onClick={() => setNotificationPage(p => p - 1)}
                      disabled={notificationPage === 1}
                      aria-label="Previous page"
                      type="button"
                    >
                      ‹
                    </button>
                    <span className="notification-page-info">Page {notificationPage} of {notificationTotalPages}</span>
                    <button
                      className="notification-page-btn"
                      onClick={() => setNotificationPage(p => p + 1)}
                      disabled={notificationPage === notificationTotalPages}
                      aria-label="Next page"
                      type="button"
                    >
                      ›
                    </button>
                    <button
                      className="notification-page-btn"
                      onClick={() => setNotificationPage(notificationTotalPages)}
                      disabled={notificationPage === notificationTotalPages}
                      aria-label="Last page"
                      type="button"
                    >
                      »
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="profile-dropdown" ref={dropdownRef}>
             <button
              className="header-icon-btn profile-toggle"
              onClick={toggleProfileDropdown}
              title="Profile"
              type="button"
            >
                <span className="icon-wrapper">
                  {(() => {
                    const storedImage = localStorage.getItem('userProfileImage');
                    return storedImage ? (
                      <img src={storedImage} alt="Profile" className="header-profile-img" />
                    ) : (
                      <ProfileIcon width={22} height={22} />
                    );
                  })()}
                </span>
            </button>
              {isProfileOpen && (
                <div className="profile-dropdown-menu open">
                  <button onClick={handleProfileClick}>Profile</button>
                  <button onClick={handleLogout}>Logout</button>
                </div>
              )}
          </div>
        </div>
      </div>
    </header>
    {selectedNotification && (() => {
      const destination = getNotificationDestination(selectedNotification);

      return (
        <div className="sn-modal-overlay" onClick={() => setSelectedNotification(null)}>
          <div
            className="sn-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-modal-title"
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: '540px' }}
          >
            <div className="sn-modal-header notification-modal-header" style={{ borderBottom: 'none', background: '#FFFFFF' }}>
              <h2 className="sn-modal-title" id="notification-modal-title">
                {selectedNotification.title || 'Notification'}
              </h2>
              <p className="sn-modal-subtitle">
                {selectedNotification.created_at
                  ? `${formatDate(selectedNotification.created_at)} at ${formatTime(selectedNotification.created_at)}`
                  : 'Recent notification'}
              </p>
              <button
                type="button"
                className="sn-close-btn"
                onClick={() => setSelectedNotification(null)}
                aria-label="Close notification"
              >
                ✕
              </button>
            </div>
            <div className="sn-modal-form" style={{ borderTop: 'none', borderBottom: 'none' }}>
              <div style={{
                background: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '18px 20px',
                fontSize: '14px',
                color: '#1E293B',
                lineHeight: '1.65',
                whiteSpace: 'pre-wrap',
                boxShadow: 'none'
              }}>
                {selectedNotification.message || 'No additional details.'}
              </div>
            </div>
            <div className="sn-modal-footer notification-modal-footer">
              {destination && (
                <button
                  type="button"
                  className="sn-btn-submit"
                  onClick={() => {
                    setSelectedNotification(null);
                    navigate(destination.path);
                  }}
                >
                  {destination.label}
                </button>
              )}
            </div>
          </div>
        </div>
      );
    })()}
    </>
  );
};

export default Header;
