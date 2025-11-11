// src/hooks/three/useJoints.jsx

import { useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { disposeMesh } from "../../utils/disposeThree";
import { v4 as uuidv4 } from "uuid";

const createJointVisual = (position) => {
  const geometry = new THREE.SphereGeometry(0.05, 16, 16);
  const material = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const jointMesh = new THREE.Mesh(geometry, material);
  jointMesh.position.copy(position);
  jointMesh.userData.isJointVisual = true;
  return jointMesh;
};

const useJoints = ({ scene }) => {
  const [joints, setJoints] = useState([]);

  const [activeJointId, setActiveJointId] = useState(null);

  const jointVisualsRef = useRef({});

  const originalParentsRef = useRef({});

  const initialLocalTransformsRef = useRef({});

  const linkObjectToVisual = useCallback(
    (object, visualMesh) => {
      if (!object || !visualMesh || !scene) {
        return null;
      }

      if (!object.isObject3D) {
        return null;
      }
      if (!object.parent) {
        if (!scene.getObjectByUuid(object.uuid)) {
          scene.add(object);
        }
      }

      const originalParent = object.parent;
      const originalParentUuid = originalParent ? originalParent.uuid : null;
      if (originalParent) {
        originalParentsRef.current[object.uuid] = originalParent;
      } else {
        originalParentsRef.current[object.uuid] = scene;
      }

      const initialWorldPosition = new THREE.Vector3();
      const initialWorldQuaternion = new THREE.Quaternion();
      const initialWorldScale = new THREE.Vector3();
      object.getWorldPosition(initialWorldPosition);
      object.getWorldQuaternion(initialWorldQuaternion);
      object.getWorldScale(initialWorldScale);

      if (originalParent && originalParent.remove) {
        originalParent.remove(object);
      } else if (object.parent === scene) {
        scene.remove(object);
      } else if (object.parent) {
        console.warn(
          `useJoints: linkObjectToVisual: Object ${
            object.name || object.uuid
          } has unexpected parent ${
            object.parent.uuid
          }, but originalParent was null/invalid. Attempting to remove from current parent.`
        );
        try {
          object.parent.remove(object);
        } catch (e) {
          console.error(
            `useJoints: linkObjectToVisual: Failed to remove object ${
              object.name || object.uuid
            } from current parent:`,
            e
          );
        }
      }

      visualMesh.updateWorldMatrix(true, false);
      const visualMeshWorldMatrix = visualMesh.matrixWorld;

      const inverseVisualMeshWorldMatrix = visualMeshWorldMatrix
        .clone()
        .invert();

      const initialObjectWorldMatrix = new THREE.Matrix4();
      initialObjectWorldMatrix.compose(
        initialWorldPosition,
        initialWorldQuaternion,
        initialWorldScale
      );

      const newLocalMatrix = inverseVisualMeshWorldMatrix.multiply(
        initialObjectWorldMatrix
      );

      object.matrix.copy(newLocalMatrix);
      object.matrix.decompose(object.position, object.quaternion, object.scale);

      const linkedObjectData = {
        uuid: object.uuid,
        name: object.name,
        initialLocalPosition: object.position.clone(),
        initialLocalQuaternion: object.quaternion.clone(),
        initialLocalScale: object.scale.clone(),
        originalParentUuid: originalParentUuid,
      };

      initialLocalTransformsRef.current[object.uuid] = {
        position: object.position.clone(),
        quaternion: object.quaternion.clone(),
        scale: object.scale.clone(),
      };

      visualMesh.add(object);

      return linkedObjectData;
    },
    [scene]
  );

  const unlinkObjectFromVisual = useCallback(
    (object, visualMesh) => {
      if (!object || !visualMesh || !scene) {
        console.error(
          "useJoints: unlinkObjectFromVisual: Missing object, visualMesh, or scene."
        );
        return false;
      }

      if (!object.parent || object.parent.uuid !== visualMesh.uuid) {
        const objInScene = scene.getObjectByUuid(object.uuid);
        if (objInScene && objInScene.isObject3D) {
          objInScene.position.set(0, 0, 0);
          objInScene.rotation.set(0, 0, 0);
          objInScene.quaternion.identity();
          objInScene.scale.set(1, 1, 1);
          delete originalParentsRef.current[objInScene.uuid];
          delete initialLocalTransformsRef.current[objInScene.uuid];
          if (
            objInScene.parent &&
            !objInScene.parent.isObject3D &&
            objInScene.parent !== scene
          ) {
            scene.add(objInScene);
          }
          return false;
        } else {
          console.warn(
            `useJoints: unlinkObjectFromVisual: Object ${object.uuid} not found or not Object3D in scene during unlink fallback.`
          );
        }

        return false;
      }

      visualMesh.remove(object);

      const originalParent = originalParentsRef.current[object.uuid];
      if (
        originalParent &&
        originalParent.isObject3D &&
        originalParent.uuid !== visualMesh.uuid &&
        originalParent.uuid !== scene.uuid
      ) {
        originalParent.attach(object);
      } else {
        if (object.parent !== scene) {
          scene.add(object);
        }
      }

      object.position.set(0, 0, 0);
      object.rotation.set(0, 0, 0);
      object.quaternion.identity();
      object.scale.set(1, 1, 1);

      delete originalParentsRef.current[object.uuid];
      delete initialLocalTransformsRef.current[object.uuid];

      return true;
    },
    [scene]
  );

  const addJoint = useCallback(
    (position, linkedObjects) => {
      if (!scene) {
        console.error("useJoints: addJoint: Scene is not available.");
        return null;
      }
      if (!linkedObjects || linkedObjects.length === 0) {
        console.warn(
          "useJoints: addJoint: No objects selected to link to the joint."
        );
        return null;
      }

      const jointId = uuidv4();
      const visualMesh = createJointVisual(position);
      visualMesh.userData.jointId = jointId;

      const linkedObjectsData = [];

      linkedObjects.forEach((obj) => {
        const linkedData = linkObjectToVisual(obj, visualMesh);
        if (linkedData) {
          linkedObjectsData.push(linkedData);
        } else {
          console.warn(
            `useJoints: addJoint: Failed to link object ${
              obj ? obj.uuid : "unknown"
            } to joint.`
          );
        }
      });

      if (linkedObjectsData.length === 0) {
        console.warn(
          "useJoints: addJoint: No valid linked objects found to link to the joint. Joint not created."
        );
        disposeMesh(visualMesh);
        return null;
      }

      if (scene.add) {
        scene.add(visualMesh);
        jointVisualsRef.current[jointId] = visualMesh;
      } else {
        console.error(
          "useJoints: addJoint: Scene is invalid, cannot add visual mesh."
        );
        disposeMesh(visualMesh);
        return null;
      }

      const newJoint = {
        id: jointId,
        name: `Joint ${jointId.substring(0, 4)}`,
        visualMesh: visualMesh,
        position: position.clone(),
        rotation: new THREE.Euler(0, 0, 0),
        linkedObjectsData: linkedObjectsData,
      };

      setJoints((prevJoints) => [...prevJoints, newJoint]);

      return newJoint;
    },
    [scene, linkObjectToVisual, setJoints]
  );

  const addObjectToJoint = useCallback(
    (jointId, object) => {
      if (!scene) {
        console.error("useJoints: addObjectToJoint: Scene is not available.");
        return;
      }
      const joint = joints.find((j) => j.id === jointId);
      const visualMesh = jointVisualsRef.current[jointId];

      if (!joint || !visualMesh) {
        console.warn(
          `useJoints: addObjectToJoint: Joint or visual mesh not found for ID: ${jointId}`
        );
        return;
      }

      if (joint.linkedObjectsData.some((data) => data.uuid === object.uuid)) {
        console.warn(
          `useJoints: addObjectToJoint: Object with UUID ${object.uuid} is already linked to joint ${jointId} in state.`
        );

        if (
          !object ||
          !object.isObject3D ||
          !object.parent ||
          object.parent.uuid !== visualMesh.uuid
        ) {
          if (object && object.isObject3D) {
            const relinkedData = linkObjectToVisual(object, visualMesh);
            if (!relinkedData) {
              console.error(
                `useJoints: addObjectToJoint: Failed to re-link object ${object.uuid} to visual ${jointId}. Hierarchy inconsistency persists.`
              );
            }
          }
        } else {
          console.warn(
            `useJoints: addObjectToJoint: Object ${
              object ? object.uuid : "unknown"
            } is in state but not a valid Object3D in scene or parented correctly.`
          );
        }
        return;
      }

      if (
        object &&
        object.isObject3D &&
        (object.parent || scene.getObjectByUuid(object.uuid))
      ) {
        const linkedData = linkObjectToVisual(object, visualMesh);
        if (linkedData) {
          setJoints((prevJoints) =>
            prevJoints.map((j) =>
              j.id === jointId
                ? {
                    ...j,
                    linkedObjectsData: [...j.linkedObjectsData, linkedData],
                  }
                : j
            )
          );
        } else {
          console.error(
            `useJoints: addObjectToJoint: Failed to link object ${object.uuid} to joint ${jointId}.`
          );
        }
      } else {
        console.warn(
          `useJoints: addObjectToJoint: Object with UUID ${
            object ? object.uuid : "unknown"
          } is not a valid Object3D or not found in scene hierarchy, cannot add to joint.`
        );
      }
    },
    [joints, scene, linkObjectToVisual, setJoints]
  );

  const removeObjectFromJoint = useCallback(
    (jointId, objectUuid) => {
      if (!scene) {
        console.error(
          "useJoints: removeObjectFromJoint: Scene is not available."
        );
        return;
      }

      const objectToRemove = scene.getObjectByUuid(objectUuid);

      if (!objectToRemove || !objectToRemove.isObject3D) {
        console.warn(
          `useJoints: removeObjectFromJoint: Object with UUID ${objectUuid} not found in scene or is not a valid Object3D. Cannot remove from joint.`
        );
      }

      const joint = joints.find((j) => j.id === jointId);
      const visualMesh = jointVisualsRef.current[jointId];

      if (!joint) {
        console.warn(
          `useJoints: removeObjectFromJoint: Joint not found for ID: ${jointId}. Cannot confirm state link for object ${objectUuid}.`
        );
        if (
          objectToRemove &&
          visualMesh &&
          objectToRemove.parent &&
          objectToRemove.parent.uuid === visualMesh.uuid
        ) {
          console.warn(
            `useJoints: removeObjectFromJoint: Joint ${jointId} not found in state, but object ${objectUuid} is parented to its visual mesh. Attempting to unlink anyway.`
          );
          unlinkObjectFromVisual(objectToRemove, visualMesh);
        } else if (objectToRemove && objectToRemove.parent) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectUuid} found in scene parented to ${objectToRemove.parent.uuid}, not linked to missing joint ${jointId}. Attempting to reset transform.`
          );
          objectToRemove.position.set(0, 0, 0);
          objectToRemove.rotation.set(0, 0, 0);
          objectToRemove.quaternion.identity();
          objectToRemove.scale.set(1, 1, 1);
          delete originalParentsRef.current[objectToRemove.uuid];
          delete initialLocalTransformsRef.current[objectToRemove.uuid];
        } else if (objectToRemove) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectToRemove.uuid} found but has no parent? Cannot reset transform reliably.`
          );
        }
        setJoints((prevJoints) => prevJoints.filter((j) => j.id !== jointId));
        return;
      }

      const linkedObjectDataIndex = joint.linkedObjectsData.findIndex(
        (data) => data.uuid === objectUuid
      );

      if (linkedObjectDataIndex === -1) {
        console.warn(
          `useJoints: removeObjectFromJoint: Object with UUID ${objectUuid} is not linked to joint ${jointId} in state.`
        );
        if (
          objectToRemove &&
          visualMesh &&
          objectToRemove.parent &&
          objectToRemove.parent.uuid === visualMesh.uuid
        ) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectUuid} found parented to visual ${visualMesh.userData.jointId} but not in state. Detaching.`
          );
          unlinkObjectFromVisual(objectToRemove, visualMesh);
        } else if (objectToRemove && objectToRemove.parent) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectToRemove.uuid} found in scene under a different parent, not linked in state. Attempting to reset transform.`
          );
          objectToRemove.position.set(0, 0, 0);
          objectToRemove.rotation.set(0, 0, 0);
          objectToRemove.quaternion.identity();
          objectToRemove.scale.set(1, 1, 1);
          delete originalParentsRef.current[objectToRemove.uuid];
          delete initialLocalTransformsRef.current[objectToRemove.uuid];
        } else if (objectToRemove) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectToRemove.uuid} found but has no parent? Cannot reset transform reliably.`
          );
        }

        return;
      }

      if (
        objectToRemove &&
        visualMesh &&
        objectToRemove.parent &&
        objectToRemove.parent.uuid === visualMesh.uuid
      ) {
        const unlinked = unlinkObjectFromVisual(objectToRemove, visualMesh);
        if (!unlinked) {
          console.error(
            `useJoints: removeObjectFromJoint: Failed to unlink object ${objectUuid} from visual ${jointId}. State updated, but hierarchy inconsistency may persist.`
          );
        }

        setJoints((prevJoints) =>
          prevJoints.map((j) =>
            j.id === jointId
              ? {
                  ...j,
                  linkedObjectsData: j.linkedObjectsData.filter(
                    (data) => data.uuid !== objectUuid
                  ),
                }
              : j
          )
        );
      } else {
        console.warn(
          `useJoints: removeObjectFromJoint: Object with UUID ${objectUuid} linked to joint ${jointId} in state, but not found in scene or not parented to its visual mesh. Removing from state only.`
        );
        setJoints((prevJoints) =>
          prevJoints.map((j) =>
            j.id === jointId
              ? {
                  ...j,
                  linkedObjectsData: j.linkedObjectsData.filter(
                    (data) => data.uuid !== objectUuid
                  ),
                }
              : j
          )
        );
        if (
          objectToRemove &&
          objectToRemove.isObject3D &&
          objectToRemove.parent
        ) {
          console.warn(
            `useJoints: removeObjectFromJoint: Attempting to reset transform of object ${objectToRemove.uuid} found in scene under a different parent.`
          );
          objectToRemove.position.set(0, 0, 0);
          objectToRemove.rotation.set(0, 0, 0);
          objectToRemove.quaternion.identity();
          objectToRemove.scale.set(1, 1, 1);
          delete originalParentsRef.current[objectToRemove.uuid];
          delete initialLocalTransformsRef.current[objectToRemove.uuid];
        } else if (objectToRemove && !objectToRemove.isObject3D) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectToRemove.uuid} found but is not an Object3D.`
          );
        } else if (objectToRemove && !objectToRemove.parent) {
          console.warn(
            `useJoints: removeObjectFromJoint: Object ${objectToRemove.uuid} found but has no parent.`
          );
        }
      }
    },
    [joints, scene, unlinkObjectFromVisual, setJoints]
  );

  const fullCleanupJoint = useCallback(
    (jointId) => {
      const visualMesh = jointVisualsRef.current[jointId];

      if (visualMesh) {
        const childrenToDetach = [...visualMesh.children];
        childrenToDetach.forEach((child) => {
          if (child && child.isObject3D) {
            unlinkObjectFromVisual(child, visualMesh);
          } else {
            console.warn(
              `useJoints: fullCleanupJoint: Child object ${
                child ? child.uuid : "unknown"
              } of visual ${jointId} is not a valid Object3D. Cannot detach.`
            );
          }
        });

        if (scene && scene.getObjectById && scene.remove) {
          if (scene.getObjectById(visualMesh.id)) {
            scene.remove(visualMesh);
          } else {
            console.warn(
              `useJoints: fullCleanupJoint: Visual mesh ${jointId} not found in scene during cleanup remove.`
            );
          }
        } else {
          console.error(
            "useJoints: fullCleanupJoint: Scene is invalid or missing methods during cleanup remove."
          );
        }
        disposeMesh(visualMesh);
        delete jointVisualsRef.current[jointId];
      } else {
        console.warn(
          `useJoints: fullCleanupJoint: Visual mesh not found in ref for ID: ${jointId}. Cannot dispose visual.`
        );
        const jointInState = joints.find((j) => j.id === jointId);
        if (
          jointInState &&
          jointInState.linkedObjectsData &&
          Array.isArray(jointInState.linkedObjectsData)
        ) {
          jointInState.linkedObjectsData.forEach((data) => {
            if (!scene || typeof scene.getObjectByName !== "function") {
              console.error(
                `useJoints: fullCleanupJoint: Scene is invalid or does NOT have getObjectByName method during fallback cleanup for object "${data.name}".`
              );
              return;
            }

            const obj = scene.getObjectByName(data.name);

            if (obj && obj.isObject3D && obj.parent) {
              obj.position.set(0, 0, 0);
              obj.rotation.set(0, 0, 0);
              obj.quaternion.identity();
              obj.scale.set(1, 1, 1);
            } else if (obj && obj.isObject3D && !obj.parent) {
              console.warn(
                `useJoints: fullCleanupJoint: Linked object ${
                  obj.name || obj.uuid
                } found but has no parent.`
              );
            }
          });
          if (jointInState && Array.isArray(jointInState.linkedObjectsData)) {
            jointInState.linkedObjectsData.forEach((data) => {
              if (scene && typeof scene.getObjectByName === "function") {
                const obj = scene.getObjectByName(data.name);
                if (obj && obj.isObject3D) {
                  delete originalParentsRef.current[obj.uuid];
                  delete initialLocalTransformsRef.current[obj.uuid];
                } else {
                  delete originalParentsRef.current[data.uuid];
                  delete initialLocalTransformsRef.current[data.uuid];
                  console.warn(
                    `useJoints: fullCleanupJoint: Object with name "${data.name}" not found, attempting ref cleanup with stored UUID ${data.uuid}.`
                  );
                }
              } else {
                console.error(
                  "useJoints: fullCleanupJoint: Scene invalid during ref cleanup fallback."
                );
                delete originalParentsRef.current[data.uuid];
                delete initialLocalTransformsRef.current[data.uuid];
              }
            });
          }
        }
      }

      setJoints((prevJoints) => prevJoints.filter((j) => j.id !== jointId));

      if (activeJointId === jointId) {
        setActiveJointId(null);
      }
    },
    [
      scene,
      joints,
      activeJointId,
      setJoints,
      setActiveJointId,
      unlinkObjectFromVisual,
    ]
  );

  const removeJoint = useCallback(
    (jointId) => {
      fullCleanupJoint(jointId);
    },
    [fullCleanupJoint]
  );

  const getJointById = useCallback(
    (jointId) => {
      return joints.find((joint) => joint.id === jointId);
    },
    [joints]
  );

  const updateJointProperty = useCallback(
    (jointId, property, value) => {
      setJoints((prevJoints) => {
        return prevJoints.map((joint) => {
          if (joint.id === jointId) {
            const updatedJoint = { ...joint };

            if (property in updatedJoint) {
              updatedJoint[property] = value;
            } else {
              console.warn(
                `Property "${property}" does not exist on joint ${jointId}.`
              );
            }

            return updatedJoint;
          }
          return joint;
        });
      });
    },
    [setJoints]
  );

  const updateJointRotation = useCallback(
    (jointId, newRotationEuler) => {
      const visualMesh = jointVisualsRef.current[jointId];
      const jointInState = joints.find((j) => j.id === jointId);

      if (visualMesh && jointInState) {
        visualMesh.rotation.copy(newRotationEuler);

        if (
          jointInState.linkedObjectsData &&
          Array.isArray(jointInState.linkedObjectsData)
        ) {
          jointInState.linkedObjectsData.forEach((linkedObjInfo) => {
            const obj = visualMesh.getObjectByName(linkedObjInfo.name);

            if (obj && obj.isObject3D) {
              obj.updateMatrixWorld(true);
            } else {
              console.warn(
                `useJoints: updateJointRotation: Linked object "${linkedObjInfo.name}" not found under visual mesh for joint ${jointId}.`
              );
            }
          });
        }

        setJoints((prevJoints) =>
          prevJoints.map((joint) =>
            joint.id === jointId
              ? { ...joint, rotation: newRotationEuler.clone() }
              : joint
          )
        );
      } else {
        console.warn(
          `useJoints: updateJointRotation: Visual mesh or joint state not found for ID: ${jointId}`
        );
      }
    },
    [setJoints, joints]
  );

  const applyJointsFromData = useCallback(
    (loadedJointsData) => {
      if (!scene) {
        console.error(
          "useJoints: applyJointsFromData: Scene is not available."
        );
        return;
      }

      const currentVisualIds = Object.keys(jointVisualsRef.current);
      currentVisualIds.forEach((visualId) => {
        const jointInState = joints.find((j) => j.id === visualId);
        if (jointInState) {
          fullCleanupJoint(visualId);
        } else {
          const visualMesh = jointVisualsRef.current[visualId];
          if (visualMesh) {
            const childrenToDetach = [...visualMesh.children];
            childrenToDetach.forEach((child) => {
              if (child && child.isObject3D) {
                unlinkObjectFromVisual(child, visualMesh);
              }
            });
            if (scene && scene.getObjectById && scene.remove) {
              if (scene.getObjectById(visualMesh.id)) scene.remove(visualMesh);
            }
            disposeMesh(visualMesh);
            delete jointVisualsRef.current[visualId];
          } else {
            console.error(
              `useJoints: applyJointsFromData: Found ID ${visualId} in ref but visual mesh was null/undefined.`
            );
            delete jointVisualsRef.current[visualId];
          }
        }
      });

      originalParentsRef.current = {};
      initialLocalTransformsRef.current = {};

      const newJoints = [];
      const newVisualMeshes = {};

      (Array.isArray(loadedJointsData) ? loadedJointsData : []).forEach(
        (jointData) => {
          if (
            !jointData ||
            typeof jointData.uuid !== "string" ||
            jointData.position_x === undefined ||
            jointData.rotation_x === undefined ||
            jointData.linked_objects_data_json === undefined
          ) {
            console.warn(
              `useJoints: applyJointsFromData: Skipping invalid or incomplete joint data:`,
              jointData
            );
            return;
          }

          try {
            const position = new THREE.Vector3(
              jointData.position_x,
              jointData.position_y,
              jointData.position_z
            );
            const rotation = new THREE.Euler(
              jointData.rotation_x,
              jointData.rotation_y,
              jointData.rotation_z,
              jointData.rotation_order || "XYZ"
            );

            let linkedObjectsData = [];
            try {
              linkedObjectsData = JSON.parse(
                jointData.linked_objects_data_json || "[]"
              );
              if (!Array.isArray(linkedObjectsData)) {
                console.warn(
                  `useJoints: applyJointsFromData: Parsed linked_objects_data_json for joint ${jointData.uuid} is not an array. Using empty array.`
                );
                linkedObjectsData = [];
              }
              linkedObjectsData = linkedObjectsData.filter(
                (item) =>
                  item && typeof item.name === "string" && item.name !== ""
              );
            } catch (parseError) {
              console.error(
                `useJoints: applyJointsFromData: Failed to parse linked_objects_data_json for joint ${jointData.uuid}:`,
                jointData.linked_objects_data_json,
                parseError
              );
              linkedObjectsData = [];
            }

            const jointId = jointData.uuid;
            const visualMesh = createJointVisual(position);
            visualMesh.userData.jointId = jointId;
            visualMesh.rotation.copy(rotation);

            if (scene && scene.add) {
              scene.add(visualMesh);
              newVisualMeshes[jointId] = visualMesh;
            } else {
              console.error(
                "useJoints: applyJointsFromData: Cannot add visual mesh, scene is invalid.",
                scene
              );
              disposeMesh(visualMesh);
              return;
            }

            const newJoint = {
              id: jointId,
              name: jointData.name || `Joint ${jointId.substring(0, 4)}`,
              visualMesh: visualMesh,
              position: position,
              rotation: rotation,
              linkedObjectsData: linkedObjectsData,
            };
            newJoints.push(newJoint);
          } catch (error) {
            console.error(
              `useJoints: applyJointsFromData: Caught error during joint creation from loaded data for UUID ${jointData.uuid}:`,
              error
            );
          }
        }
      );

      setJoints(newJoints);
      jointVisualsRef.current = newVisualMeshes;

      newJoints.forEach((joint) => {
        const visualMesh = jointVisualsRef.current[joint.id];
        if (!visualMesh) {
          console.error(
            `useJoints: applyJointsFromData: Visual mesh not found in ref for new joint ${joint.id} during re-linking. Skipping re-linking for this joint.`
          );
          return;
        }

        if (
          joint.linkedObjectsData &&
          Array.isArray(joint.linkedObjectsData) &&
          joint.linkedObjectsData.length > 0
        ) {
          joint.linkedObjectsData.forEach((data) => {
            if (!scene || typeof scene.getObjectByName !== "function") {
              console.error(
                `useJoints: applyJointsFromData: Scene is invalid or does NOT have getObjectByName method when trying to find object "${data.name}". THIS IS UNEXPECTED IF SCENE IS A THREE.Scene.`
              );
              return;
            }

            const obj = scene.getObjectByName(data.name);

            if (obj && obj.isObject3D) {
              const relinkedData = linkObjectToVisual(obj, visualMesh);

              if (!relinkedData) {
                console.error(
                  `useJoints: applyJointsFromData: Failed to re-link object ${
                    obj.name || obj.uuid
                  } to joint ${joint.id} using linkObjectToVisual.`
                );
              } else {
                if (
                  data.initialLocalPosition &&
                  typeof data.initialLocalPosition === "object"
                ) {
                  obj.position.set(
                    data.initialLocalPosition.x || 0,
                    data.initialLocalPosition.y || 0,
                    data.initialLocalPosition.z || 0
                  );
                } else {
                  console.warn(
                    `useJoints: applyJointsFromData: Missing or invalid initialLocalPosition data for ${
                      obj.name || obj.uuid.substring(0, 4)
                    }. Using default 0.`
                  );
                  obj.position.set(0, 0, 0);
                }

                if (
                  data.initialLocalQuaternion &&
                  typeof data.initialLocalQuaternion === "object" &&
                  data.initialLocalQuaternion._x !== undefined
                ) {
                  obj.quaternion.set(
                    data.initialLocalQuaternion._x,
                    data.initialLocalQuaternion._y,
                    data.initialLocalQuaternion._z,
                    data.initialLocalQuaternion._w
                  );
                } else if (
                  data.initialLocalQuaternion &&
                  Array.isArray(data.initialLocalQuaternion) &&
                  data.initialLocalQuaternion.length === 4
                ) {
                  obj.quaternion.set(
                    data.initialLocalQuaternion[0],
                    data.initialLocalQuaternion[1],
                    data.initialLocalQuaternion[2],
                    data.initialLocalQuaternion[3]
                  );
                } else {
                  console.warn(
                    `useJoints: applyJointsFromData: Missing or invalid initialLocalQuaternion data for ${
                      obj.name || obj.uuid.substring(0, 4)
                    }. Using default identity.`
                  );
                  obj.quaternion.identity();
                }

                if (
                  data.initialLocalScale &&
                  typeof data.initialLocalScale === "object"
                ) {
                  obj.scale.set(
                    data.initialLocalScale.x || 1,
                    data.initialLocalScale.y || 1,
                    data.initialLocalScale.z || 1
                  );
                } else {
                  console.warn(
                    `useJoints: applyJointsFromData: Missing or invalid initialLocalScale data for ${
                      obj.name || obj.uuid.substring(0, 4)
                    }. Using default scale 1.`
                  );
                  obj.scale.set(1, 1, 1);
                }

                obj.updateMatrix();
              }
            } else {
              console.warn(
                `useJoints: applyJointsFromData: Linked object with name "${
                  data.name
                }" for joint ${joint.id.substring(
                  0,
                  4
                )} not found in scene during re-linking (or is not a valid Object3D).`
              );
            }
          });
        }
      });

      setActiveJointId(null);
    },
    [
      scene,
      joints,
      activeJointId,
      setJoints,
      setActiveJointId,
      fullCleanupJoint,
      linkObjectToVisual,
      unlinkObjectFromVisual,
    ]
  );

  const activeJoint = getJointById(activeJointId);
  if (activeJoint) {
    activeJoint.visualMesh = jointVisualsRef.current[activeJoint.id];
  }

  return {
    joints,
    applyJointsFromData,
    activeJointId,
    setActiveJointId,
    activeJoint,
    addJoint,
    removeJoint,
    addObjectToJoint,
    removeObjectFromJoint,
    updateJointProperty,
    updateJointRotation,
    getJointById,
  };
};

export default useJoints;
