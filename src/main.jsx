import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ClientView from './ClientView.jsx';
import { parseShareUrl } from './shareUtils.js';
import './index.css';

const shared = parseShareUrl();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {shared && shared.isClient ? (
      <ClientView pets={shared.pets} waiveVisitFee={shared.waiveVisitFee} compareServices={shared.compareServices} />
    ) : (
      <App initialEstimate={shared} />
    )}
  </React.StrictMode>,
);
