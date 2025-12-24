// main.tsx or index.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css'
import './styles/theme.css'
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter> {/* Poore App ko iske andar wrap karein */}
      <App />
    </BrowserRouter>
  </React.StrictMode>
);