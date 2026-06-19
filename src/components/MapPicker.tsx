"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Props = {
  lat: number;
  lon: number;
  onChange: (coords: { lat: number; lon: number }) => void;
};

// Minimal Leaflet wrapper with circle marker to avoid icon asset handling.
export default function MapPicker({ lat, lon, onChange }: Props) {
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const L = await import("leaflet");
      if (!mounted || !mapEl.current || mapRef.current) return;

      mapRef.current = L.map(mapEl.current, {
        center: [47.5, 13.3], // Austria center
        zoom: 6,
        zoomControl: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(mapRef.current);

      // Simple Austria boundary (coarse box) and mask for outside area
      const austriaBoundary: [number, number][] = [
        [49.02, 9.53],
        [49.02, 17.16],
        [46.37, 17.16],
        [46.37, 9.53],
      ];
      const outer: [number, number][] = [
        [90, -180],
        [90, 180],
        [-90, 180],
        [-90, -180],
      ];
      // Grey out area outside Austria box
      L.polygon([outer, austriaBoundary], {
        fillColor: "#94a3b8",
        fillOpacity: 0.8,
        stroke: false,
        fillRule: "evenodd",
        interactive: false,
      }).addTo(mapRef.current);
      // Outline Austria box for clarity
      L.polygon(austriaBoundary, {
        color: "#0EA5A0",
        weight: 2,
        fillOpacity: 0,
        dashArray: "4 4",
        interactive: false,
      }).addTo(mapRef.current);

      markerRef.current = L.circleMarker([lat, lon], {
        radius: 9,
        color: "#0EA5A0",
        weight: 2,
        fillColor: "#34d399",
        fillOpacity: 0.65,
      }).addTo(mapRef.current);

      mapRef.current.on("click", (e: any) => {
        const { lat: clat, lng } = e.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([clat, lng]);
        }
        onChange({ lat: clat, lon: lng });
      });
    })();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      const L = await import("leaflet");
      if (mapRef.current) {
        mapRef.current.setView([lat, lon], mapRef.current.getZoom());
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lon]);
        } else {
          markerRef.current = L.circleMarker([lat, lon], {
            radius: 9,
            color: "#0EA5A0",
            weight: 2,
            fillColor: "#34d399",
            fillOpacity: 0.65,
          }).addTo(mapRef.current);
        }
      }
    })();
  }, [lat, lon]);

  return (
    <div ref={mapEl} className="w-full h-72 rounded-2xl border overflow-hidden shadow-sm" />
  );
}
