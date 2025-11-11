// src/components/dashboards/JointDashboard.jsx

import "./JointDashboard.css";
import * as THREE from "three";
import { IoIosArrowDown } from "react-icons/io";
import useCollapseState from "../../hooks/ux/useCollapseState";

const JointDashboard = ({
  joints,
  activeJoint,
  updateJointRotation,
  addObjectToJoint,
  removeObjectFromJoint,
  updateJointProperty,
  selectedObjectsRef,
  removeJoint,
}) => {
  const { collapsedStateMap, toggleNodeCollapse } = useCollapseState();

  const radToDeg = (rad) => THREE.MathUtils.radToDeg(rad);
  const degToRad = (deg) => THREE.MathUtils.degToRad(deg);

  const handleAddSelectedToJoint = () => {
    if (!activeJoint) {
      console.warn("No joint selected to add objects to.");
      return;
    }
    const selectedObjects = selectedObjectsRef.current;
    if (!selectedObjects || selectedObjects.length === 0) {
      console.warn("No objects currently selected to add.");
      return;
    }
    selectedObjects.forEach((obj) => {
      addObjectToJoint(activeJoint.id, obj);
    });
  };

  const handleRemoveSelectedFromJoint = () => {
    if (!activeJoint) {
      console.warn("No joint selected to remove objects from.");
      return;
    }
    const selectedObjects = selectedObjectsRef.current;
    if (!selectedObjects || selectedObjects.length === 0) {
      console.warn("No objects currently selected to remove.");
      return;
    }
    selectedObjects.forEach((obj) => {
      removeObjectFromJoint(activeJoint.id, obj.name);
    });
  };

  const handleResetRotation = (joint) => {
    if (joint && updateJointRotation) {
      const newRotation = new THREE.Euler(0, 0, 0);
      updateJointRotation(joint.id, newRotation);
    }
  };

  const handlePropertyChange = (joint, property, value) => {
    if (updateJointProperty) {
      updateJointProperty(joint.id, property, value);
    }
  };

  return (
    <div className="JointDashboard">
      <div className="config-list">
        {joints.length > 0 ? (
          joints.map((joint) => (
            <div key={joint.id} className="collapsible-section">
              <button
                className="collapser-button"
                onClick={() => toggleNodeCollapse(joint.id)}
              >
                <div
                  className={`collapsing-icon-${collapsedStateMap[joint.id]}`}
                >
                  <IoIosArrowDown />
                </div>
                {joint.name}
              </button>

              {!(collapsedStateMap[joint.id] ?? true) && (
                <>
                  <div className="config-item">
                    <span>Nom</span>
                    <input
                      className="menu-input"
                      type="text"
                      value={joint.name || ""}
                      onChange={(e) =>
                        handlePropertyChange(joint, "name", e.target.value)
                      }
                    />
                  </div>
                  <div className="config-item">
                    <span>Objects</span>
                    <p className="menu-input">
                      {joint.linkedObjectsData.length}
                    </p>
                  </div>
                  <div className="config-item">
                    <span>Rotation X</span>
                    <input
                      type="number"
                      className="menu-input"
                      min="-180"
                      max="180"
                      step="0.1"
                      value={joint.rotation.x ? radToDeg(joint.rotation.x) : 0}
                      onChange={(e) => {
                        const newDegreeValue = parseFloat(e.target.value);
                        const newRotation = new THREE.Euler(
                          degToRad(newDegreeValue),
                          joint.rotation.y || 0,
                          joint.rotation.z || 0
                        );
                        updateJointRotation(joint.id, newRotation);
                      }}
                    />
                  </div>
                  <div className="config-item">
                    <span>Rotation Y</span>
                    <input
                      type="number"
                      className="menu-input"
                      min="-180"
                      max="180"
                      step="0.1"
                      value={joint.rotation.y ? radToDeg(joint.rotation.y) : 0}
                      onChange={(e) => {
                        const newDegreeValue = parseFloat(e.target.value);
                        const newRotation = new THREE.Euler(
                          joint.rotation.x || 0,
                          degToRad(newDegreeValue),
                          joint.rotation.z || 0
                        );
                        updateJointRotation(joint.id, newRotation);
                      }}
                    />
                  </div>
                  <div className="config-item">
                    <span>Rotation Z</span>
                    <input
                      type="number"
                      className="menu-input"
                      min="-180"
                      max="180"
                      step="0.1"
                      value={joint.rotation.z ? radToDeg(joint.rotation.z) : 0}
                      onChange={(e) => {
                        const newDegreeValue = parseFloat(e.target.value);
                        const newRotation = new THREE.Euler(
                          joint.rotation.x || 0,
                          joint.rotation.y || 0,
                          degToRad(newDegreeValue)
                        );
                        updateJointRotation(joint.id, newRotation);
                      }}
                    />
                  </div>
                  <button
                    onClick={(e) => handleResetRotation(joint)}
                    className="danger-button"
                  >
                    Réinitialiser la rotation (0,0,0)
                  </button>
                  <button
                    onClick={(e) => removeJoint(joint.id)}
                    className="danger-button"
                  >
                    Supprimer le joint
                  </button>
                </>
              )}
            </div>
          ))
        ) : (
          <p className="no-joints-text">
            Aucune articulation dans cette scene.
          </p>
        )}
      </div>
    </div>
  );
};

export default JointDashboard;
