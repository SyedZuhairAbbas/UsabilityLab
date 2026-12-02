import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import ThemeToggle from './components/ThemeToggle';
import AuthPage from './pages/AuthPage';
import StudiesPage from './pages/StudiesPage';
import StudyDetailPage from './pages/StudyDetailPage';
import SessionRunnerPage from './pages/SessionRunnerPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <div key={location.pathname} className="animate-page-enter min-h-screen">
      <Routes location={location}>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route
          path="/studies"
          element={
            <ProtectedRoute>
              <StudiesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/studies/:studyId"
          element={
            <ProtectedRoute>
              <StudyDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/studies" replace />} />
        <Route path="/run/:shareToken" element={<SessionRunnerPage/>} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <ThemeToggle />
            <AnimatedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}