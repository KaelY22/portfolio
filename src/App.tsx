import { useState } from 'react';
import Home from './pages/Home';
import Admin from './pages/Admin';

function isAdminRoute(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [admin] = useState(isAdminRoute);
  return admin ? <Admin /> : <Home />;
}
