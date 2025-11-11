// src/hooks/models/useModelLoading.js

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { disposeModel } from "../../utils/disposeThree";

const useModelLoading = ({
  scene,
  camera,
  controls,
  modelName,
  isThreeReady,
  renderer,
}) => {
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [currentModel, setCurrentModel] = useState(null);

  useEffect(() => {
    if (
      !modelName ||
      !isThreeReady ||
      !scene ||
      !camera ||
      !controls ||
      !renderer
    ) {
      setIsLoading(false);
      setLoadingProgress(0);
      return;
    }

    if (currentModel) {
      if (scene && scene.children.includes(currentModel)) {
        scene.remove(currentModel);
      }
      disposeModel(currentModel);
    }

    setCurrentModel(null);
    setIsLoading(true);
    setLoadingProgress(0);

    const loader = new GLTFLoader();
    const modelBaseDir = `/models/${modelName}/`;
    loader.setPath(modelBaseDir);

    loader.load(
      "scene.gltf",
      function (gltf) {
        const model = gltf.scene;

        setCurrentModel(model);

        const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

        const bodyMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x000000,
          metalness: 0.9,
          roughness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          envMapIntensity: 3.0,
          anisotropy: maxAnisotropy,
        });

        const chromeMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          metalness: 1.0,
          roughness: 0.05,
          envMapIntensity: 3.0,
          anisotropy: maxAnisotropy,
        });

        const carbonMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x111111,
          metalness: 0.0,
          roughness: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          envMapIntensity: 3.0,
          anisotropy: maxAnisotropy,
        });

        const glassMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x000000,
          metalness: 0,
          roughness: 0,
          transmission: 0.9,
          transparent: true,
          opacity: 0.7,
          anisotropy: maxAnisotropy,
        });

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (
              child.name.includes("_rf_") ||
              child.name.includes("_lf_") ||
              child.name.includes("_rr_") ||
              child.name.includes("_lr_")
            ) {
              if (child.name.includes("window")) child.material = glassMaterial;
              else if (child.name.includes("wheel"))
                child.material = chromeMaterial;
              else if (child.name.includes("carbon")) {
                child.material = carbonMaterial;
              } else {
                child.material = bodyMaterial;
              }
            }
            if (child.material.map) {
              child.material.map.anisotropy = maxAnisotropy;
              child.material.map.minFilter = THREE.LinearFilter;
              child.material.map.magFilter = THREE.LinearFilter;
            }
          }
        });

        scene.add(model);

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

        if (controls) {
          controls.target.copy(center);
          controls.update();
        }

        setLoadingProgress(100);
        setTimeout(() => {
          setIsLoading(false);
          setLoadingProgress(0);
        }, 300);
      },

      function (xhr) {
        if (xhr.total > 0) {
          const progress = (xhr.loaded / xhr.total) * 100;
          setLoadingProgress(progress);
        }
      },

      function (error) {
        console.error(`An error happened loading model "${modelName}":`, error);
        setIsLoading(false);
        setLoadingProgress(0);
        setCurrentModel(null);
      }
    );

    return () => {
      if (currentModel) {
        disposeModel(currentModel);
      }
    };
  }, [modelName, isThreeReady, scene, camera, controls, renderer]);

  return { isLoading, loadingProgress, currentModel };
};

export default useModelLoading;
