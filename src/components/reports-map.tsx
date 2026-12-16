import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Coordinates } from "@/lib/geo";

export type MapReport = { id: string; report_type: string; description: string; street: string; status: string; latitude: number; longitude: number };

export default function ReportsMap({ center, reports, draftPoint, onPick }: { center: Coordinates; reports: MapReport[]; draftPoint: Coordinates | null; onPick: (point: Coordinates) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const draftRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { center: [center.lat, center.lng], zoom: 15, scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => onPickRef.current({ lat: event.latlng.lat, lng: event.latlng.lng }));
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !markersRef.current) return;
    markersRef.current.clearLayers();
    for (const report of reports) {
      const fixed = report.status === "fixed";
      const icon = L.divIcon({ className: "", html: `<div class="hazard-pin" style="${fixed ? "background:var(--success);color:var(--success-foreground)" : ""}"><span>!</span></div>`, iconSize: [34, 34], iconAnchor: [17, 32] });
      const popup = document.createElement("div");
      const title = document.createElement("strong"); title.textContent = `هنا يوجد ${report.report_type}`;
      const detail = document.createElement("p"); detail.textContent = `${report.street} — ${fixed ? "اتصلحت" : "لسه موجودة"}`;
      popup.append(title, detail);
      L.marker([report.latitude, report.longitude], { icon }).addTo(markersRef.current!).bindPopup(popup);
    }
  }, [reports]);

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    if (draftRef.current) { draftRef.current.remove(); draftRef.current = null; }
    if (draftPoint) {
      draftRef.current = L.marker([draftPoint.lat, draftPoint.lng], { icon: L.divIcon({ className: "", html: '<div class="hazard-pin" style="background:var(--accent);color:var(--accent-foreground)"><span>+</span></div>', iconSize: [34, 34], iconAnchor: [17, 32] }) }).addTo(map);
      map.setView([draftPoint.lat, draftPoint.lng], Math.max(map.getZoom(), 16));
    }
  }, [draftPoint]);

  return <div ref={containerRef} className="h-full min-h-[360px] w-full" aria-label="خريطة بلاغات المنطقة" />;
}
