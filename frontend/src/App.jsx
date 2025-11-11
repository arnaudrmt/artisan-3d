// src/App.jsx

import "./App.css";
import "./reset.css";
import ModelManagerPage from "./components/ModelManagerPage";
import AdminPage from "./components/AdminPage";
import React, { useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";

const availableModels = [
  "porsche_911_turbo_s_hd",
  "ford_mustang_gt",
  "audi_rs7_sportback",
  "mercedes_glass_g",
  "bmw_m5",
  "aston_martin_victor",
  "bugatti_bolide",
  "bugatti_divo",
  "bugatti_tourbillon",
  "huracan_sterrato",
  "ford_gt",
  "porsche_911_gt3rs",
  "la_voiture_noir",
  "bmw_i8",
  "ford_mustang_gt_drift_spec",
  "bugatti_bolide_free_3d___low_poly_-_low_details",
  "porsche_911_turbo_s",
  "bmw_g20_330i",
  "lamborghini_huracan",
  "porsche_911_with_interior",
  "bmw_m4_g82_coupe__free__high-detail",
  "2018_vision_mercedes-maybach_6_cabriolet",
  "bmw_m3_coupe_e30_1986",
  "porsche_turbo_2",
  "free_chevrolet_corvette_z06_c7.r_edition_15",
  "camaro_ls-dctm",
  "2006__chevrolet_camaro_concept__2007_bumblebee",
  "urus_absoluttm",
  "bmw_m4_f82_razor_2014__www.vecarz.com",
  "bmw_m3_e30_dtm__www.vecarz.com",
  "porsche_911_rauh-welt_free",
  "lamborghini_centenario_roadster_sdc",
  "2010_lamborghini_murcielago_lp_650-4_roadster",
  "lamborghini_countach_5000qv__www.vecarz.com",
  "xyz_school_coursework_highpoly_porsche_singer",
  "lamborghini_centenario_yellow",
  "tesla_roadster_2020",
  "porsche_911_gt3",
  "porsche_911_turbo_1980",
  "water_wagon",
  "car_covered_with_gray_cloth_2",
  "/_miniatures/_2013_ford_mustang_shelby_gt500",
  "/_miniatures/_2014_chevrolet_camaro_z28",
  "/_miniatures/_2015_audi_tts_coupe",
  "/_miniatures/_2015_dodge_challenger_srt_hellcat",
  "/_miniatures/_2017_porsche_macan_gts",
  "/_miniatures/_2019_bmw_z4_m40i",
  "/_miniatures/_2019_chevrolet_silverado_trail_boss_z71",
  "/_miniatures/_2020_bmw_m8_coupe",
  "/_miniatures/_2020_ferrari_roma",
  "/_miniatures/_2021_ram_1500_trx",
  "/_miniatures/_2022_alpine_a110",
  "/_miniatures/_2022_mercedes_benz_maybac",
  "/_miniatures/_2022_porsche_911_gt3_touring_992",
  "/_miniatures/_2024_ford_mustang_gt",
  "/_miniatures/_2025_bmw_m5_sedan",
  "/_miniatures/_2025_mercedes-benz_g-class_amg_g_63",
];

const availableHDRIs = [
  "courtyard_4k",
  "garden_nook_4k",
  "stierberg_sunrise_4k",
  "minedump_flats_4k",
  "rogland_clear_night_4k",
  "NightSkyHDRI007_4K-HDR",
  "NightEnvironmentHDRI008_4K-HDR",
  "the_sky_is_on_fire_4k",
  "DayEnvironmentHDRI015_4K-HDR",
];

function App() {
  const navigate = useNavigate();

  const [currentModelName, setCurrentModelName] = useState(null);

  const [currentHDRI, setCurrentHDRI] = useState(availableHDRIs[0] || null);

  const [sceneIdToLoad, setSceneIdToLoad] = useState(null);

  const handleLoadScene = (sceneId) => {
    console.log("Loading scene with ID:", sceneId);
    setSceneIdToLoad(sceneId);
    navigate("/model-manager");
  };

  const handleClearSceneIdToLoad = () => {
    setSceneIdToLoad(-1);
    console.log("Cleared scene ID to load.");
  };

  const handleSelectModel = (modelName) => {
    console.log(`Selected model: ${modelName}`);
    setCurrentModelName(modelName);
  };

  const handleSelectHDRI = (hdriName) => {
    console.log(`Selected HDRI: ${hdriName}`);
    setCurrentHDRI(hdriName);
  };

  return (
    <Routes>
      <Route
        path="/model-manager"
        element={
          <ModelManagerPage
            modelName={currentModelName}
            models={availableModels}
            onSelectModel={handleSelectModel}
            hdriName={currentHDRI}
            hdris={availableHDRIs}
            onSelectHDRI={handleSelectHDRI}
            sceneIdToLoad={sceneIdToLoad}
            onClearSceneIdToLoad={handleClearSceneIdToLoad}
          />
        }
      />

      <Route path="/" element={<AdminPage onLoadScene={handleLoadScene} />} />
    </Routes>
  );
}

export default App;
