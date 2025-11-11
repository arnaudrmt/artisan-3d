// src/components/dashboards/ObjectTreeDashboard.jsx

import React, { useState, useEffect } from "react";
import "./ObjectTreeDashboard.css";
import {
  IoIosArrowDown,
  IoIosCube,
  IoMdGrid,
  IoMdFlashlight,
  IoIosCamera,
  IoIosImages,
} from "react-icons/io";

const TreeNode = ({
  node,
  onSelectObjectFromTree,
  selectedObjectsRef,
  selectionChangeCounter,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const hasChildren = node.children && node.children.length > 0;

  let objectType = <IoIosCube />;
  if (node.isMesh) objectType = <IoMdGrid />;
  else if (node.isLight) objectType = <IoMdFlashlight />;
  else if (node.isCamera) objectType = <IoIosCamera />;
  else if (node.isGroup) objectType = <IoIosImages />;

  const [isSelected, setIsSelected] = useState(false);

  useEffect(() => {
    const nodeIsSelectedMesh =
      node.isMesh && selectedObjectsRef.current.includes(node);
    setIsSelected(nodeIsSelectedMesh);
    return () => {
      setIsSelected(false);
    };
  }, [selectedObjectsRef.current, node, selectionChangeCounter]);

  const handleNodeClick = (event) => {
    onSelectObjectFromTree(node, event);

    event.preventDefault();
    const isSelectionClick =
      event.button === 0 && (event.metaKey || event.ctrlKey);
    if (hasChildren && !isSelectionClick) {
      setIsCollapsed(!isCollapsed);
    }
  };

  const nodeHeaderClass = `node-header ${isSelected ? "selected-node" : ""}`;

  return (
    <li className="tree-node">
      <div
        className={nodeHeaderClass}
        onClick={handleNodeClick}
        onContextMenu={(e) => e.preventDefault()}
      >
        {hasChildren && (
          <span
            className={`collapse-indicator ${isCollapsed ? "" : "expanded"}`}
          >
            <IoIosArrowDown />
          </span>
        )}
        <span className="node-name">
          {objectType} {node.name || `Unnamed ${objectType}`}
        </span>
      </div>
      {hasChildren && !isCollapsed && (
        <ul className="node-children">
          {node.children.map((child) => (
            <TreeNode
              key={child.uuid}
              node={child}
              onSelectObjectFromTree={onSelectObjectFromTree}
              selectedObjectsRef={selectedObjectsRef}
              selectionChangeCounter={selectionChangeCounter}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const ObjectTreeDashboard = ({
  model,
  onSelectObjectFromTree,
  selectedObjectsRef,
  selectionChangeCounter,
}) => {
  return (
    <div className="ObjectTreeDashboard">
      <div className="dashboard-section">
        {model ? (
          <ul className="object-tree-root">
            <TreeNode
              node={model}
              onSelectObjectFromTree={onSelectObjectFromTree}
              selectedObjectsRef={selectedObjectsRef}
              selectionChangeCounter={selectionChangeCounter}
            />
          </ul>
        ) : (
          <p className="no-model-text">Load a model to see the object tree.</p>
        )}
      </div>
    </div>
  );
};

export default ObjectTreeDashboard;
