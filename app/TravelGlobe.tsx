"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Place = { city: string; cityZh: string; latitude: number; longitude: number };

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const TERRAIN_SOURCE_ID = "travel-terrain";
const TERRAIN_TILEJSON = "https://tiles.mapterhorn.com/tilejson.json";

export default function TravelGlobe({
  places,
  active,
  onSelect,
}: {
  places: Place[];
  active: number;
  onSelect: (index: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [114, 22],
      zoom: 1.35,
      pitch: 0,
      bearing: 0,
      maxZoom: 18,
      maxPitch: 85,
      attributionControl: true,
      cooperativeGestures: false,
      antialias: true,
    });

    mapRef.current = map;
    const timeout = window.setTimeout(() => {
      if (!map.loaded()) setStatus("error");
    }, 20000);

    map.on("style.load", () => {
      map.setProjection({ type: "globe" });
      try {
        if (!map.getSource(TERRAIN_SOURCE_ID)) {
          map.addSource(TERRAIN_SOURCE_ID, { type: "raster-dem", url: TERRAIN_TILEJSON });
        }
        map.setTerrain({ source: TERRAIN_SOURCE_ID, exaggeration: 1.35 });
      } catch {
        // The labelled 3D globe remains usable if terrain tiles are unavailable.
      }
    });

    map.on("load", () => {
      window.clearTimeout(timeout);
      setStatus("ready");
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: true }), "top-right");

    return () => {
      window.clearTimeout(timeout);
      markersRef.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = places.map((place, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `travel-map-marker${index === active ? " is-active" : ""}`;
      button.setAttribute("aria-label", `查看${place.cityZh}旅程`);
      button.innerHTML = `<span class="travel-map-marker-glow"></span><span class="travel-map-marker-pin"></span><span class="travel-map-marker-name">${place.cityZh}</span>`;
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelect(index);
        map.easeTo({ center: [place.longitude, place.latitude], zoom: 5.2, pitch: 35, duration: 1000 });
      });
      return new maplibregl.Marker({ element: button, anchor: "bottom" })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);
    });
  }, [places, active, onSelect, status]);

  function resetGlobe() {
    mapRef.current?.easeTo({ center: [114, 22], zoom: 1.35, pitch: 0, bearing: 0, duration: 1000 });
  }

  return (
    <div className="travel-globe-model" aria-label="travel2 開源 3D 旅行地球儀">
      <div ref={containerRef} className="open-earth-map" />
      <button className="globe-reset" type="button" onClick={resetGlobe}>全球視角</button>
      {status === "loading" && <div className="earth-map-overlay" role="status"><span>◎</span><p>正在載入 3D 地球……</p></div>}
      {status === "error" && <div className="earth-map-overlay" role="alert"><span>!</span><p>3D 地圖暫時未能載入，請檢查網絡後重新整理。</p></div>}
    </div>
  );
}
