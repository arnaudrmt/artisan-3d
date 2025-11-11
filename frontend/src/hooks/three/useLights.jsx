// src/hooks/three/useLights.jsx

import { useState, useEffect, useCallback } from "react";
import * as THREE from "three";
import { v4 as uuidv4 } from "uuid";

const disposeLight = (light) => {
  if (!light) return;

  if (light.dispose) {
    light.dispose();
  }
};

const useLights = ({ scene }) => {
  const [lights, setLights] = useState([]);

  const getLightById = useCallback(
    (lightId) => {
      return lights.find((light) => light.uuid === lightId);
    },
    [lights]
  );

  const updateLightProperty = useCallback((lightId, property, value) => {
    setLights((prevLights) => {
      return prevLights.map((light) => {
        if (light.uuid === lightId) {
          const updatedLight = light;

          if (property === "x" || property === "y" || property === "z") {
            if (updatedLight.position) {
              updatedLight.position[property] = value;
            }
          } else if (
            property === "targetX" ||
            property === "targetY" ||
            property === "targetZ"
          ) {
            if (updatedLight.target && updatedLight.target.position) {
              const targetProperty = property
                .replace("target", "")
                .toLowerCase();
              updatedLight.target.position[targetProperty] = value;
            }
          } else if (property === "name") {
            updatedLight.name = value;
          } else if (property === "intensity") {
            updatedLight.intensity = value;
          } else if (property === "color") {
            if (updatedLight.color) {
              updatedLight.color.set(value);
            }
          } else if (
            property === "skyColor" &&
            updatedLight.isHemisphereLight
          ) {
            if (updatedLight.color) {
              updatedLight.color.set(value);
            }
          } else if (
            property === "groundColor" &&
            updatedLight.isHemisphereLight
          ) {
            if (updatedLight.groundColor) {
              updatedLight.groundColor.set(value);
            }
          } else if (
            property === "distance" &&
            (updatedLight.isPointLight || updatedLight.isSpotLight)
          ) {
            updatedLight.distance = value;
          } else if (property === "angle" && updatedLight.isSpotLight) {
            updatedLight.angle = value;
          } else if (property === "penumbra" && updatedLight.isSpotLight) {
            updatedLight.penumbra = value;
          }

          return updatedLight;
        }
        return light;
      });
    });
  }, []);

  const applyLightsFromData = useCallback(
    (loadedLightsData) => {
      if (!scene) {
        console.error("Scene is not available to set lights.");
        return;
      }

      lights.forEach((light) => {
        if (scene.getObjectById(light.id)) {
          scene.remove(light);
          if (
            light.target &&
            light.target.isObject3D &&
            light.target.parent === scene
          ) {
            scene.remove(light.target);
          }
        }
        disposeLight(light);
      });

      const newLights = [];

      loadedLightsData.forEach((lightData) => {
        let newLight = null;
        const lightPosition = new THREE.Vector3(
          lightData.position.x,
          lightData.position.y,
          lightData.position.z
        );
        const lightColor = new THREE.Color(
          lightData.color !== undefined ? lightData.color : 0xffffff
        );

        switch (lightData.type) {
          case "AmbientLight":
            newLight = new THREE.AmbientLight(lightColor, lightData.intensity);
            break;
          case "DirectionalLight":
            newLight = new THREE.DirectionalLight(
              lightColor,
              lightData.intensity
            );
            newLight.position.copy(lightPosition);
            if (!newLight.target) {
              newLight.target = new THREE.Object3D();
            }
            newLight.target.position.set(
              lightData.target.position.x,
              lightData.target.position.y,
              lightData.target.position.z
            );
            scene.add(newLight.target);
            break;
          case "PointLight":
            newLight = new THREE.PointLight(
              lightColor,
              lightData.intensity,
              lightData.distance,
              lightData.decay
            );
            newLight.position.copy(lightPosition);
            break;
          case "SpotLight":
            newLight = new THREE.SpotLight(
              lightColor,
              lightData.intensity,
              lightData.distance,
              lightData.angle,
              lightData.penumbra,
              lightData.decay
            );
            newLight.position.copy(lightPosition);
            if (!newLight.target) {
              newLight.target = new THREE.Object3D();
            }
            newLight.target.position.set(
              lightData.target.position.x,
              lightData.target.position.y,
              lightData.target.position.z
            );
            scene.add(newLight.target);
            break;
          case "HemisphereLight":
            const skyColor = new THREE.Color(
              lightData.skyColor !== undefined ? lightData.skyColor : 0xffffbb
            );
            const groundColor = new THREE.Color(
              lightData.groundColor !== undefined
                ? lightData.groundColor
                : 0x080820
            );
            newLight = new THREE.HemisphereLight(
              skyColor,
              groundColor,
              lightData.intensity
            );
            newLight.position.copy(lightPosition);
            break;
          default:
            console.warn(
              `Unknown light type in loaded data: ${lightData.type}. Skipping.`
            );
            return;
        }

        newLight.uuid = lightData.uuid || uuidv4();
        newLight.name =
          lightData.name ||
          `${lightData.type} ${newLight.uuid.substring(0, 4)}`;

        scene.add(newLight);
        newLights.push(newLight);
      });

      setLights(newLights);

      console.log(`Loaded ${newLights.length} lights into the scene.`);
    },
    [scene, lights]
  );

  const addLight = useCallback(
    (type = "DirectionalLight", properties = {}) => {
      if (!scene) {
        console.error("Scene is not available to add light.");
        return null;
      }

      let newLight;
      switch (type) {
        case "AmbientLight":
          newLight = new THREE.AmbientLight(
            properties.color || 0xffffff,
            properties.intensity || 0.5
          );
          break;
        case "DirectionalLight":
          newLight = new THREE.DirectionalLight(
            properties.color || 0xffffff,
            properties.intensity || 1
          );
          newLight.position.set(
            properties.x || 10,
            properties.y || 10,
            properties.z || 10
          );
          newLight.target.position.set(0, 0, 0);
          scene.add(newLight.target);
          break;
        case "PointLight":
          newLight = new THREE.PointLight(
            properties.color || 0xffffff,
            properties.intensity || 1,
            properties.distance || 0,
            properties.decay || 2
          );
          newLight.position.set(
            properties.x || 0,
            properties.y || 5,
            properties.z || 0
          );
          break;
        case "SpotLight":
          newLight = new THREE.SpotLight(
            properties.color || 0xffffff,
            properties.intensity || 1,
            properties.distance || 0,
            properties.angle || Math.PI * 0.1,
            properties.penumbra || 0,
            properties.decay || 2
          );
          newLight.position.set(
            properties.x || 0,
            properties.y || 10,
            properties.z || 0
          );
          newLight.target.position.set(
            properties.targetX || 0,
            properties.targetY || 0,
            properties.targetZ || 0
          );
          scene.add(newLight.target);
          break;
        case "HemisphereLight":
          newLight = new THREE.HemisphereLight(
            properties.skyColor || 0xffffbb,
            properties.groundColor || 0x080820,
            properties.intensity || 0.5
          );
          newLight.position.set(
            properties.x || 0,
            properties.y || 10,
            properties.z || 0
          );
          break;
        default:
          console.warn(
            `Unknown light type: ${type}. Defaulting to DirectionalLight.`
          );
          newLight = new THREE.DirectionalLight(
            properties.color || 0xffffff,
            properties.intensity || 1
          );
          newLight.position.set(
            properties.x || 10,
            properties.y || 10,
            properties.z || 10
          );
          newLight.target.position.set(0, 0, 0);
          scene.add(newLight.target);
          break;
      }

      newLight.name =
        properties.name || `${type} ${newLight.uuid.substring(0, 4)}`;

      scene.add(newLight);

      setLights((prevLights) => [...prevLights, newLight]);

      return newLight;
    },
    [scene]
  );

  const removeLight = useCallback(
    (lightToRemove) => {
      if (!scene || !lightToRemove) {
        console.error("Scene or light not available to remove.");
        return;
      }

      setLights((prevLights) =>
        prevLights.filter((light) => {
          if (light === lightToRemove || light.uuid === lightToRemove.uuid) {
            if (scene.getObjectById(light.id)) {
              scene.remove(light);
              if (
                light.target &&
                light.target.isObject3D &&
                light.target.parent === scene
              ) {
                scene.remove(light.target);
              }
            }
            disposeLight(light);
            return false;
          }
          return true;
        })
      );
    },
    [scene]
  );

  useEffect(() => {
    const currentLights = lights;
    return () => {
      if (scene && currentLights.length > 0) {
        currentLights.forEach((light) => {
          if (scene.getObjectById(light.id)) {
            scene.remove(light);
            if (
              light.target &&
              light.target.isObject3D &&
              light.target.parent === scene
            ) {
              scene.remove(light.target);
            }
          }
          disposeLight(light);
        });
      }
      setLights([]);
    };
  }, [scene]);

  return {
    lights,
    applyLightsFromData,
    addLight,
    removeLight,
    updateLightProperty,
    getLightById,
  };
};

export default useLights;
