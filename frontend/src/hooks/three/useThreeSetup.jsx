// src/hooks/three/useThreeSetup.jsx

import { useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader";

import "../../../node_modules/ccapture.js/build/CCapture.min.js";
import "../../../node_modules/ccapture.js/src/webm-writer-0.2.0";

const useThreeSetup = (mountRef, hdriName) => {
  const sceneRef = useRef(new THREE.Scene());
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const animationFrameIdRef = useRef(null);
  const isAnimatingRef = useRef(false);

  const [isThreeReady, setIsThreeReady] = useState(false);

  const currentEnvironmentMapRef = useRef(null);

  const [capturer, setCapturer] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const startRecording = () => {
    const newCapturer = new CCapture({
      format: "webm",
      framerate: 60,
      name: "my-animation",
      verbose: true,
    });

    newCapturer.start();
    setCapturer(newCapturer);
    setIsRecording(true);
    console.log("Recording started!");
  };

  const stopRecording = () => {
    if (capturer) {
      capturer.stop();
      capturer.save();
      setIsRecording(false);
      setCapturer(null);
      console.log("Recording stopped and saved!");
    }
  };

  useEffect(() => {
    if (!mountRef.current) {
      console.error("Mount point not found!");
      if (isThreeReady) setIsThreeReady(false);
      return;
    }

    const containerWidth = mountRef.current.clientWidth;
    const containerHeight = mountRef.current.clientHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    rendererRef.current = renderer;
    const canvasElement = renderer.domElement;

    renderer.setSize(containerWidth, containerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    if (!mountRef.current.contains(canvasElement)) {
      try {
        mountRef.current.appendChild(canvasElement);
      } catch (error) {
        console.error("Error appending canvas:", error);
      }
    }

    cameraRef.current = new THREE.PerspectiveCamera(
      50,
      containerWidth / containerHeight,
      0.01,
      1000
    );
    cameraRef.current.position.z = 5;

    controlsRef.current = new OrbitControls(
      cameraRef.current,
      renderer.domElement
    );
    controlsRef.current.enableDamping = true;
    controlsRef.current.dampingFactor = 0.05;
    controlsRef.current.screenSpacePanning = true;

    const animate = () => {
      animationFrameIdRef.current = requestAnimationFrame(animate);

      if (controlsRef.current) {
        controlsRef.current.update();
      }
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        if (isRecording && capturer) {
          capturer.capture(renderer.domElement);
        }
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    if (!isAnimatingRef.current) {
      animate();
      isAnimatingRef.current = true;
    }

    const handleResize = () => {
      if (cameraRef.current && rendererRef.current && mountRef.current) {
        const newWidth = mountRef.current.clientWidth;
        const newHeight = mountRef.current.clientHeight;
        cameraRef.current.aspect = newWidth / newHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(newWidth, newHeight);
        console.log(`Resized to ${newWidth}x${newHeight}`);
      }
    };
    window.addEventListener("resize", handleResize);

    if (isThreeReady === false) setIsThreeReady(true);
    console.log("Three.js setup complete.");

    return () => {
      if (isThreeReady) setIsThreeReady(false);
      window.removeEventListener("resize", handleResize);

      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }
      isAnimatingRef.current = false;

      if (controlsRef.current) {
        controlsRef.current.dispose();
        controlsRef.current = null;
      }

      if (currentEnvironmentMapRef.current) {
        currentEnvironmentMapRef.current.dispose();
        currentEnvironmentMapRef.current = null;
      }

      const canvasToRemove = rendererRef.current
        ? rendererRef.current.domElement
        : null;

      if (mountRef.current && canvasToRemove) {
        try {
          if (mountRef.current.contains(canvasToRemove)) {
            mountRef.current.removeChild(canvasToRemove);
          }
        } catch (error) {
          console.error("Cleanup: Error removing canvas from DOM:", error);
        }
      } else {
        if (!mountRef.current) {
        }
      }

      if (rendererRef.current) {
        rendererRef.current.dispose();
      }

      rendererRef.current = null;
    };
  }, [mountRef]);

  useEffect(() => {
    if (!isThreeReady || !sceneRef.current || !rendererRef.current) {
      return;
    }

    if (!hdriName) {
      if (sceneRef.current) {
        sceneRef.current.environment = null;
        if (currentEnvironmentMapRef.current) {
          currentEnvironmentMapRef.current.dispose();
          currentEnvironmentMapRef.current = null;
        }
      }
      return;
    }

    console.log(`Attempting to load HDRI: /hdr/${hdriName}`);

    if (currentEnvironmentMapRef.current) {
      currentEnvironmentMapRef.current.dispose();
      currentEnvironmentMapRef.current = null;
    }

    const pmremGenerator = new THREE.PMREMGenerator(rendererRef.current);
    pmremGenerator.compileEquirectangularShader();

    const envMapLoader = new RGBELoader();
    envMapLoader.load(
      `/hdris/${hdriName}.hdr`,
      (environmentMap) => {
        const envMap =
          pmremGenerator.fromEquirectangular(environmentMap).texture;

        sceneRef.current.environment = envMap;

        currentEnvironmentMapRef.current = envMap;

        environmentMap.dispose();
        pmremGenerator.dispose();

        console.log(`HDRI loaded and applied: ${hdriName}`);
      },
      undefined,
      (error) => {
        console.error(`Error loading HDRI: /hdr/${hdriName}`, error);
        if (sceneRef.current) {
          sceneRef.current.environment = null;
        }
        if (currentEnvironmentMapRef.current) {
          currentEnvironmentMapRef.current.dispose();
          currentEnvironmentMapRef.current = null;
        }
      }
    );

    return () => {};
  }, [hdriName, isThreeReady, sceneRef, rendererRef]);

  return {
    scene: sceneRef.current,
    camera: cameraRef.current,
    renderer: rendererRef.current,
    controls: controlsRef.current,
    domElement: rendererRef.current?.domElement,
    isThreeReady,
    isRecording,
    startRecording,
    stopRecording,
  };
};

export default useThreeSetup;
