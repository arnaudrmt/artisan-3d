// src/components/ModelManagerPage.jsx

import React, { useRef, useState, useEffect } from "react";

import useThreeSetup from "../hooks/three/useThreeSetup";
import useModelLoading from "../hooks/models/useModelLoading";
import useModelSelection from "../hooks/models/useModelSelection";
import useJoints from "../hooks/three/useJoints";
import useJointInteraction from "../hooks/three/useJointInteraction";
import useAnimationData from "../hooks/three/useAnimationData";
import useLights from "../hooks/three/useLights";

import LoadingOverlay from "./ui/LoadingOverlay";
import InfoDisplay from "./ui/InfoDisplay";
import JointDashboard from "./dashboards/JointDashboard";
import AnimationDashboard from "./dashboards/AnimationDashboard";
import LightDashboard from "./dashboards/LightDashboard";
import SceneControlsDashboard from "./dashboards/SceneControlsDashboard";
import ObjectTreeDashboard from "./dashboards/ObjectTreeDashboard";

import {
  IoIosSettings,
  IoMdShare,
  IoMdFlashlight,
  IoIosMove,
} from "react-icons/io";

import "./ModelManagerPage.css";

const ModelManagerPage = ({
  modelName,
  models,
  onSelectModel,
  hdriName,
  hdris,
  onSelectHDRI,
  sceneIdToLoad,
  onClearSceneIdToLoad,
}) => {
  const mountRef = useRef(null);

  const [sceneNameInput, setSceneNameInput] = useState("");
  const [currentSceneId, setCurrentSceneId] = useState(null);
  const [currentSceneData, setCurrentSceneData] = useState(null);

  const [isSceneLoading, setIsSceneLoading] = useState(false);
  const isAnimationDataLoaded = useRef(false);

  const [selectedMenu, setSelectedMenu] = useState("lights");

  const {
    scene,
    camera,
    renderer,
    controls,
    domElement,
    isThreeReady,
    isRecording,
    startRecording,
    stopRecording,
  } = useThreeSetup(mountRef, hdriName);

  const { isLoading, loadingProgress, currentModel } = useModelLoading({
    scene,
    camera,
    controls,
    modelName,
    isThreeReady,
    renderer,
  });

  const {
    selectionInfo,
    selectedObjectsRef,
    handleTreeSelection,
    selectionChangeCounter,
  } = useModelSelection({
    camera,
    scene,
    domElement,
    modelRef: currentModel,
  });

  const {
    joints,
    activeJoint,
    addJoint,
    removeJoint,
    addObjectToJoint,
    removeObjectFromJoint,
    updateJointProperty,
    updateJointRotation,
    applyJointsFromData,
  } = useJoints({ scene, currentModel });

  useJointInteraction({
    camera,
    scene,
    domElement,
    selectedObjectsRef,
    addJoint,
    modelRef: currentModel,
  });

  const {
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
    applyAnimationStatesFromData,
  } = useAnimationData({
    camera,
    controls,
    joints,
    updateJointRotation,
  });

  const {
    lights,
    addLight,
    removeLight,
    selectedLightIdForProperties,
    selectLightForProperties,
    clearSelectedLightForProperties,
    updateLightProperty,
    getLightById,
    applyLightsFromData,
  } = useLights({ scene });

  useEffect(() => {
    if (isThreeReady && scene && camera && controls && modelName === null) {
      if (sceneIdToLoad !== null && sceneIdToLoad !== -1) {
        console.log(
          `Scene load triggered for ID: ${sceneIdToLoad}. Three.js is ready.`
        );

        const fetchSceneData = async () => {
          setIsSceneLoading(true);

          try {
            const response = await fetch(
              `http://localhost:3001/api/scenes/${sceneIdToLoad}`
            );
            if (!response.ok) {
              const errorData = await response.json();
              console.error("Failed to load scene data", errorData.error);
              throw new Error(errorData.error || "Failed to load scene data");
            }
            const sceneData = await response.json();

            if (
              onSelectModel &&
              sceneData.modelName &&
              modelName !== sceneData.modelName
            ) {
              console.log(`Triggering model load for: ${sceneData.modelName}`);
              onSelectModel(sceneData.modelName);
            } else if (
              onSelectModel &&
              !sceneData.modelName &&
              modelName !== null
            ) {
              onSelectModel(models[0]);
            }

            if (
              onSelectHDRI &&
              sceneData.hdriName &&
              hdriName !== sceneData.hdriName
            ) {
              onSelectHDRI(sceneData.hdriName);
            } else if (
              onSelectHDRI &&
              !sceneData.hdriName &&
              hdriName !== null
            ) {
              onSelectHDRI(hdris[0]);
            }

            setCurrentSceneId(sceneData.id);
            setSceneNameInput(sceneData.name);
            setCurrentSceneData(sceneData);
          } catch (err) {
            console.error("Error loading scene (fetch failed):", err);
            if (onClearSceneIdToLoad) {
              onClearSceneIdToLoad();
            }
          } finally {
            setIsSceneLoading(false);
            if (onClearSceneIdToLoad) {
              onClearSceneIdToLoad();
            }
          }
        };

        fetchSceneData();
      }

      if (sceneIdToLoad == null && sceneIdToLoad !== -1 && !modelName) {
        onSelectModel(models[0]);
        isAnimationDataLoaded.current = true;
      }
    }
  }, [isThreeReady, modelName, hdriName]);

  useEffect(() => {
    if (
      !scene ||
      !camera ||
      !renderer ||
      !controls ||
      !isThreeReady ||
      currentSceneData === null ||
      !isThreeReady ||
      isLoading ||
      isAnimationDataLoaded.current === true
    ) {
      return;
    }

    if (applyJointsFromData) {
      console.log(`Applying ${currentSceneData.joints.length} joints...`);
      applyJointsFromData(currentSceneData.joints);
    } else {
      console.warn("applyJointsFromData not available.");
    }

    if (applyLightsFromData) {
      console.log(`Applying ${currentSceneData.lights.length} lights...`);
      applyLightsFromData(currentSceneData.lights);
    } else {
      console.warn("applyLightsFromData not available.");
    }

    if (currentSceneData.joints.length != 0 && joints.length === 0) {
      return;
    }

    if (applyAnimationStatesFromData) {
      console.log(
        `Applying ${currentSceneData.animationStates.length} animation states...`
      );
      applyAnimationStatesFromData(currentSceneData.animationStates);
      isAnimationDataLoaded.current = true;
    } else {
      console.warn("applyAnimationStatesFromData not available.");
    }
  }, [isLoading, joints]);

  return (
    <div className="body">
      <div className="scene" ref={mountRef} />

      <div className="sidebar">
        {!isLoading ? (
          <>
            <div className="object-list-dashboard">
              <ObjectTreeDashboard
                model={currentModel}
                onSelectObjectFromTree={handleTreeSelection}
                selectedObjectsRef={selectedObjectsRef}
                selectionChangeCounter={selectionChangeCounter}
              />
            </div>

            <div className="settings-menu">
              <div className="settings-icons">
                <button
                  className={`scene-settings ${
                    selectedMenu === "scene" && "settings-icons-active"
                  }`}
                  onClick={() => setSelectedMenu("scene")}
                >
                  <IoIosSettings />
                </button>
                <button
                  className={`lights ${
                    selectedMenu === "lights" && "settings-icons-active"
                  }`}
                  onClick={() => setSelectedMenu("lights")}
                >
                  <IoMdFlashlight />
                </button>
                <button
                  className={`joints ${
                    selectedMenu === "joints" && "settings-icons-active"
                  }`}
                  onClick={() => setSelectedMenu("joints")}
                >
                  <IoMdShare />
                </button>
                <button
                  className={`animations ${
                    selectedMenu === "animations" && "settings-icons-active"
                  }`}
                  onClick={() => setSelectedMenu("animations")}
                >
                  <IoIosMove />
                </button>
              </div>
              <div className="settings-panels">
                {selectedMenu === "scene" && (
                  <SceneControlsDashboard
                    models={models}
                    onSelectModel={onSelectModel}
                    currentModelName={modelName}
                    hdris={hdris}
                    onSelectHDRI={onSelectHDRI}
                    currentHDRI={hdriName}
                    currentSceneId={currentSceneId}
                    setCurrentSceneId={setCurrentSceneId}
                    sceneNameInput={sceneNameInput}
                    setSceneNameInput={setSceneNameInput}
                    lights={lights}
                    removeLight={removeLight}
                    joints={joints}
                    removeJoint={removeJoint}
                    capturedAnimationStates={capturedAnimationStates}
                    removeAnimationState={removeAnimationState}
                  />
                )}

                {selectedMenu === "joints" && (
                  <JointDashboard
                    joints={joints}
                    activeJoint={activeJoint}
                    removeJoint={removeJoint}
                    updateJointRotation={updateJointRotation}
                    addObjectToJoint={addObjectToJoint}
                    updateJointProperty={updateJointProperty}
                    removeObjectFromJoint={removeObjectFromJoint}
                    selectedObjectsRef={selectedObjectsRef}
                  />
                )}

                {selectedMenu === "animations" && (
                  <AnimationDashboard
                    capturedAnimationStates={capturedAnimationStates}
                    isPlaying={isPlaying}
                    captureAnimationState={captureAnimationState}
                    restoreAnimationState={restoreAnimationState}
                    updateCameraPoseInState={updateCameraPoseInState}
                    updateJointsInState={updateJointsInState}
                    updateFullState={updateFullState}
                    removeAnimationState={removeAnimationState}
                    updateAnimationStateProperty={updateAnimationStateProperty}
                    playAnimation={playAnimation}
                    stopAnimation={stopAnimation}
                    camera={camera}
                    controls={controls}
                    model={currentModel}
                  />
                )}

                {selectedMenu === "lights" && (
                  <LightDashboard
                    lights={lights}
                    addLight={addLight}
                    removeLight={removeLight}
                    selectedLightIdForProperties={selectedLightIdForProperties}
                    selectLightForProperties={selectLightForProperties}
                    clearSelectedLightForProperties={
                      clearSelectedLightForProperties
                    }
                    updateLightProperty={updateLightProperty}
                    getLightById={getLightById}
                  />
                )}
              </div>
              {/*
              <button onClick={startRecording} disabled={isRecording}>
                Start Recording
              </button>
              <button onClick={stopRecording} disabled={!isRecording}>
                Stop Recording
              </button>
              */}
            </div>
          </>
        ) : (
          <p className="loading-text">
            Veuillez attendre que le model charge...
          </p>
        )}
      </div>

      <LoadingOverlay isLoading={isLoading} progress={loadingProgress} />

      <InfoDisplay selectionInfo={selectionInfo} />
    </div>
  );
};

export default ModelManagerPage;
