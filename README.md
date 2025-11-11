<div align="center">

![Artisan 3D Banner](https://placehold.co/800x200/3498DB/FFFFFF?text=Artisan+3D&font=montserrat)

![React](https://img.shields.io/badge/React-19-blue?logo=react&logoColor=61DAFB)
![Three.js](https://img.shields.io/badge/Three.js-r176-black?logo=three.js&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-lightgrey?logo=express&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-purple?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow?logo=opensourceinitiative)

</div>

I've always been fascinated by 3D graphics and wanted to dive into the world of WebGL. **Artisan 3D** is my first major project using Three.js, born from a desire to understand how 3D editors work under the hood. It started as a fun challenge to build a full-stack application that could manipulate and render 3D objects in real-time, and grew into a powerful tool for staging, lighting, and animating scenes directly in the browser.

---

## Showcase: The Artist's Workflow

This project is designed to provide a seamless and interactive workflow for 3D artists. Users can load models, manipulate lighting, and compose scenes in real-time, with all changes reflected instantly in the high-quality viewport.

| Feature Showcase                                                                     | Description                                                                                                                                                                                                                                                                                                                |
| :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Dynamic Model & Environment Swapping](.github/assets/model_and_hdris_swapping.gif) | **Dynamic Asset Loading:** The core experience is fluid and interactive. Users can select from a vast library of 3D models and HDRI environments. The chosen assets are loaded and rendered into the scene in real-time, allowing for rapid prototyping and look development.                                              |
| ![Real-Time Lighting Control](.github/assets/lighting_tools.gif)                     | **Intuitive Lighting Tools:** The lighting system allows for the creation and manipulation of multiple light sources (Point, Spot, Directional). Each light has interactive gizmos for precise placement and rotation, with UI controls for properties like color and intensity, giving artists immediate visual feedback. |
| ![Joint & Animation System](.github/assets/animation_system.gif)                     | **Keyframe Animation:** The system allows for the creation of animations. Users can manipulate object joints and camera positions, saving each state as a keyframe. The application can then interpolate between these keyframes to create smooth, playable animations.                                                    |
| ![Scene Persistence & Management](.github/assets/scene_persistence.gif)              | **Full Scene Persistence:** An entire scene, including the model, environment, all lights, and their properties, can be saved with a custom name. The admin dashboard allows users to view, reload, or delete any of their saved compositions, making it a complete, stateful application.                                 |

---

## Dev Log: A Look Behind the Scenes

This project was an exercise in architecting a complex, state-driven application that bridges a declarative UI framework (React) with an imperative 3D library (Three.js).

### 1. The Frontend: A Hybrid React & Three.js Architecture

The primary challenge was creating a clean, performant, and maintainable connection between the React UI and the Three.js canvas. The UI needs to control the 3D world, and events in the 3D world need to update the UI.

**The Solution: A Decoupled State & Rendering Loop**

The application uses a hybrid approach where React manages the application's state and UI, while Three.js handles all rendering in a separate, optimized loop.

- **A. React UI Components:** The entire user interface, from sliders for light intensity to buttons for saving a scene, is built with React. User interactions dispatch state updates.

- **B. Centralized State Management (React Hooks):** The main `App` component holds the entire scene state (e.g., `currentModel`, `lights`, `hdri`). When a user changes a light's color via a color picker, the `onChange` event updates this central state.

- **C. The Three.js `ModelManagerPage`:** This component is the bridge. It hosts the `<canvas>` element for Three.js.
  - It initializes the core Three.js `Scene`, `Camera`, and `Renderer` once.
  - It uses React's `useEffect` hooks to listen for changes in the application state.
  - When a state variable changes (e.g., the `lights` array is updated), the `useEffect` hook triggers the corresponding imperative Three.js code. For example, it will find the matching `Light` object in the `Scene` and update its `color` property.

This one-way data flow (`UI -> State -> 3D Scene`) keeps the logic predictable and prevents the complex, bi-directional dependencies that can arise from mixing declarative and imperative code.

### 2. The Backend: A RESTful API for Scene Serialization

A 3D scene is a complex collection of objects, vectors, and materials. The backend needed a robust way to receive this data from the frontend, store it, and serve it back on demand.

**The Solution: A Node.js/Express Server with SQLite**

A lightweight but powerful backend was created to handle all CRUD operations for scenes.

- **REST API:** The server exposes a simple, RESTful API with endpoints like:

  - `POST /api/scenes`: Receives a large JSON payload representing the entire scene from the client.
  - `GET /api/scenes/:id`: Retrieves a fully specified scene.
  - `PUT /api/scenes/:id`: Updates an existing scene.
  - `DELETE /api/scenes/:id`: Removes a scene.

- **Serialization:** The most critical task is serializing the Three.js scene. Before sending the data, the frontend traverses its Three.js `Scene` graph. It extracts key properties from each object (models, lights, joints, animations) and organizes them into a structured JSON object. This JSON is what gets sent to the backend.

- **Database Schema:** The backend uses SQLite for simple, file-based storage. The database schema is designed to mirror the JSON structure, with tables for `scenes`, `lights`, `joints`, and `animations`. When a request comes in, the server parses the JSON and commits the data to the appropriate tables in a single transaction, ensuring data integrity. When a scene is requested, the server queries these tables, reconstructs the JSON payload, and sends it back to the client to be deserialized and rendered.

---

## Features

- **Full-Stack Architecture:**

  - **Frontend:** React 19, Vite, and Three.js for a fast, modern, and interactive user experience.
  - **Backend:** A robust Node.js and Express server providing a RESTful API.
  - **Database:** SQLite for lightweight and reliable scene data persistence.

- **Real-Time 3D Rendering Engine:**

  - High-quality, real-time viewport powered by Three.js.
  - Support for loading complex `gltf` and `glb` 3D models.
  - Image-based lighting using a library of high-dynamic-range (`.hdr`) environments.

- **Advanced Scene Composition Tools:**

  - **Dynamic Lighting:** Add, move, and customize Directional, Point, Spot, and Hemisphere lights.
  - **Interactive Gizmos:** Easily position and rotate objects and lights directly in the viewport.
  - **Animation System:** Define and manage animation states for both camera and object movements.

- **Complete Scene Management:**
  - **Save & Load:** Full-stack persistence allows any scene to be saved and reloaded perfectly.
  - **Admin Dashboard:** A dedicated UI to browse, load, and delete previously saved scenes.
  - **Video Capture:** Integrated `CCapture.js` to allow for recording and exporting animations as video files.
