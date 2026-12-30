import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import "./index.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/home.css";
import "./styles/navbar.css";
import "./styles/footer.css";
import "./styles/whatsapp.css";
import "./styles/product-card.css";
import "./styles/products.css";
import "./styles/product-detail.css";
import "./styles/contact.css";
import "./styles/about.css";
import "./styles/auth.css";
import "./styles/admin.css";
import "./styles/notfound.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Toaster position="top-right" />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);