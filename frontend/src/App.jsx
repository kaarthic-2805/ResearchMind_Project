import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Library from './pages/Library';
import Dashboard from './pages/Dashboard';
import { Icon } from 'semantic-ui-react';

const NavbarWrapper = ({ children }) => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div>
      {token && (
        <div className="app-navbar">
          <div className="brand-title" onClick={() => navigate('/library')}>
            <div className="brand-icon">RM</div>
            <span className="gradient-text">ResearchMind</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#cbd5e1', fontWeight: 'bold' }}>
              <Icon name="user circle" /> {user?.name || 'User'}
            </span>
            <button className="ui red basic mini button" onClick={handleLogout}>
              <Icon name="sign-out" /> Logout
            </button>
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

// Protected route checker
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {
  return (
    <Router>
      <NavbarWrapper>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route
            path="/library"
            element={
              <ProtectedRoute>
                <Library />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/dashboard/:paperId"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          
          {/* Default fallback route */}
          <Route path="*" element={<Navigate to="/library" replace />} />
        </Routes>
      </NavbarWrapper>
    </Router>
  );
};

export default App;
