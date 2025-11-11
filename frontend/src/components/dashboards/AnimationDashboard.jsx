// src/components/dashboards/AnimationDashboard.jsx

import React, { useState, useCallback, useRef } from "react";
import "./AnimationDashboard.css";
import { IoIosArrowDown } from "react-icons/io";
import * as THREE from "three";
import useCollapseState from "../../hooks/ux/useCollapseState";

const AnimationDashboard = ({
  capturedAnimationStates,
  captureAnimationState,
  restoreAnimationState,
  updateCameraPoseInState,
  updateJointsInState,
  updateFullState,
  removeAnimationState,
  updateAnimationStateProperty,
  playAnimation,
  isPlaying,
  stopAnimation,
  camera,
  controls,
  model,
}) => {
  const { collapsedStateMap, toggleNodeCollapse } = useCollapseState();

  const [animationDuration, setAnimationDuration] = useState(2);
  const [animationDelay, setAnimationDelay] = useState(1);

  const resetCameraPosition = useCallback(() => {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = camera.fov * (Math.PI / 180);
    let cameraDistance = Math.abs(maxDim / 2 / Math.tan(fov / 2));
    cameraDistance *= 1.5;
    camera.position.copy(center);
    camera.position.z += cameraDistance;
    camera.position.y += size.y * 0.2;
    camera.far = center.distanceTo(camera.position) + maxDim * 12;
    camera.updateProjectionMatrix();
    if (controls && typeof controls.update === "function") {
      controls.update();
    }
  }, [camera, controls]);

  const handlePropertyChange = (state, property, value) => {
    if (updateAnimationStateProperty) {
      updateAnimationStateProperty(state.id, property, value);
    }
  };

  return (
    <div className="AnimationDashboard">
      <div className="animation-buttons">
        <button className="confirm-button" onClick={captureAnimationState}>
          Ajouter un point d'animation
        </button>

        <button
          className={isPlaying ? "danger-button" : "confirm-button"}
          onClick={(e) =>
            isPlaying
              ? stopAnimation()
              : playAnimation(animationDuration, animationDelay)
          }
        >
          {isPlaying ? "Arreter l'animation" : "Jouer l'animation"}
        </button>
        <button
          className="danger-button"
          onClick={(e) => {
            e.stopPropagation();
            resetCameraPosition();
          }}
        >
          Réinitialiser la position de la camera (0, 0, 0)
        </button>
      </div>

      <div className="config-list">
        {capturedAnimationStates.length > 0 ? (
          capturedAnimationStates.map((state, index) => (
            <div key={state.id} className="collapsible-section">
              <button
                className="collapser-button"
                onClick={() => toggleNodeCollapse(state.id)}
              >
                <div
                  className={`collapsing-icon-${collapsedStateMap[state.id]}`}
                >
                  <IoIosArrowDown />
                </div>
                {state.name}
              </button>

              {!(collapsedStateMap[state.id] ?? true) && (
                <>
                  <div className="config-item">
                    <span>Nom</span>
                    <input
                      className="menu-input"
                      type="text"
                      value={state.name}
                      onChange={(e) => {
                        handlePropertyChange(state, "name", e.target.value);
                      }}
                    />
                  </div>
                  <div className="config-item">
                    <button
                      className="confirm-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        restoreAnimationState(state);
                      }}
                    >
                      Aller à cette animation
                    </button>
                  </div>
                  <div className="config-item">
                    <button
                      className="warning-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateCameraPoseInState(state.id);
                        console.info("Position de la caméra mise à jour.");
                      }}
                    >
                      Enregistrer la position de la camera
                    </button>
                  </div>
                  <div className="config-item">
                    <button
                      className="warning-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateJointsInState(state.id);
                        console.info("Position des articulations mise à jour.");
                      }}
                    >
                      Enregistrer la position des articulations
                    </button>
                  </div>
                  <div className="config-item">
                    <button
                      className="warning-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateFullState(state.id);
                        console.info("Position de la scene mise à jour.");
                      }}
                    >
                      Enregistrer la position de la scene
                    </button>
                  </div>
                  <div className="config-item">
                    <button
                      className="danger-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeAnimationState(state.id);
                      }}
                    >
                      Supprimer le point d'animation
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        ) : (
          <p className="no-animations-text">
            Aucune animation dans cette scene.
          </p>
        )}
      </div>
    </div>
  );
};

export default AnimationDashboard;
