import './config'; // sets axios.defaults.baseURL from REACT_APP_API_URL (must run first)
import React, { StrictMode } from "react";
import ReactDom from 'react-dom/client';
import App from "./App";
import { AuthProvider } from "./context/AuthProvider";
const root = ReactDom.createRoot(document.getElementById('root'));

root.render(<StrictMode><App/></StrictMode>);