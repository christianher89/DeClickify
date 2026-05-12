import React from "react";
import ReactDOM from "react-dom/client";
import "./style.css";
import logo from "@/assets/logo.svg";
import "./App.css";


// App.tsx has been inlined here since the popup is so simple
ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <img src={logo} className="logo" alt="DeClickify Logo"/>
        <h2>DeClickify</h2>
        Hover over headlines on supported news sites to see a clickbait analysis.
    </React.StrictMode>,
);
