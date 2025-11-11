// src/hooks/useModelSelection.js
import { useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { disposeWireframe } from "../../utils/disposeThree";

const getAllMeshes = (object, meshes = []) => {
  if (object.isMesh && object.geometry && object.material) {
    meshes.push(object);
  }
  for (const child of object.children) {
    getAllMeshes(child, meshes);
  }
  return meshes;
};

const areAllMeshesSelected = (object, selectedMeshesRef) => {
  const descendantMeshes = getAllMeshes(object);
  if (descendantMeshes.length === 0) {
    return false;
  }
  return descendantMeshes.every((mesh) =>
    selectedMeshesRef.current.includes(mesh)
  );
};

const useModelSelection = ({ camera, scene, domElement, modelRef }) => {
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  const selectedObjectsRef = useRef([]);
  const activeWireframesRef = useRef([]);

  const [selectionChangeCounter, setSelectionChangeCounter] = useState(0);

  const [selectionInfo, setSelectionInfo] = useState("");

  const triggerSelectionUpdate = () => {
    setSelectionChangeCounter((prev) => prev + 1);
    updateSelectionUI();
  };

  const updateMouseNDC = (event) => {
    if (!domElement) {
      console.error("updateMouseNDC: domElement is null.");
      return false;
    }
    const rect = domElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    mouseRef.current.x = (x / rect.width) * 2 - 1;
    mouseRef.current.y = -(y / rect.height) * 2 + 1;
    return true;
  };

  const clearAllSelections = () => {
    activeWireframesRef.current.forEach((wireframe) => {
      if (scene && scene.getObjectById(wireframe.id)) {
        scene.remove(wireframe);
      }
      disposeWireframe(wireframe);
    });
    activeWireframesRef.current = [];
    selectedObjectsRef.current = [];
    triggerSelectionUpdate();
  };

  const addSelection = (meshToAdd) => {
    if (!meshToAdd || selectedObjectsRef.current.includes(meshToAdd)) {
      return;
    }

    if (!meshToAdd.isMesh || !meshToAdd.geometry || !meshToAdd.material) {
      return;
    }

    const wireframeGeometry = meshToAdd.geometry;
    const wireframeMaterial = new THREE.LineBasicMaterial({
      color: 0x00ffff,
      linewidth: 1,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      opacity: 0.8,
    });
    const edges = new THREE.EdgesGeometry(wireframeGeometry);
    const wireframeMesh = new THREE.LineSegments(edges, wireframeMaterial);
    wireframeMesh.matrixAutoUpdate = false;
    meshToAdd.updateWorldMatrix(true, true);
    wireframeMesh.matrix.copy(meshToAdd.matrixWorld);
    wireframeMesh.userData.originalMesh = meshToAdd;

    if (scene) {
      scene.add(wireframeMesh);
      selectedObjectsRef.current.push(meshToAdd);
      activeWireframesRef.current.push(wireframeMesh);
      triggerSelectionUpdate();
    } else {
      console.error("addSelection: Scene is null, cannot add wireframe.");
    }
  };

  const removeSelection = (meshToRemove) => {
    const index = selectedObjectsRef.current.findIndex(
      (mesh) => mesh === meshToRemove
    );
    if (index !== -1) {
      const wireframeToRemove = activeWireframesRef.current[index];

      selectedObjectsRef.current.splice(index, 1);
      activeWireframesRef.current.splice(index, 1);

      if (scene && scene.getObjectById(wireframeToRemove.id)) {
        scene.remove(wireframeToRemove);
      }
      disposeWireframe(wireframeToRemove);

      triggerSelectionUpdate();
    }
  };

  const updateSelectionUI = () => {
    const selectionCount = selectedObjectsRef.current.length;

    if (selectionCount === 0) {
      setSelectionInfo("");
    } else if (selectionCount === 1) {
      const selectedMesh = selectedObjectsRef.current[0];
      const name =
        selectedMesh.name || `Mesh ${selectedMesh.uuid.substring(0, 4)}`;
      setSelectionInfo(`Selected: ${name}`);
    } else {
      setSelectionInfo(`${selectionCount} objects selected`);
    }
  };

  const handleDoubleClick = (event) => {
    if (!camera || !scene || !domElement || !modelRef || !modelRef.isObject3D) {
      return;
    }

    if (!updateMouseNDC(event)) {
      return;
    }

    raycasterRef.current.setFromCamera(mouseRef.current, camera);
    const intersects = raycasterRef.current.intersectObject(modelRef, true);

    const shiftPressed = event.shiftKey;

    if (intersects.length > 0) {
      let meshHit = null;
      let current = intersects[0].object;

      while (current) {
        if (current.isMesh && current.geometry && current.material) {
          meshHit = current;
          break;
        }
        if (current === modelRef || current === scene) break;
        if (!current.parent) break;
        current = current.parent;
      }

      if (meshHit) {
        const isAlreadySelected = selectedObjectsRef.current.includes(meshHit);

        if (shiftPressed) {
          if (isAlreadySelected) {
            removeSelection(meshHit);
          } else {
            addSelection(meshHit);
          }
        } else {
          clearAllSelections();
          if (!isAlreadySelected) {
            addSelection(meshHit);
          }
        }
      } else {
        if (!shiftPressed) {
          clearAllSelections();
        }
      }
    } else {
      if (!shiftPressed) {
        clearAllSelections();
      }
    }
  };

  const handleTreeSelection = (objectFromTree, event) => {
    const isLeftClickWithModifier =
      event.button === 0 && (event.metaKey || event.ctrlKey);

    if (!isLeftClickWithModifier || !objectFromTree) {
      return;
    }

    const shiftPressed = event.shiftKey;

    const meshesToSelect = getAllMeshes(objectFromTree);

    if (meshesToSelect.length === 0) {
      if (!shiftPressed) {
        clearAllSelections();
      }
      return;
    }

    if (!shiftPressed) {
      const isObjectFullySelected = areAllMeshesSelected(
        objectFromTree,
        selectedObjectsRef
      );

      if (isObjectFullySelected) {
        meshesToSelect.forEach((mesh) => {
          removeSelection(mesh);
        });
      } else {
        clearAllSelections();
        meshesToSelect.forEach((mesh) => {
          addSelection(mesh);
        });
      }
    } else {
      meshesToSelect.forEach((mesh) => {
        const isAlreadySelected = selectedObjectsRef.current.includes(mesh);
        if (isAlreadySelected) {
          removeSelection(mesh);
        } else {
          addSelection(mesh);
        }
      });
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === "Escape") {
      clearAllSelections();
    }
  };

  useEffect(() => {
    const element = domElement;
    if (element && modelRef) {
      element.addEventListener("dblclick", handleDoubleClick);
      window.addEventListener("keydown", handleKeyPress);
    }

    return () => {
      if (element) {
        element.removeEventListener("dblclick", handleDoubleClick);
      }
      window.removeEventListener("keydown", handleKeyPress);
      clearAllSelections();
    };
  }, [camera, scene, domElement, modelRef]);

  return {
    selectionInfo,
    clearAllSelections,
    selectedObjectsRef,
    handleTreeSelection,
    selectionChangeCounter,
  };
};

export default useModelSelection;
