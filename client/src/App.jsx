import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './context/AuthContext.jsx';
import { PageLoader } from './components/ui/States.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';

function FullPageLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-50">
      <PageLoader label="Loading your workspace" />
    </div>
  );
}

/** Keeps signed-in users out of the login and register screens. */
function RedirectIfAuthed({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (isAuthenticated) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route
        path="/login"
        element={
          <RedirectIfAuthed>
            <Login />
          </RedirectIfAuthed>
        }
      />
      <Route
        path="/register"
        element={
          <RedirectIfAuthed>
            <Register />
          </RedirectIfAuthed>
        }
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
