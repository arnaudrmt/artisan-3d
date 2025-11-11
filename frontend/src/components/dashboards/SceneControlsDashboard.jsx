// src/components/dashboards/SceneControlsDashboard.jsx

import React, { useState, useCallback } from "react";
import "./SceneControlsDashboard.css";
import { IoIosArrowDown, IoIosWarning } from "react-icons/io";
import useRadioState from "../../hooks/ux/useRadioState";

const SceneControlsDashboard = ({
  models,
  onSelectModel,
  currentModelName,
  hdris,
  onSelectHDRI,
  currentHDRI,
  currentSceneId,
  setCurrentSceneId,
  sceneNameInput,
  setSceneNameInput,
  joints,
  removeJoint,
  lights,
  removeLight,
  capturedAnimationStates,
  removeAnimationState,
}) => {
  const { selectedRadioMap, toggleNodeRadio } = useRadioState();
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isHdriMenuOpen, setIsHdriMenuOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState(
    currentModelName || models[0]
  );
  const [selectedHdri, setSelectedHdri] = useState(currentHDRI || hdris[0]);

  const handleChangeModel = (selectedModel) => {
    if (selectedModel === currentModelName) {
      console.log("Le modèle est déjà sélectionné.");
      return;
    }

    if (joints.length > 0) {
      joints.forEach((joint) => {
        removeJoint(joint.id);
      });
    }

    if (!selectedRadioMap["animations"]) {
      capturedAnimationStates.forEach((state) =>
        removeAnimationState(state.id)
      );
    }

    if (!selectedRadioMap["lights"]) {
      lights.forEach((light) => removeLight(light));
    }

    onSelectModel(selectedModel);
  };

  const handleSaveOrUpdateScene = useCallback(
    async (type) => {
      if (!sceneNameInput.trim()) {
        alert("Please enter a name for the scene.");
        return;
      }

      const sceneData = {
        sceneId: currentSceneId,
        sceneName: sceneNameInput.trim(),
        modelName: currentModelName || null,
        hdriName: currentHDRI || null,
        lights: lights.map((light) => {
          const serializedLight = {
            uuid: light.uuid,
            name: light.name || light.uuid,
            type: light.type,
            color: light.color ? light.color.getHex() : null,
            intensity: light.intensity,
            position: light.position
              ? {
                  x: light.position.x,
                  y: light.position.y,
                  z: light.position.z,
                }
              : null,
            distance:
              light.isPointLight || light.isSpotLight ? light.distance : null,
            decay: light.isPointLight || light.isSpotLight ? light.decay : null,
            angle: light.isSpotLight ? light.angle : null,
            penumbra: light.isSpotLight ? light.penumbra : null,
            skyColor: light.isHemisphereLight ? light.color.getHex() : null,
            groundColor: light.isHemisphereLight
              ? light.groundColor.getHex()
              : null,
            target:
              (light.isDirectionalLight || light.isSpotLight) &&
              light.target &&
              light.target.position
                ? {
                    position: {
                      x: light.target.position.x,
                      y: light.target.position.y,
                      z: light.target.position.z,
                    },
                  }
                : null,
          };
          return serializedLight;
        }),
        joints: joints.map((joint) => ({
          id: joint.id,
          name: joint.name,
          position_x: joint.position.x,
          position_y: joint.position.y,
          position_z: joint.position.z,
          rotation_x: joint.rotation.x,
          rotation_y: joint.rotation.y,
          rotation_z: joint.rotation.z,
          rotation_order: joint.rotation.order || "XYZ",
          linkedObjectsData: joint.linkedObjectsData.map((linkedObj) => {
            return {
              name: linkedObj.name,
              initialLocalPosition: {
                x: linkedObj.initialLocalPosition.x,
                y: linkedObj.initialLocalPosition.y,
                z: linkedObj.initialLocalPosition.z,
              },
              initialLocalQuaternion: {
                _x: linkedObj.initialLocalQuaternion._x,
                _y: linkedObj.initialLocalQuaternion._y,
                _z: linkedObj.initialLocalQuaternion._z,
                _w: linkedObj.initialLocalQuaternion._w,
              },
              initialLocalScale: {
                x: linkedObj.initialLocalScale.x,
                y: linkedObj.initialLocalScale.y,
                z: linkedObj.initialLocalScale.z,
              },
            };
          }),
        })),
        animationStates: capturedAnimationStates,
      };

      const method = type === "update" ? "PUT" : "POST";
      const url =
        type === "update"
          ? `http://localhost:3001/api/scenes/${currentSceneId}`
          : "http://localhost:3001/api/scenes";

      console.log(`Sending ${method} request to ${url}`);

      try {
        const response = await fetch(url, {
          method: method,
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(sceneData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error("Server error:", response.status, errorData);
        } else {
          const successData = await response.json();

          if (type !== "update") {
            if (successData.sceneId) {
              setCurrentSceneId(successData.sceneId);
              console.info(
                `Scene "${sceneNameInput.trim()}" saved successfully with ID ${
                  successData.sceneId
                }!`
              );
            } else {
              console.error(
                "Save success, but no sceneId returned by backend."
              );
            }
          } else {
            console.info(
              `Scene "${sceneNameInput.trim()}" (ID: ${currentSceneId}) updated successfully!`
            );
          }
        }
      } catch (error) {
        console.error(
          `Network or other error while ${
            type === "updating" ? "updating" : "saving"
          }:`,
          error
        );
      }
    },
    [
      currentSceneId,
      sceneNameInput,
      currentModelName,
      currentHDRI,
      lights,
      joints,
      capturedAnimationStates,
    ]
  );

  return (
    <div className="SceneControlsDashboard">
      <div className="selector-section">
        <div className="selector">
          <button
            className="selector-button"
            onClick={() => {
              setIsModelMenuOpen(!isModelMenuOpen);
              setIsHdriMenuOpen(false);
            }}
          >
            {selectedModel.split("/")[selectedModel.split("/").length - 1] ||
              "Aucun"}
            <IoIosArrowDown />
          </button>
          {isModelMenuOpen && (
            <ul className="options-list">
              {models.map((model) => (
                <li
                  className="option"
                  onClick={() => {
                    setSelectedModel(model);
                    setIsModelMenuOpen(false);
                  }}
                  key={model}
                >
                  {model.split("/")[model.split("/").length - 1]}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          className="execute-button"
          onClick={() => handleChangeModel(selectedModel)}
        >
          Changer de model
        </button>
        {joints.length > 0 && (
          <div className="warning-section">
            <IoIosWarning />
            <p>
              Lors du changement de model les articulations seront toutes
              supprimées, sans possibilité de retour en arrière.
            </p>
          </div>
        )}
        {(lights.length > 0 || capturedAnimationStates.length > 0) && (
          <>
            <div className="radio-section">
              <div className="radio-text">
                <IoIosWarning />
                <p>
                  Choisissez ce que vous voulez garder en changeant de model.
                  Garder certains élément pourrait causer des problèmes
                  inatendus.
                </p>
              </div>
              <div className="radio-button-list">
                <button
                  className={`radio-button radio-button-${
                    selectedRadioMap["animations"]
                  } ${
                    capturedAnimationStates.length === 0 &&
                    " radio-button-unselectable"
                  }`}
                  onClick={() =>
                    capturedAnimationStates.length > 0 &&
                    toggleNodeRadio("animations")
                  }
                >
                  Animations
                </button>
                <button
                  className={`radio-button radio-button-${
                    selectedRadioMap["lights"]
                  } ${lights.length === 0 && " radio-button-unselectable"}`}
                  onClick={() => lights.length > 0 && toggleNodeRadio("lights")}
                >
                  Lumières
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="selector-section">
        <div className="selector">
          <button
            className="selector-button"
            onClick={() => {
              setIsHdriMenuOpen(!isHdriMenuOpen);
              setIsModelMenuOpen(false);
            }}
          >
            {selectedHdri || "Aucun"}
            <IoIosArrowDown />
          </button>
          {isHdriMenuOpen && (
            <ul className="options-list">
              {hdris.map((hdri) => (
                <li
                  className="option"
                  onClick={() => {
                    setSelectedHdri(hdri);
                    setIsHdriMenuOpen(false);
                  }}
                  key={hdri}
                >
                  {hdri}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          className="execute-button"
          onClick={() => onSelectHDRI(selectedHdri)}
        >
          Changer de HDRI
        </button>
      </div>

      <div className="config-list">
        <div className="config-item">
          <span>Nom de la scene</span>
          <input
            className="menu-input"
            type="text"
            value={sceneNameInput || ""}
            onChange={(e) => setSceneNameInput(e.target.value)}
          />
        </div>
      </div>
      <div className="config-item">
        <button
          onClick={() => {
            currentSceneId
              ? handleSaveOrUpdateScene("update")
              : handleSaveOrUpdateScene("create");
          }}
          className="confirm-button"
        >
          {currentSceneId ? "Mettre á jour la scene" : "Enregistrer la scene"}
        </button>
      </div>
      {currentSceneId && (
        <div className="config-item">
          <button
            onClick={() => {
              handleSaveOrUpdateScene("create");
            }}
            className="confirm-button"
          >
            Enregistrer une nouvelle scene
          </button>
        </div>
      )}
    </div>
  );
};

export default SceneControlsDashboard;
