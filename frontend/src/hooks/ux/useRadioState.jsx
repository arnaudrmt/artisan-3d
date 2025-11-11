// src/hooks/ux/useRadioState.jsx

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "radioState";

function useRadioState(componentId) {
  const [selectedRadioMap, setSelectedRadioMap] = useState(() => {
    const storageKeyForComponent = `${STORAGE_KEY}-${componentId}`;
    const storedState = localStorage.getItem(storageKeyForComponent);
    return storedState ? JSON.parse(storedState) : {};
  });

  useEffect(() => {
    const storageKeyForComponent = `${STORAGE_KEY}-${componentId}`;

    localStorage.setItem(
      storageKeyForComponent,
      JSON.stringify(selectedRadioMap)
    );

    return () => {
      localStorage.removeItem(storageKeyForComponent);
    };
  }, [selectedRadioMap, componentId]);

  const toggleNodeRadio = useCallback((nodeId) => {
    setSelectedRadioMap((prevState) => {
      const keyExists = prevState.hasOwnProperty(nodeId);
      let newStateForThisNode = !keyExists ? true : !prevState[nodeId];

      return {
        ...prevState,
        [nodeId]: newStateForThisNode,
      };
    });
  }, []);

  return {
    selectedRadioMap,
    toggleNodeRadio,
  };
}

export default useRadioState;
