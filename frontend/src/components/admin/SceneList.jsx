// src/components/admin/SceneList.jsx

import React, { useState, useEffect } from "react";
import "./SceneList.css";
import { IoMdTrash } from "react-icons/io";

const SceneList = ({ onLoadScene }) => {
  const [scenes, setScenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchScenes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("http://localhost:3001/api/scenes");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch scenes");
      }
      const data = await response.json();
      setScenes(data);
    } catch (err) {
      console.error("Error fetching scenes:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScenes();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    try {
      return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (e) {
      console.error("Error formatting date:", dateString, e);
      return dateString;
    }
  };

  if (loading) {
    return <div className="scene-list-status">Loading scenes...</div>;
  }

  if (error) {
    return (
      <div className="scene-list-status error">
        Error loading scenes: {error}
      </div>
    );
  }

  const handleRowClick = (sceneId) => {
    if (onLoadScene) {
      onLoadScene(sceneId);
    }
  };

  const deleteScene = async (sceneId) => {
    if (typeof sceneId !== "number" || sceneId <= 0) {
      console.error("Invalid scene ID provided for deletion:", sceneId);
      return { success: false, message: "Invalid scene ID." };
    }

    const url = `http://localhost:3001/api/scenes/${sceneId}`;

    try {
      console.log(`Attempting to delete scene with ID: ${sceneId}`);
      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error(
          `Failed to delete scene ${sceneId}:`,
          response.status,
          responseData.error
        );
        if (response.status === 404) {
          return {
            success: false,
            message: responseData.error || "Scene not found.",
          };
        }
        if (response.status === 400) {
          return {
            success: false,
            message: responseData.error || "Invalid request.",
          };
        }
        return {
          success: false,
          message:
            responseData.error ||
            `Error deleting scene (Status: ${response.status})`,
        };
      }

      console.log(
        `Scene ${sceneId} deleted successfully:`,
        responseData.message
      );
      return {
        success: true,
        message: responseData.message || "Scene deleted successfully.",
      };
    } catch (error) {
      console.error(
        `Network or unexpected error while deleting scene ${sceneId}:`,
        error
      );
      return { success: false, message: `An error occurred: ${error.message}` };
    }
  };

  const handleDeleteAction = async (scene) => {
    if (
      !window.confirm(
        `Êtes-vous sur de vouloir supprimer la scene ${scene.name} ?`
      )
    ) {
      return;
    }

    const sceneId = scene.id;

    const result = await deleteScene(sceneId);

    if (result.success) {
      setScenes((prevScenes) =>
        prevScenes.filter((scene) => scene.id !== sceneId)
      );
      console.log(`Scene with ID ${sceneId} removed from state.`);
    } else {
      console.error("Error during scene deletion process:", result.message);
      alert(`Failed to delete scene: ${result.message}`);
    }
  };

  return (
    <>
      <div className="title-section">
        <h3>Scènes Enregistrées</h3>
        <a
          className="create-scene-button"
          href="http://localhost:5173/model-manager"
          target="_blank"
          rel="noopener noreferrer"
        >
          +
        </a>
      </div>
      {scenes.length === 0 ? (
        <p
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "3rem",
            fontWeight: "bold",
          }}
        >
          Aucune scene enregistrées.
        </p>
      ) : (
        <div className="scene-container">
          <table className="scene-table">
            <thead className="scene-table-head">
              <tr>
                <th className="scene-name-column">Nom</th>
                <th className="scene-model-column">Model</th>
                <th className="scene-hdri-column">Hdri</th>
                <th className="scene-last_updated-column">
                  Dernière mise à jour
                </th>
                <th className="scene-created_at-column">Date de création</th>
                <th className="scene-action-column"></th>
              </tr>
            </thead>
            <tbody className="scene-table-body">
              {scenes.map((scene) => (
                <tr key={scene.id}>
                  <td
                    onClick={() => handleRowClick(scene.id)}
                    className="scene-name-column"
                  >
                    {scene.name}
                  </td>
                  <td
                    onClick={() => handleRowClick(scene.id)}
                    className="scene-model-column"
                  >
                    {scene.model_name}
                  </td>
                  <td
                    onClick={() => handleRowClick(scene.id)}
                    className="scene-hdri-column"
                  >
                    {scene.hdri_name}
                  </td>
                  <td
                    onClick={() => handleRowClick(scene.id)}
                    className="scene-last_updated-column"
                  >
                    {formatDate(scene.updated_at)}
                  </td>
                  <td
                    onClick={() => handleRowClick(scene.id)}
                    className="scene-created_at-column"
                  >
                    {formatDate(scene.created_at)}
                  </td>
                  <td className="scene-action-column">
                    <button
                      onClick={(e) => {
                        e.stopPropagation;
                        handleDeleteAction(scene);
                      }}
                    >
                      <IoMdTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default SceneList;
