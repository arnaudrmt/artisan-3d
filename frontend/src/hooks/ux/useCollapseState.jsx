// src/hooks/ux/useCollapseState.jsx

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "collapseState";

function useCollapseState(componentId) {
  const [collapsedStateMap, setCollapsedStateMap] = useState(() => {
    const storageKeyForComponent = `${STORAGE_KEY}-${componentId}`;
    const storedState = localStorage.getItem(storageKeyForComponent);
    return storedState ? JSON.parse(storedState) : {};
  });

  useEffect(() => {
    const storageKeyForComponent = `${STORAGE_KEY}-${componentId}`;

    localStorage.setItem(
      storageKeyForComponent,
      JSON.stringify(collapsedStateMap)
    );

    return () => {
      localStorage.removeItem(storageKeyForComponent);
    };
  }, [collapsedStateMap, componentId]);

  const toggleNodeCollapse = useCallback((nodeId) => {
    setCollapsedStateMap((prevState) => {
      const keyExists = prevState.hasOwnProperty(nodeId);
      let newStateForThisNode = !keyExists ? false : !prevState[nodeId];

      return {
        ...prevState,
        [nodeId]: newStateForThisNode,
      };
    });
  }, []);

  return {
    collapsedStateMap,
    toggleNodeCollapse,
  };
}

export default useCollapseState;
