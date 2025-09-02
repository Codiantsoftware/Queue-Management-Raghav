import React, { useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import BrandSelector from './components/BrandSelector';
import JobCreator from './components/JobCreator';
import JobList from './components/JobList';
import ConnectionStatus from './components/ConnectionStatus';
import NotificationCenter from './components/NotificationCenter';
import SSEClient from './services/sseClient';
import { store } from './store';
import './App.css';

function App() {
  const dispatch = useDispatch();
  const { currentBrand } = useSelector(state => state.brand);
  const sseClientRef = useRef(null);

  // Initialize SSE client
  useEffect(() => {
    if (!sseClientRef.current) {
      sseClientRef.current = new SSEClient(store);
    }

    // Connect to SSE for current brand
    sseClientRef.current.connect(currentBrand);

    // Cleanup on unmount
    return () => {
      if (sseClientRef.current) {
        sseClientRef.current.disconnect();
      }
    };
  }, [currentBrand]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">AI Job Queue System</h1>
          <div className="header-controls">
            <BrandSelector />
            <ConnectionStatus />
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="main-content">
          <div className="content-grid">
            <div className="sidebar">
              <JobCreator />
            </div>
            <div className="main-panel">
              <JobList />
            </div>
          </div>
        </div>
      </main>

      <NotificationCenter />
    </div>
  );
}

export default App;
