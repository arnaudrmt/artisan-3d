// src/components/ui/LoadingOverlay.js

import React from "react";

const progressBarContainerStyle = {
  position: "absolute",
  bottom: "15px",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "300px",
  height: "25px",
  backgroundColor: "grey",
  borderRadius: "12.5px",
  overflow: "hidden",
  zIndex: 101,
  border: "1px solid rgba(0, 0, 0, 0.2)",
  boxShadow: "0 0px 15px rgba(0,0,0,0.2)",
  pointerEvents: "none",
};

const progressBarFillStyle = {
  width: "0%",
  height: "100%",
  backgroundColor: "white",
  transition: "width 0.1s ease-in-out",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "black",
  fontSize: "14px",
  fontWeight: "bold",
  textShadow: "1px 1px 2px rgba(0,0,0,0.3)",
};

const LoadingOverlay = ({ isLoading, progress }) => {
  if (!isLoading) return null;

  return (
    <div style={progressBarContainerStyle}>
      <div style={{ ...progressBarFillStyle, width: `${progress}%` }}>
        {`${Math.round(progress)}%`}
      </div>
    </div>
  );
};

export default LoadingOverlay;
