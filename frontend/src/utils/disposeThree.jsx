// src/components/utils/disposeThree.jsx

export const disposeModel = (model) => {
  if (!model) return;
  model.traverse((child) => {
    if (child.isMesh) {
      if (child.geometry) {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((material) => material.dispose());
        } else {
          child.material.dispose();
        }
      }
    }
  });
};

export const disposeWireframe = (wireframeMesh) => {
  if (!wireframeMesh) return;
  if (wireframeMesh.material) {
    wireframeMesh.material.dispose();
  }
};

export const disposeMesh = (mesh) => {
  if (!mesh || !mesh.isMesh) return;

  if (mesh.geometry) {
    mesh.geometry.dispose();
  }

  if (mesh.material) {
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((material) => {
        if (material) material.dispose();
      });
    } else {
      mesh.material.dispose();
    }
  }
};
