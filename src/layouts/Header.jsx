import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';
import '../components/modals/SendNoticeModal.css';
import { ProfileIcon, MenuIcon, NotificationIcon } from '../assets/Icons';

const Header = ({ pageName, pageSubtitle, onLogout, user, onToggleSidebar }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationPage, setNotificationPage] = useState(1);
  const [notificationTotalPages, setNotificationTotalPages] = useState(1);
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);

  const toggleProfileDropdown = () => {
    setIsProfileOpen(!isProfileOpen);
    setIsNotificationOpen(false);
  };

  const toggleNotificationDropdown = () => {
    setIsNotificationOpen(!isNotificationOpen);
    setIsProfileOpen(false);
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

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, notificationPage]);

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
            <div className="sn-modal-header" style={{ borderBottom: 'none', background: '#FFFFFF' }}>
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
            {destination && (
              <div className="sn-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', borderTop: 'none', background: '#FFFFFF' }}>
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
              </div>
            )}
          </div>
        </div>
      );
    })()}
    </>
  );
};

export default Header;
