import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = () =>
    api
      .get('/notifications')
      .then((res) => {
        setItems(res.data.notifications);
        setUnread(res.data.unread);
      })
      .catch(() => {});

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  // Close the dropdown when clicking elsewhere
  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) {
      await api.post(`/notifications/${n._id}/read`).catch(() => {});
      load();
    }
    if (n.scholarship) navigate(`/scholarships/${n.scholarship}`);
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    load();
  };

  return (
    <div className="bell-wrap" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        🔔
        {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="dropdown">
          <div className="dropdown-head">
            <span>Notifications</span>
            {unread > 0 && (
              <button className="link-btn small" onClick={readAll}>Mark all read</button>
            )}
          </div>
          <div className="dropdown-list">
            {items.length === 0 && <p className="muted small center">Nothing yet. New scholarships and reminders show up here.</p>}
            {items.map((n) => (
              <button key={n._id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                <div className="notif-title">{n.title}</div>
                <div className="muted small">{n.message}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}