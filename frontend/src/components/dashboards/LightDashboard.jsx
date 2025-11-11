// src/components/dashboards/LightDashboard.jsx

import React, { useState } from "react";
import "./LightDashboard.css";
import * as THREE from "three";
import { IoIosArrowDown } from "react-icons/io";
import useCollapseState from "../../hooks/ux/useCollapseState";

const lightTypes = [
  "DirectionalLight",
  "PointLight",
  "SpotLight",
  "AmbientLight",
  "HemisphereLight",
];

const LightDashboard = ({
  lights,
  addLight,
  removeLight,
  updateLightProperty,
}) => {
  const { collapsedStateMap, toggleNodeCollapse } = useCollapseState();

  const [selectedLightType, setSelectedLightType] = useState(lightTypes[0]);

  const [isLightMenuOpen, setIsLightMenuOpen] = useState(false);

  const handleAddLight = () => {
    if (selectedLightType && addLight) {
      addLight(selectedLightType);
    }
  };

  const handleRemoveLight = (lightToRemove) => {
    if (removeLight) {
      removeLight(lightToRemove);
    }
  };

  const handlePropertyChange = (light, property, value) => {
    if (updateLightProperty) {
      let finalValue = value;
      if (property === "angle") {
        finalValue = THREE.MathUtils.degToRad(value);
      } else if (
        property === "color" ||
        property === "skyColor" ||
        property === "groundColor"
      ) {
        finalValue = parseInt(value.replace("#", "0x"), 16);
      } else if (property !== "name") {
        finalValue = parseFloat(value);
      }

      updateLightProperty(light.uuid, property, finalValue);
    }
  };

  const handleResetPosition = (light) => {
    if (light && updateLightProperty && light.position) {
      updateLightProperty(light.uuid, "x", 0);
      updateLightProperty(light.uuid, "y", 0);
      updateLightProperty(light.uuid, "z", 0);
    }
  };

  const handleResetTargetPosition = (light) => {
    if (light && updateLightProperty && light.target && light.target.position) {
      updateLightProperty(light.uuid, "targetX", 0);
      updateLightProperty(light.uuid, "targetY", 0);
      updateLightProperty(light.uuid, "targetZ", 0);
    }
  };

  return (
    <div className="LightDashboard">
      <div className="selector-section">
        <div className="selector">
          <button
            className="selector-button"
            onClick={() => setIsLightMenuOpen(!isLightMenuOpen)}
          >
            {selectedLightType}
            <IoIosArrowDown />
          </button>
          {isLightMenuOpen && (
            <ul className="options-list">
              {lightTypes.map((type) => (
                <li
                  className="option"
                  onClick={() => {
                    setSelectedLightType(type);
                    setIsLightMenuOpen(false);
                  }}
                  key={type}
                  value={type}
                >
                  {type}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button className="execute-button" onClick={handleAddLight}>
          Ajouter la lumière
        </button>
      </div>

      <div className="config-list">
        {lights.length > 0 ? (
          lights.map((light) => (
            <div key={light.uuid} className="collapsible-section">
              <button
                className="collapser-button"
                onClick={() => toggleNodeCollapse(light.uuid)}
              >
                <div
                  className={`collapsing-icon-${collapsedStateMap[light.uuid]}`}
                >
                  <IoIosArrowDown />
                </div>
                {light.name}
              </button>
              {!(collapsedStateMap[light.uuid] ?? true) && (
                <>
                  <div className="config-item">
                    <span>Nom</span>
                    <input
                      className="menu-input"
                      type="text"
                      value={light.name}
                      onChange={(e) => {
                        handlePropertyChange(light, "name", e.target.value);
                      }}
                    />
                  </div>
                  {light.intensity !== undefined && (
                    <div className="config-item">
                      <span>Intensité</span>
                      <input
                        className="menu-input"
                        type="number"
                        value={light.intensity.toFixed(2)}
                        onChange={(e) =>
                          handlePropertyChange(
                            light,
                            "intensity",
                            parseFloat(e.target.value)
                          )
                        }
                        min="0"
                        max="15"
                        step="0.01"
                      />
                    </div>
                  )}
                  {light.color !== undefined && (
                    <div className="config-item">
                      <span>Couleur</span>
                      <input
                        className="menu-input"
                        type="color"
                        value={`#${light.color.getHexString()}`}
                        onChange={(e) =>
                          handlePropertyChange(light, "color", e.target.value)
                        }
                      />
                    </div>
                  )}
                  {light.position && (
                    <>
                      <div className="config-item">
                        <span>Position X</span>
                        <input
                          className="menu-input"
                          type="number"
                          value={light.position.x.toFixed(2)}
                          onChange={(e) =>
                            handlePropertyChange(
                              light,
                              "x",
                              parseFloat(e.target.value)
                            )
                          }
                          min="-20"
                          max="20"
                          step="0.01"
                        />
                      </div>
                      <div className="config-item">
                        <span>Position Y</span>
                        <input
                          className="menu-input"
                          type="number"
                          value={light.position.y.toFixed(2)}
                          onChange={(e) =>
                            handlePropertyChange(
                              light,
                              "y",
                              parseFloat(e.target.value)
                            )
                          }
                          min="-20"
                          max="20"
                          step="0.01"
                        />
                      </div>
                      <div className="config-item">
                        <span>Position Z</span>
                        <input
                          className="menu-input"
                          type="number"
                          value={light.position.z.toFixed(2)}
                          onChange={(e) =>
                            handlePropertyChange(
                              light,
                              "z",
                              parseFloat(e.target.value)
                            )
                          }
                          min="-20"
                          max="20"
                          step="0.01"
                        />
                      </div>
                      <button
                        onClick={handleResetPosition}
                        className="danger-button"
                      >
                        Réinitialiser la position (0,0,0)
                      </button>
                    </>
                  )}
                  {light.isSpotLight && (
                    <>
                      {light.distance !== undefined && (
                        <div className="config-item">
                          <span>Distance Spot</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.distance.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "distance",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max="50"
                            step="0.1"
                          />
                        </div>
                      )}
                      {light.decay !== undefined && (
                        <div className="config-item">
                          <span>Décroissance</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.decay.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "decay",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max="15"
                            step="0.01"
                          />
                        </div>
                      )}
                      {light.angle !== undefined && (
                        <div className="config-item">
                          <span>Angle</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={THREE.MathUtils.radToDeg(
                              lights.angle
                            ).toFixed(0)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "angle",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max={THREE.MathUtils.radToDeg(Math.PI / 2).toFixed(
                              0
                            )}
                            step="1"
                          />
                        </div>
                      )}
                      {light.penumbra !== undefined && (
                        <div className="config-item">
                          <span>Pénombre</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.penumbra.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "penumbra",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max="1"
                            step="0.01"
                          />
                        </div>
                      )}
                      {light.target && light.target.position && (
                        <>
                          <div className="config-item">
                            <span>Cible X</span>
                            <input
                              className="menu-input"
                              type="number"
                              value={light.target.position.x.toFixed(2)}
                              onChange={(e) =>
                                handlePropertyChange(
                                  light,
                                  "targetX",
                                  parseFloat(e.target.value)
                                )
                              }
                              min="-20"
                              max="20"
                              step="0.1"
                            />
                          </div>
                          <div className="config-item">
                            <span>Cible Y</span>
                            <input
                              className="menu-input"
                              type="number"
                              value={light.target.position.y.toFixed(2)}
                              onChange={(e) =>
                                handlePropertyChange(
                                  light,
                                  "targetY",
                                  parseFloat(e.target.value)
                                )
                              }
                              min="-20"
                              max="20"
                              step="0.1"
                            />
                          </div>
                          <div className="config-item">
                            <span>Cible Z</span>
                            <input
                              className="menu-input"
                              type="number"
                              value={light.target.position.z.toFixed(2)}
                              onChange={(e) =>
                                handlePropertyChange(
                                  light,
                                  "targetZ",
                                  parseFloat(e.target.value)
                                )
                              }
                              min="-20"
                              max="20"
                              step="0.1"
                            />
                          </div>
                        </>
                      )}
                      <button
                        onClick={handleResetTargetPosition}
                        className="danger-button"
                      >
                        Réinitialiser la cible (0,0,0)
                      </button>
                    </>
                  )}
                  {light.isPointLight && (
                    <>
                      {light.distance !== undefined && (
                        <div className="config-item">
                          <span>Distance</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.distance.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "distance",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max="50"
                            step="0.1"
                          />
                        </div>
                      )}
                      {light.decay !== undefined && (
                        <div className="config-item">
                          <span>Décroissance</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.decay.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "decay",
                                parseFloat(e.target.value)
                              )
                            }
                            min="0"
                            max="5"
                            step="0.01"
                          />
                        </div>
                      )}
                    </>
                  )}
                  {light.isDirectionalLight &&
                    light.target &&
                    light.target.position && (
                      <>
                        <div className="config-item">
                          <span>Cible X</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.target.position.x.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "targetX",
                                parseFloat(e.target.value)
                              )
                            }
                            min="-20"
                            max="20"
                            step="0.1"
                          />
                        </div>
                        <div className="config-item">
                          <span>Cible Y</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.target.position.y.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "targetY",
                                parseFloat(e.target.value)
                              )
                            }
                            min="-20"
                            max="20"
                            step="0.1"
                          />
                        </div>
                        <div className="config-item">
                          <span>Cible Z</span>
                          <input
                            className="menu-input"
                            type="number"
                            value={light.target.position.z.toFixed(2)}
                            onChange={(e) =>
                              handlePropertyChange(
                                light,
                                "targetZ",
                                parseFloat(e.target.value)
                              )
                            }
                            min="-20"
                            max="20"
                            step="0.1"
                          />
                        </div>
                        <button
                          onClick={handleResetTargetPosition}
                          className="danger-button"
                        >
                          Réinitialiser la cible (0,0,0)
                        </button>
                      </>
                    )}
                  {light.isHemisphereLight &&
                    light.groundColor !== undefined && (
                      <div className="config-item">
                        <span>Couleur du sol</span>
                        <input
                          className="menu-input"
                          type="color"
                          value={
                            light.groundColor instanceof THREE.Color
                              ? `#${light.groundColor.getHexString()}`
                              : "#ffffff"
                          }
                          onChange={(e) =>
                            handlePropertyChange(
                              light,
                              "groundColor",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    )}
                  <button
                    className="danger-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveLight(light);
                    }}
                  >
                    Supprimer la lumière
                  </button>
                </>
              )}
            </div>
          ))
        ) : (
          <p className="no-lights-text">Aucune lumière dans cette scene.</p>
        )}
      </div>
    </div>
  );
};

export default LightDashboard;
