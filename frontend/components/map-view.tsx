"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";

export type Pin = { id: string; pos: [number, number]; label: string };

const homeIcon = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: `<span style="display:block;width:22px;height:22px;border-radius:50%;box-sizing:border-box;background:#000;border:5px solid #d2e823;outline:2px solid #000"></span>`,
});

const pinIcon = (label: string, on: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [64, 30],
    iconAnchor: [32, 34],
    html: `<span style="display:flex;justify-content:center;align-items:center;height:30px;border-radius:999px;font-weight:700;font-size:13px;white-space:nowrap;background:${on ? "#000" : "#d2e823"};color:${on ? "#d2e823" : "#000"};border:2px solid #000">${label}</span>`,
  });

// Leaflet measures once and never follows a new centre, so fit again when either changes.
function Refit({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    const fit = () => {
      map.invalidateSize({ animate: false });
      const pts = JSON.parse(key) as [number, number][];
      // More room at the top, where the logo and buttons sit over the map.
      if (pts.length > 1) map.fitBounds(pts, { paddingTopLeft: [48, map.getSize().y > 250 ? 96 : 40], paddingBottomRight: [48, 32], maxZoom: 15, animate: false });
      else map.setView(pts[0], map.getZoom(), { animate: false });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map, key]);
  return null;
}

/** About 30 km. Pins further than this do not pull the map away from where you are. */
const near = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) < 0.3 && Math.abs(a[1] - b[1]) < 0.3;

export default function MapView({ center, pins, selected, onSelect, route, mover, label = "Location" }: {
  center: [number, number];
  pins: Pin[];
  selected?: string;
  onSelect?: (id: string) => void;
  route?: [number, number][];
  /** Someone on the way to the centre. */
  mover?: { pos: [number, number]; label: string } | null;
  label?: string;
}) {
  const points = [center, ...pins.map((p) => p.pos).filter((p) => near(center, p)), ...(mover ? [mover.pos] : [])];
  return (
    <MapContainer center={center} zoom={14} zoomControl={false} className="h-full w-full">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
      {route && <Polyline positions={route} pathOptions={{ color: "#000", weight: 4, dashArray: "2 10", lineCap: "round" }} />}
      {mover && <Polyline positions={[mover.pos, center]} pathOptions={{ color: "#000", weight: 3, dashArray: "2 10", lineCap: "round" }} />}
      {/* Leaflet keeps a marker's first title, so a new label makes a new marker. */}
      <Marker key={label} position={center} icon={homeIcon} title={label} />
      {mover && <Marker position={mover.pos} icon={pinIcon(mover.label, true)} title={`${mover.label} on the way`} />}
      {pins.map((p) => (
        <Marker key={p.id} position={p.pos} icon={pinIcon(p.label, p.id === selected)} title={`${p.label} worker`} eventHandlers={{ click: () => onSelect?.(p.id) }} />
      ))}
      <Refit points={points} />
    </MapContainer>
  );
}
