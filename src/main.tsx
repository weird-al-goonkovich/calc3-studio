import React from 'react';
import ReactDOM from 'react-dom/client';
import * as THREE from 'three';
import App from './App';
import './index.css';

// Use standard mathematical right-handed coordinates with Z pointing up globally
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
