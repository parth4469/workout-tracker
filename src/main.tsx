import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initNativeAuthDeepLinkListener } from './services/auth/supabaseAuthProvider';
import './index.css';

initNativeAuthDeepLinkListener();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
