"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, ZoomControl, useMap } from "react-leaflet";

export type Pin = { id: string; pos: [number, number]; label: string };

/** "You are here" or the job: a gold dot in a navy ring, big enough to spot at once. */
const homeIcon = L.divIcon({
  className: "",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `<span style="display:block;width:28px;height:28px;border-radius:50%;box-sizing:border-box;background:#f5b301;border:6px solid #0b1a5c;box-shadow:0 0 0 3px #fff"></span>`,
});

const pinIcon = (label: string, on: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [72, 40],
    iconAnchor: [36, 40],
    html: `<span style="display:flex;flex-direction:column;align-items:center"><span style="display:flex;align-items:center;height:30px;padding:0 10px;border-radius:999px;font-weight:800;font-size:14px;white-space:nowrap;background:${on ? "#f5b301" : "#0b1a5c"};color:${on ? "#0b1a5c" : "#fff"};border:2px solid #fff">${label}</span><span style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:9px solid ${on ? "#f5b301" : "#0b1a5c"}"></span></span>`,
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
      if (pts.length > 1) map.fitBounds(pts, { paddingTopLeft: [48, map.getSize().y > 250 ? 96 : 48], paddingBottomRight: [48, 40], maxZoom: 16, animate: false });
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
    <MapContainer center={center} zoom={15} zoomControl={false} className="h-full w-full">
      {/* Bottom left: the logo and buttons sit over the top of the home map. */}
      <ZoomControl position="bottomleft" />
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
      {route && <Polyline positions={route} pathOptions={{ color: "#0b1a5c", weight: 4, dashArray: "2 10", lineCap: "round" }} />}
      {mover && <Polyline positions={[mover.pos, center]} pathOptions={{ color: "#1f43b8", weight: 4, dashArray: "2 10", lineCap: "round" }} />}
      {/* Leaflet keeps a marker's first title, so a new label makes a new marker. */}
      <Marker key={label} position={center} icon={homeIcon} title={label} />
      {mover && <Marker position={mover.pos} icon={pinIcon(mover.label, true)} title={mover.label} />}
      {pins.map((p) => (
        <Marker key={p.id} position={p.pos} icon={pinIcon(p.label, p.id === selected)} title={p.label} eventHandlers={{ click: () => onSelect?.(p.id) }} />
      ))}
      <Refit points={points} />
    </MapContainer>
  );
}
