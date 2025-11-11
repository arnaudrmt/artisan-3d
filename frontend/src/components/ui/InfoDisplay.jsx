// src/components/ui/InfoDisplay.jsx

import React from "react";

const infoContainerStyle = {
  position: "absolute",
  bottom: "20px",
  left: "50%",
  transform: "translateX(-50%)",
  textAlign: "center",
  zIndex: 100,
  pointerEvents: "none",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const textStyle = {
  backgroundColor: "rgba(0, 0, 0, 0.6)",
  color: "white",
  padding: "5px 10px",
  borderRadius: "5px",
  fontSize: "16px",
  margin: "2px 0",
  display: "inline-block",
};

const InfoDisplay = ({ selectionInfo }) => {
  const showContainer = selectionInfo;

  if (!showContainer) return null;

  return (
    <div style={infoContainerStyle}>
      {selectionInfo && <div style={textStyle}>{selectionInfo}</div>}
    </div>
  );
};

export default InfoDisplay;
