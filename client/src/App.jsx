import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Browse from './pages/Browse.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import ScholarshipDetail from './pages/ScholarshipDetail.jsx';
import Applications from './pages/Applications.jsx';
import Sources from './pages/Sources.jsx';
import AdminReview from './pages/AdminReview.jsx';
import { useAuth } from './context/AuthContext.jsx';

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  const { user } = useAuth();

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={guard(<Profile />)} />
          <Route path="/onboarding" element={guard(<Onboarding />)} />
          <Route path="/dashboard" element={guard(<Dashboard />)} />
          <Route path="/browse" element={guard(<Browse />)} />
          <Route path="/calendar" element={guard(<CalendarPage />)} />
          <Route path="/scholarships/:id" element={guard(<ScholarshipDetail />)} />
          <Route path="/applications" element={guard(<Applications />)} />
          <Route path="/sources" element={guard(<Sources />)} />
          <Route path="/admin" element={guard(<AdminReview />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {user && <ChatWidget />}
    </>
  );
}