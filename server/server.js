// server/server.js
import express from "express";
import cors from "cors";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json({ limit: "1000mb" }));

let db;

async function openDb() {
  db = await open({
    filename: "./database.sqlite",
    driver: sqlite3.Database,
  });
  console.log("Database opened successfully.");

  await db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS scenes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        model_name TEXT,
        hdri_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        scene_id INTEGER NOT NULL,
        uuid TEXT NOT NULL UNIQUE,
        name TEXT,
        type TEXT NOT NULL,
        color INTEGER,
        intensity REAL,
        distance REAL,
        decay REAL,
        angle REAL,
        penumbra REAL,
        sky_color INTEGER,
        ground_color INTEGER,
        position_x REAL,
        position_y REAL,
        position_z REAL,
        target_x REAL,
        target_y REAL,
        target_z REAL,
        FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS joints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        scene_id INTEGER NOT NULL,
        uuid TEXT NOT NULL UNIQUE,
        name TEXT,
        position_x REAL,
        position_y REAL,
        position_z REAL,
        rotation_x REAL,
        rotation_y REAL,
        rotation_z REAL,
        rotation_order TEXT,
        linked_objects_data_json TEXT,
        FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS animations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        scene_id INTEGER NOT NULL,
        uuid TEXT NOT NULL UNIQUE,
        name TEXT,
        camera_pose_json TEXT,
        joint_states_json TEXT,
        FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
    );
  `);
  console.log("Database tables checked/created.");
}

openDb().catch((err) => {
  console.error("Error opening database or creating tables:", err);
});

app.get("/api/scenes", async (req, res) => {
  if (!db) {
    return res.status(500).json({ error: "Database not initialized." });
  }

  console.log("Attempting to list all scenes.");

  try {
    const scenesList = await db.all(
      "SELECT id, name, model_name, hdri_name, created_at, updated_at FROM scenes ORDER BY updated_at DESC"
    );
    console.log(`Found ${scenesList.length} scenes.`);
    res.status(200).json(scenesList);
  } catch (error) {
    console.error("Error listing scenes:", error);
    res
      .status(500)
      .json({ error: "Failed to list scenes", details: error.message });
  }
});

app.get("/", (req, res) => {
  res.send("Server is running!");
});

app.post("/api/scenes", async (req, res) => {
  if (!db) {
    return res.status(500).json({ error: "Database not initialized." });
  }
  const { sceneName, modelName, hdriName, lights, joints, animationStates } =
    req.body;
  if (!sceneName || !lights || !joints || !animationStates) {
    return res
      .status(400)
      .json({ error: "Missing required scene data for save." });
  }
  console.log(`Attempting to save new scene: "${sceneName}"`);
  await db.exec("BEGIN TRANSACTION;");
  try {
    const result = await db.run(
      "INSERT INTO scenes (name, model_name, hdri_name) VALUES (?, ?, ?)",
      [sceneName, modelName || null, hdriName || null]
    );
    const sceneId = result.lastID;
    console.log(`New scene "${sceneName}" inserted with ID: ${sceneId}`);
    for (const light of lights) {
      if (
        !light.uuid ||
        !light.type ||
        light.position === undefined ||
        light.intensity === undefined
      ) {
        console.warn("Skipping invalid light data during save:", light);
        continue;
      }
      await db.run(
        `INSERT INTO lights (scene_id, uuid, name, type, color, intensity, distance, decay, angle, penumbra, sky_color, ground_color, position_x, position_y, position_z, target_x, target_y, target_z) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sceneId,
          light.uuid,
          light.name || null,
          light.type,
          light.color !== undefined ? light.color : null,
          light.intensity,
          light.distance !== undefined ? light.distance : null,
          light.decay !== undefined ? light.decay : null,
          light.angle !== undefined ? light.angle : null,
          light.penumbra !== undefined ? light.penumbra : null,
          light.skyColor !== undefined ? light.skyColor : null,
          light.groundColor !== undefined ? light.groundColor : null,
          light.position.x !== undefined ? light.position.x : null,
          light.position.y !== undefined ? light.position.y : null,
          light.position.z !== undefined ? light.position.z : null,
          light.target &&
          light.target.position &&
          light.target.position.x !== undefined
            ? light.target.position.x
            : null,
          light.target &&
          light.target.position &&
          light.target.position.y !== undefined
            ? light.target.position.y
            : null,
          light.target &&
          light.target.position &&
          light.target.position.z !== undefined
            ? light.target.position.z
            : null,
        ]
      );
    }
    console.log(`${lights.length} lights processed for save.`);
    for (const joint of joints) {
      if (
        !joint.id ||
        joint.position_x === undefined ||
        joint.position_y === undefined ||
        joint.position_z === undefined ||
        joint.rotation_x === undefined ||
        joint.rotation_y === undefined ||
        joint.rotation_z === undefined ||
        joint.linkedObjectsData === undefined
      ) {
        console.warn("Skipping invalid joint data during save:", joint);
        continue;
      }
      await db.run(
        `INSERT INTO joints (scene_id, uuid, name, position_x, position_y, position_z, rotation_x, rotation_y, rotation_z, rotation_order, linked_objects_data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sceneId,
          joint.id,
          joint.name || null,
          joint.position_x,
          joint.position_y,
          joint.position_z,
          joint.rotation_x,
          joint.rotation_y,
          joint.rotation_z,
          joint.rotation_order || null,
          JSON.stringify(joint.linkedObjectsData),
        ]
      );
    }
    console.log(`${joints.length} joints processed for save.`);
    for (const animationState of animationStates) {
      if (
        !animationState.id ||
        !animationState.cameraPose ||
        !animationState.jointStates
      ) {
        console.warn(
          "Skipping invalid animation state data during save:",
          animationState
        );
        continue;
      }
      await db.run(
        `INSERT INTO animations (scene_id, uuid, name, camera_pose_json, joint_states_json) VALUES (?, ?, ?, ?, ?)`,
        [
          sceneId,
          animationState.id,
          animationState.name || null,
          JSON.stringify(animationState.cameraPose),
          JSON.stringify(animationState.jointStates),
        ]
      );
    }
    console.log(
      `${animationStates.length} animation states processed for save.`
    );
    await db.exec("COMMIT;");
    console.log(`Scene "${sceneName}" (ID: ${sceneId}) saved successfully.`);
    res
      .status(201)
      .json({ message: "Scene saved successfully", sceneId: sceneId });
  } catch (error) {
    await db.exec("ROLLBACK;");
    console.error("Error saving new scene:", error);
    res
      .status(500)
      .json({ error: "Failed to save new scene", details: error.message });
  }
});

app.put("/api/scenes/:id", async (req, res) => {
  if (!db) {
    return res.status(500).json({ error: "Database not initialized." });
  }
  const sceneId = parseInt(req.params.id, 10);
  if (isNaN(sceneId)) {
    return res.status(400).json({ error: "Invalid scene ID format." });
  }
  const { sceneName, modelName, hdriName, lights, joints, animationStates } =
    req.body;
  if (!lights || !joints || !animationStates) {
    return res
      .status(400)
      .json({ error: "Missing required scene data for update." });
  }
  console.log(`Attempting to update scene with ID: ${sceneId}`);
  const existingScene = await db.get("SELECT id FROM scenes WHERE id = ?", [
    sceneId,
  ]);
  if (!existingScene) {
    console.warn(`Scene with ID ${sceneId} not found for update.`);
    return res
      .status(404)
      .json({ error: `Scene with ID ${sceneId} not found.` });
  }
  await db.exec("BEGIN TRANSACTION;");
  try {
    await db.run(
      "UPDATE scenes SET name = ?, model_name = ?, hdri_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [sceneName, modelName || null, hdriName || null, sceneId]
    );
    console.log(`Scene general info updated for ID: ${sceneId}`);
    await db.run("DELETE FROM lights WHERE scene_id = ?", [sceneId]);
    await db.run("DELETE FROM joints WHERE scene_id = ?", [sceneId]);
    await db.run("DELETE FROM animations WHERE scene_id = ?", [sceneId]);
    console.log(
      `Existing lights, joints, and animations deleted for scene ID: ${sceneId}`
    );
    for (const light of lights) {
      if (
        !light.uuid ||
        !light.type ||
        light.position === undefined ||
        light.intensity === undefined
      ) {
        console.warn("Skipping invalid light data during update:", light);
        continue;
      }
      await db.run(
        `INSERT INTO lights (scene_id, uuid, name, type, color, intensity, distance, decay, angle, penumbra, sky_color, ground_color, position_x, position_y, position_z, target_x, target_y, target_z) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sceneId,
          light.uuid,
          light.name || null,
          light.type,
          light.color !== undefined ? light.color : null,
          light.intensity,
          light.distance !== undefined ? light.distance : null,
          light.decay !== undefined ? light.decay : null,
          light.angle !== undefined ? light.angle : null,
          light.penumbra !== undefined ? light.penumbra : null,
          light.skyColor !== undefined ? light.skyColor : null,
          light.groundColor !== undefined ? light.groundColor : null,
          light.position.x !== undefined ? light.position.x : null,
          light.position.y !== undefined ? light.position.y : null,
          light.position.z !== undefined ? light.position.z : null,
          light.target &&
          light.target.position &&
          light.target.position.x !== undefined
            ? light.target.position.x
            : null,
          light.target &&
          light.target.position &&
          light.target.position.y !== undefined
            ? light.target.position.y
            : null,
          light.target &&
          light.target.position &&
          light.target.position.z !== undefined
            ? light.target.position.z
            : null,
        ]
      );
    }
    console.log(`${lights.length} lights processed for update.`);
    for (const joint of joints) {
      if (
        !joint.id ||
        joint.position_x === undefined ||
        joint.position_y === undefined ||
        joint.position_z === undefined ||
        joint.rotation_x === undefined ||
        joint.rotation_y === undefined ||
        joint.rotation_z === undefined ||
        joint.linkedObjectsData === undefined
      ) {
        console.warn("Skipping invalid joint data during update:", joint);
        continue;
      }
      await db.run(
        `INSERT INTO joints (scene_id, uuid, name, position_x, position_y, position_z, rotation_x, rotation_y, rotation_z, rotation_order, linked_objects_data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sceneId,
          joint.id,
          joint.name || null,
          joint.position_x,
          joint.position_y,
          joint.position_z,
          joint.rotation_x,
          joint.rotation_y,
          joint.rotation_z,
          joint.rotation_order || null,
          JSON.stringify(joint.linkedObjectsData),
        ]
      );
    }
    console.log(`${joints.length} joints processed for update.`);
    for (const animationState of animationStates) {
      if (
        !animationState.id ||
        !animationState.cameraPose ||
        !animationState.jointStates
      ) {
        console.warn(
          "Skipping invalid animation state data during update:",
          animationState
        );
        continue;
      }
      await db.run(
        `INSERT INTO animations (scene_id, uuid, name, camera_pose_json, joint_states_json) VALUES (?, ?, ?, ?, ?)`,
        [
          sceneId,
          animationState.id,
          animationState.name || null,
          JSON.stringify(animationState.cameraPose),
          JSON.stringify(animationState.jointStates),
        ]
      );
    }
    console.log(
      `${animationStates.length} animation states processed for update.`
    );
    await db.exec("COMMIT;");
    console.info(`Scene (ID: ${sceneId}) updated successfully.`);
    res
      .status(200)
      .json({ message: "Scene updated successfully", sceneId: sceneId });
  } catch (error) {
    await db.exec("ROLLBACK;");
    console.error("Error updating scene:", error);
    res
      .status(500)
      .json({ error: "Failed to update scene", details: error.message });
  }
});

app.delete("/api/scenes/:id", async (req, res) => {
  if (!db) {
    return res.status(500).json({ error: "Database not initialized." });
  }

  const sceneId = parseInt(req.params.id, 10);

  if (isNaN(sceneId)) {
    console.warn(
      `Attempted to delete scene with invalid ID format: ${req.params.id}`
    );
    return res.status(400).json({ error: "Invalid scene ID format." });
  }

  console.log(`Attempting to delete scene with ID: ${sceneId}`);

  try {
    const result = await db.run("DELETE FROM scenes WHERE id = ?", [sceneId]);

    if (result.changes === 0) {
      console.warn(`Scene with ID ${sceneId} not found for deletion.`);
      return res
        .status(404)
        .json({ error: `Scene with ID ${sceneId} not found.` });
    }

    console.info(`Scene (ID: ${sceneId}) deleted successfully.`);
    res.status(200).json({ message: "Scene deleted successfully" });
  } catch (error) {
    console.error(`Error deleting scene with ID ${sceneId}:`, error);
    res
      .status(500)
      .json({ error: "Failed to delete scene", details: error.message });
  }
});

app.get("/api/scenes/:id", async (req, res) => {
  if (!db) {
    return res.status(500).json({ error: "Database not initialized." });
  }

  const sceneId = parseInt(req.params.id, 10);

  if (isNaN(sceneId)) {
    return res.status(400).json({ error: "Invalid scene ID format." });
  }

  console.log(`Attempting to load scene with ID: ${sceneId}`);

  try {
    const scene = await db.get("SELECT * FROM scenes WHERE id = ?", [sceneId]);

    if (!scene) {
      console.warn(`Scene with ID ${sceneId} not found.`);
      return res
        .status(404)
        .json({ error: `Scene with ID ${sceneId} not found.` });
    }

    const lights = await db.all("SELECT * FROM lights WHERE scene_id = ?", [
      sceneId,
    ]);

    const joints = await db.all("SELECT * FROM joints WHERE scene_id = ?", [
      sceneId,
    ]);

    const animationStates = await db.all(
      "SELECT * FROM animations WHERE scene_id = ? ORDER BY id ASC",
      [sceneId]
    );

    const loadedSceneData = {
      id: scene.id,
      name: scene.name,
      modelName: scene.model_name,
      hdriName: scene.hdri_name,
      lights: lights.map((light) => ({
        uuid: light.uuid,
        name: light.name,
        type: light.type,
        color: light.color,
        intensity: light.intensity,
        distance: light.distance,
        decay: light.decay,
        angle: light.angle,
        penumbra: light.penumbra,
        skyColor: light.sky_color,
        groundColor: light.ground_color,
        position: {
          x: light.position_x,
          y: light.position_y,
          z: light.position_z,
        },
        target: {
          position: { x: light.target_x, y: light.target_y, z: light.target_z },
        },
      })),
      joints: joints.map((joint) => ({
        uuid: joint.uuid,
        id: joint.uuid,
        name: joint.name,
        position_x: joint.position_x,
        position_y: joint.position_y,
        position_z: joint.position_z,
        rotation_x: joint.rotation_x,
        rotation_y: joint.rotation_y,
        rotation_z: joint.rotation_z,
        rotation_order: joint.rotation_order,
        linked_objects_data_json: joint.linked_objects_data_json,
      })),
      animationStates: animationStates.map((state) => ({
        uuid: state.uuid,
        id: state.uuid,
        name: state.name,
        camera_pose_json: state.camera_pose_json,
        joint_states_json: state.joint_states_json,
      })),
    };

    console.log(
      `Scene (ID: ${sceneId}) loaded successfully. Sending data to frontend.`
    );
    res.status(200).json(loadedSceneData);
  } catch (error) {
    console.error("Error loading scene:", error);
    res
      .status(500)
      .json({ error: "Failed to load scene", details: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
