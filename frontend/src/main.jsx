import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios';
{
  /* The following line can be included in your src/index.js or App.js file */
}
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import App from './App.jsx'

// Ensure all axios calls include credentials (cookies) for auth
axios.defaults.withCredentials = true;
// Attach Authorization header if cookie missing so backend can still auth
axios.interceptors.request.use((config)=>{
  if (!config.headers['Authorization']) {
    const t = localStorage.getItem('authToken');
    if (t) config.headers['Authorization'] = `Bearer ${t}`;
  }
  return config;
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
