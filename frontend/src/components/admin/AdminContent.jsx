// src/components/admin/AdminContent.jsx

import React from "react";
import SceneList from "./SceneList";
import "./AdminContent.css";

const AdminContent = ({ activeSection, onLoadScene }) => {
  let content = null;

  switch (activeSection) {
    case "dashboard":
      content = <h2>Dashboard Content (Coming Soon)</h2>;
      break;
    case "scenes":
      content = <SceneList onLoadScene={onLoadScene} />;
      break;
    case "settings":
      content = <h2>Settings Content (Coming Soon)</h2>;
      break;
    default:
      content = <h2>Welcome to Admin Panel</h2>;
  }

  return <div className="admin-content">{content}</div>;
};

export default AdminContent;
