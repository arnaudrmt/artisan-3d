// src/components/admin/AdminSidebar.jsx

import React from "react";
import "./AdminSidebar.css";

const AdminSidebar = ({ activeSection, onSectionChange }) => {
  return (
    <div className="admin-sidebar">
      <div className="top">
        <h3>Panneau d'admin</h3>
        <nav>
          <ul>
            <li
              className={activeSection === "dashboard" ? "active" : ""}
              onClick={() => onSectionChange("dashboard")}
            >
              Pages
            </li>
            <li
              className={activeSection === "scenes" ? "active" : ""}
              onClick={() => onSectionChange("scenes")}
            >
              Scènes
            </li>
            <li
              className={activeSection === "settings" ? "active" : ""}
              onClick={() => onSectionChange("settings")}
            >
              Réglages
            </li>
          </ul>
        </nav>
      </div>

      <div className="dark-mode">
        <span>Mode Sombre</span>
        <label className="switch">
          <input type="checkbox" />
          <span className="slider"></span>
        </label>
      </div>
    </div>
  );
};

export default AdminSidebar;
