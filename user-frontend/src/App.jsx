import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));

  // A custom wrapper to protect the Dashboard route
  const ProtectedRoute = ({ children }) => {
    if (!token) {
      return <Navigate to="/login" replace />;
    }
    return children;
  };

  return (
    <BrowserRouter>
      <div className="bg-gray-50 min-h-screen">
        
        {/* Navbar: Only shows on public routes */}
        {!token && (
          <nav className="bg-white shadow-sm border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16">
                <div className="flex items-center">
                  <h1 className="text-2xl font-bold text-indigo-600 tracking-tight">
                    UserApp
                  </h1>
                </div>
                <div className="flex items-center space-x-4">
                  {/* Notice we are using <Link> instead of <button> now! */}
                  <Link to="/login" className="text-gray-500 hover:text-gray-900 px-3 py-2 rounded-md text-sm transition-colors">
                    Sign in
                  </Link>
                  <Link to="/register" className="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-md text-sm font-medium shadow-sm transition-colors">
                    Create account
                  </Link>
                </div>
              </div>
            </div>
          </nav>
        )}

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* This is where React Router swaps out the pages */}
          <Routes>
            <Route path="/" element={<Navigate to="/login" />} />
            
            <Route path="/login" element={
              token ? <Navigate to="/dashboard" /> : <Login setToken={setToken} />
            } />
            
            <Route path="/register" element={
              token ? <Navigate to="/dashboard" /> : <Register />
            } />
            
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard setToken={setToken} />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;