// src/hooks/three/useJointInteraction.jsx

import { useEffect, useRef } from "react";
import * as THREE from "three";

const useJointInteraction = ({
  camera,
  scene,
  domElement,
  selectedObjectsRef,
  addJoint,
  modelRef,
}) => {
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  const updateMouseNDC = (event) => {
    if (!domElement) return false;
    const rect = domElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    mouseRef.current.x = (x / rect.width) * 2 - 1;
    mouseRef.current.y = -(y / rect.height) * 2 + 1;
    return true;
  };

  const handleContextMenu = (event) => {
    event.preventDefault();

    if (!event.ctrlKey) {
      return;
    }

    if (!camera || !scene || !domElement || !modelRef || !modelRef.isObject3D) {
      console.error(
        "handleContextMenu: Essential Three.js objects or valid modelRef are missing."
      );
      return;
    }

    if (!updateMouseNDC(event)) {
      console.error("handleContextMenu: Failed to update mouse coordinates.");
      return;
    }

    raycasterRef.current.setFromCamera(mouseRef.current, camera);

    const intersects = raycasterRef.current.intersectObject(modelRef, true);

    if (intersects.length > 0) {
      const intersectionPoint = intersects[0].point;
      const selectedObjects = selectedObjectsRef.current;

      if (selectedObjects && selectedObjects.length > 0) {
        addJoint(intersectionPoint, selectedObjects);
      } else {
        console.warn(
          "Ctrl + Right-Click: No objects are currently selected to link to the joint."
        );
      }
    } else {
    }
  };

  useEffect(() => {
    const element = domElement;

    if (element && modelRef) {
      element.addEventListener("contextmenu", handleContextMenu);
    }

    return () => {
      if (element) {
        element.removeEventListener("contextmenu", handleContextMenu);
      }
    };
  }, [camera, scene, domElement, modelRef, selectedObjectsRef, addJoint]);
};

export default useJointInteraction;
