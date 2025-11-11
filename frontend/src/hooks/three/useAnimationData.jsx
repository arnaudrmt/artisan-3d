import { useState, useCallback, useRef, useEffect } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { v4 as uuidv4 } from "uuid";

const useAnimationData = ({
  camera,
  controls,
  joints,
  updateJointRotation,
}) => {
  const [capturedAnimationStates, setCapturedAnimationStates] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);

  const animationTimelineRef = useRef(null);

  const captureAnimationState = useCallback(() => {
    if (!camera || !controls) {
      console.warn(
        "Cannot capture animation state: camera or controls not available."
      );
      return;
    }

    const cameraPose = {
      position: camera.position.clone(),
      target: controls.target.clone(),
      quaternion: camera.quaternion.clone(),
    };

    const jointStates = joints.map((joint) => ({
      jointId: joint.id,
      rotation: joint.rotation.clone(),
    }));

    const id = uuidv4();

    const newAnimationState = {
      id,
      name: `State ${id.substring(0, 4)}`,
      cameraPose,
      jointStates,
    };

    setCapturedAnimationStates((prevState) => [
      ...prevState,
      newAnimationState,
    ]);

    return newAnimationState;
  }, [camera, controls, joints]);

  const restoreAnimationState = useCallback(
    (animationState) => {
      if (!camera || !controls || !animationState) {
        console.warn(
          "Cannot restore animation state: camera, controls, or state data not available."
        );
        return;
      }

      if (isPlaying) {
        stopAnimation();
      }

      if (animationState.cameraPose) {
        camera.position.copy(animationState.cameraPose.position);
        camera.quaternion.copy(animationState.cameraPose.quaternion);
        controls.target.copy(animationState.cameraPose.target);

        if (controls && typeof controls.update === "function") {
          controls.update();
        }
      }

      if (animationState.jointStates && updateJointRotation) {
        animationState.jointStates.forEach((jointState) => {
          const targetJoint = joints.find((j) => j.id === jointState.jointId);
          if (targetJoint) {
            if (jointState.rotation instanceof THREE.Euler) {
              updateJointRotation(jointState.jointId, jointState.rotation);
            } else {
              console.warn(
                `restoreAnimationState: Rotation data for joint ${jointState.jointId} is not a valid THREE.Euler object. Cannot restore rotation.`
              );
              if (
                jointState.rotation &&
                typeof jointState.rotation === "object"
              ) {
                const potentialEuler = new THREE.Euler(
                  jointState.rotation._x || 0,
                  jointState.rotation._y || 0,
                  jointState.rotation._z || 0,
                  jointState.rotation._order || "XYZ"
                );
                if (
                  typeof potentialEuler.x === "number" &&
                  typeof potentialEuler.y === "number" &&
                  typeof potentialEuler.z === "number"
                ) {
                  updateJointRotation(jointState.jointId, potentialEuler);
                } else {
                  console.error(
                    `restoreAnimationState: Failed to create valid Euler from saved data for joint ${jointState.jointId}.`
                  );
                }
              }
            }
          } else {
            console.warn(
              `restoreAnimationState: Joint with ID ${jointState.jointId} not found in current scene. Cannot restore rotation.`
            );
          }
        });
      } else if (!updateJointRotation) {
        console.warn(
          "restoreAnimationState: updateJointRotation function not available. Cannot restore joint rotations."
        );
      }
    },
    [camera, controls, joints, updateJointRotation, isPlaying]
  );

  const updateCameraPoseInState = useCallback(
    (stateId) => {
      if (!camera || !controls) {
        console.warn(
          "Cannot update camera pose in state: camera or controls not available."
        );
        return;
      }

      setCapturedAnimationStates((prevState) => {
        const stateToUpdateIndex = prevState.findIndex(
          (state) => state.id === stateId
        );

        if (stateToUpdateIndex === -1) {
          console.warn(
            `Update camera pose failed: Animation state with ID ${stateId} not found.`
          );
          return prevState;
        }

        const updatedCameraPose = {
          position: camera.position.clone(),
          target: controls.target.clone(),
          quaternion: camera.quaternion.clone(),
        };

        const newState = [...prevState];
        newState[stateToUpdateIndex] = {
          ...prevState[stateToUpdateIndex],
          cameraPose: updatedCameraPose,
        };

        return newState;
      });
    },
    [camera, controls, capturedAnimationStates]
  );

  const updateJointsInState = useCallback(
    (stateId) => {
      if (!joints) {
        console.warn(
          "Cannot update joints in state: joints data not available."
        );
        return;
      }

      setCapturedAnimationStates((prevState) => {
        const stateToUpdateIndex = prevState.findIndex(
          (state) => state.id === stateId
        );

        if (stateToUpdateIndex === -1) {
          console.warn(
            `Update joints failed: Animation state with ID ${stateId} not found.`
          );
          return prevState;
        }

        const updatedJointStates = joints.map((joint) => ({
          jointId: joint.id,
          rotation: joint.rotation.clone(),
        }));

        const newState = [...prevState];
        newState[stateToUpdateIndex] = {
          ...prevState[stateToUpdateIndex],
          jointStates: updatedJointStates,
        };

        return newState;
      });
    },
    [joints, capturedAnimationStates]
  );

  const updateFullState = useCallback(
    (stateId) => {
      if (!camera || !controls || !joints) {
        console.warn(
          "Cannot update full animation state: camera, controls, or joints not available."
        );
        return;
      }

      setCapturedAnimationStates((prevState) => {
        const stateToUpdateIndex = prevState.findIndex(
          (state) => state.id === stateId
        );

        if (stateToUpdateIndex === -1) {
          console.warn(
            `Update full state failed: Animation state with ID ${stateId} not found.`
          );
          return prevState;
        }

        const updatedCameraPose = {
          position: camera.position.clone(),
          target: controls.target.clone(),
          quaternion: camera.quaternion.clone(),
        };

        const updatedJointStates = joints.map((joint) => ({
          jointId: joint.id,
          rotation: joint.rotation.clone(),
        }));

        const newState = [...prevState];
        newState[stateToUpdateIndex] = {
          ...prevState[stateToUpdateIndex],
          cameraPose: updatedCameraPose,
          jointStates: updatedJointStates,
        };

        return newState;
      });
    },
    [camera, controls, joints, capturedAnimationStates]
  );

  const updateAnimationStateProperty = useCallback(
    (stateId, property, value) => {
      setCapturedAnimationStates((prevState) => {
        const stateToUpdateIndex = prevState.findIndex(
          (state) => state.id === stateId
        );

        if (stateToUpdateIndex === -1) {
          console.warn(
            `updateAnimationStateProperty: Animation state with ID ${stateId} not found.`
          );
          return prevState;
        }

        const newState = [...prevState];
        const stateToUpdate = { ...newState[stateToUpdateIndex] };

        if (property in stateToUpdate) {
          stateToUpdate[property] = value;
        } else {
          console.warn(
            `updateAnimationStateProperty: Property "${property}" does not exist on animation state with ID ${stateId}.`
          );
        }

        newState[stateToUpdateIndex] = stateToUpdate;

        return newState;
      });
    },
    [setCapturedAnimationStates]
  );

  const removeAnimationState = useCallback((stateId) => {
    setCapturedAnimationStates((prevState) =>
      prevState.filter((state) => state.id !== stateId)
    );
  }, []);

  const stopAnimation = useCallback(() => {
    if (animationTimelineRef.current) {
      animationTimelineRef.current.kill();
      animationTimelineRef.current = null;
    }
    setIsPlaying(false);
    controls.enabled = true;
    console.log("Animation stopped.");
  }, [controls]);

  const playAnimation = useCallback(
    (durationInSeconds, delayInSeconds) => {
      if (capturedAnimationStates.length < 2) {
        console.warn(
          "Need at least two animation states to play an animation."
        );
        return;
      }
      if (!camera || !controls || !updateJointRotation) {
        console.error(
          "Cannot play animation: Essential components (camera, controls, updateJointRotation) are missing."
        );
        return;
      }

      stopAnimation();

      const firstState = capturedAnimationStates[0];
      if (firstState) {
        if (firstState.cameraPose) {
          camera.position.copy(firstState.cameraPose.position);
          camera.quaternion.copy(firstState.cameraPose.quaternion);
          controls.target.copy(firstState.cameraPose.target);
          if (controls && typeof controls.update === "function") {
            controls.update();
          }
        }

        if (firstState.jointStates && updateJointRotation) {
          firstState.jointStates.forEach((jointState) => {
            const targetJoint = joints.find((j) => j.id === jointState.jointId);
            if (targetJoint) {
              if (jointState.rotation instanceof THREE.Euler) {
                updateJointRotation(jointState.jointId, jointState.rotation);
              } else {
                if (
                  jointState.rotation &&
                  typeof jointState.rotation === "object"
                ) {
                  const potentialEuler = new THREE.Euler(
                    jointState.rotation._x || 0,
                    jointState.rotation._y || 0,
                    jointState.rotation._z || 0,
                    jointState.rotation._order || "XYZ"
                  );
                  if (
                    typeof potentialEuler.x === "number" &&
                    typeof potentialEuler.y === "number" &&
                    typeof potentialEuler.z === "number"
                  ) {
                    updateJointRotation(jointState.jointId, potentialEuler);
                  }
                }
              }
            }
          });
        }
      }

      setIsPlaying(true);
      controls.enabled = false;

      const timeline = gsap.timeline({
        paused: true,
        onComplete: () => {
          setIsPlaying(false);
          controls.enabled = true;
          animationTimelineRef.current = null;
        },
        onInterrupt: () => {
          setIsPlaying(false);
          controls.enabled = true;
          animationTimelineRef.current = null;
        },
      });

      for (let i = 0; i < capturedAnimationStates.length - 1; i++) {
        const startState = capturedAnimationStates[i];
        const endState = capturedAnimationStates[i + 1];

        timeline.to(
          camera.position,
          {
            x: endState.cameraPose.position.x,
            y: endState.cameraPose.position.y,
            z: endState.cameraPose.position.z,
            duration: durationInSeconds,
            ease: "power1.inOut",
            onUpdate: () => {
              controls.target.copy(
                gsap.utils.interpolate(
                  startState.cameraPose.target,
                  endState.cameraPose.target,
                  timeline.progress()
                )
              );
              if (controls && typeof controls.update === "function") {
                controls.update();
              }
            },
          },
          `segment-${i}`
        );

        const startQuat = startState.cameraPose.quaternion.clone();
        const endQuat = endState.cameraPose.quaternion.clone();
        const dummy = { t: 0 };
        timeline.to(
          dummy,
          {
            t: 1,
            duration: durationInSeconds,
            ease: "power1.inOut",
            onUpdate: () => {
              camera.quaternion.slerpQuaternions(startQuat, endQuat, dummy.t);
              if (controls && typeof controls.update === "function") {
                controls.update();
              }
            },
          },
          `segment-${i}`
        );

        const endStateJointsMap = new Map(
          endState.jointStates.map((js) => [js.jointId, js])
        );

        startState.jointStates.forEach((startJointState) => {
          const endJointState = endStateJointsMap.get(startJointState.jointId);

          if (endJointState) {
            const currentJoint = joints.find(
              (j) => j.id === startJointState.jointId
            );

            if (currentJoint && currentJoint.visualMesh) {
              const startJointQuat = new THREE.Quaternion().setFromEuler(
                startJointState.rotation
              );
              const endJointQuat = new THREE.Quaternion().setFromEuler(
                endJointState.rotation
              );

              const jointDummy = { t: 0 };
              timeline.to(
                jointDummy,
                {
                  t: 1,
                  duration: durationInSeconds,
                  ease: "power1.inOut",
                  onUpdate: () => {
                    const interpolatedQuat =
                      new THREE.Quaternion().slerpQuaternions(
                        startJointQuat,
                        endJointQuat,
                        jointDummy.t
                      );
                    const interpolatedEuler =
                      new THREE.Euler().setFromQuaternion(
                        interpolatedQuat,
                        currentJoint.visualMesh.rotation.order
                      );

                    updateJointRotation(currentJoint.id, interpolatedEuler);
                  },
                },
                `segment-${i}`
              );
            } else {
              console.warn(
                `GSAP Animation: Joint or visual mesh not found for ID ${startJointState.jointId}. Cannot animate rotation.`
              );
            }
          }
        });

        if (i < capturedAnimationStates.length - 2) {
          timeline.addLabel(`delay-${i + 1}`, `+=${durationInSeconds}`);
          timeline.to({}, { duration: delayInSeconds }, `delay-${i + 1}`);
        }
      }

      animationTimelineRef.current = timeline;

      timeline.play();
    },
    [
      capturedAnimationStates,
      camera,
      controls,
      joints,
      updateJointRotation,
      stopAnimation,
    ]
  );

  const applyAnimationStatesFromData = useCallback(
    (loadedAnimationStatesData) => {
      if (
        !camera ||
        !controls ||
        !joints ||
        !updateJointRotation ||
        !setCapturedAnimationStates
      ) {
        console.error(
          "applyAnimationStatesFromData: Essential components or setters are missing."
        );
        return;
      }

      console.log(
        `applyAnimationStatesFromData: Starting to apply ${loadedAnimationStatesData.length} animation states from loaded data.`
      );

      stopAnimation();

      const newAnimationStates = loadedAnimationStatesData
        .map((stateData) => {
          try {
            const cameraPoseData = JSON.parse(
              stateData.camera_pose_json || "{}"
            );
            const jointStatesData = JSON.parse(
              stateData.joint_states_json || "[]"
            );

            const cameraPose = {
              position: new THREE.Vector3(
                cameraPoseData.position.x,
                cameraPoseData.position.y,
                cameraPoseData.position.z
              ),
              target: new THREE.Vector3(
                cameraPoseData.target.x,
                cameraPoseData.target.y,
                cameraPoseData.target.z
              ),
              quaternion: new THREE.Quaternion(
                cameraPoseData.quaternion._x,
                cameraPoseData.quaternion._y,
                cameraPoseData.quaternion._z,
                cameraPoseData.quaternion._w
              ),
            };

            const jointStates = jointStatesData.map((jointStateData) => {
              const rotationEuler = new THREE.Euler(
                jointStateData.rotation._x || 0,
                jointStateData.rotation._y || 0,
                jointStateData.rotation._z || 0,
                jointStateData.rotation._order || "XYZ"
              );
              return {
                jointId: jointStateData.jointId,
                rotation: rotationEuler,
              };
            });

            return {
              id: stateData.uuid,
              name: stateData.name || `State ${stateData.uuid.substring(0, 4)}`,
              cameraPose: cameraPose,
              jointStates: jointStates,
            };
          } catch (error) {
            console.error(
              `applyAnimationStatesFromData: Failed to parse or transform animation state data for UUID ${stateData.uuid}:`,
              error
            );
            return null;
          }
        })
        .filter((state) => state !== null);

      setCapturedAnimationStates(newAnimationStates);

      console.log(
        `applyAnimationStatesFromData: Applied ${newAnimationStates.length} animation states from loaded data.`
      );

      if (newAnimationStates.length > 0) {
        setTimeout(() => {
          restoreAnimationState(newAnimationStates[0]);
        }, 50);
      }
    },
    [
      stopAnimation,
      setCapturedAnimationStates,
      restoreAnimationState,
      camera,
      controls,
      joints,
      updateJointRotation,
    ]
  );

  useEffect(() => {
    return () => {
      if (animationTimelineRef.current) {
        animationTimelineRef.current.kill();
        animationTimelineRef.current = null;
      }
    };
  }, []);

  return {
    capturedAnimationStates,
    applyAnimationStatesFromData,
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
  };
};

export default useAnimationData;
