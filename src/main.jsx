import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { muatData } from './muatData.js';
import './styles.css';

createRoot(document.getElementById('root')).render(<App muatData={muatData} />);
