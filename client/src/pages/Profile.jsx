import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ProfileForm from '../components/ProfileForm.jsx';
import api, { getErrorMessage } from '../services/api.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (data) => {
    setMessage('');
    setError('');
    try {
      const res = await api.put('/users/me', data);
      setUser(res.data.user);
      setMessage('Profile saved. You will now get alerts that match it.');
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="card auth-card">
      <h2>Your profile</h2>
      <p className="muted">
        {user.name} · {user.email}
      </p>
      <p className="muted small">
        We use this to show and alert you about scholarships you are eligible for. Leave a field
        empty if you don't want to filter by it.
      </p>

      <ProfileForm
        initialProfile={user.profile}
        initialEmailAlerts={user.emailAlerts}
        onSubmit={handleSave}
        submitLabel="Save profile"
      />

      {message && <p className="alert alert-success">{message}</p>}
      {error && <p className="alert alert-error">{error}</p>}
    </div>
  );
}