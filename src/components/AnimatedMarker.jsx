import React, { useEffect, useRef } from "react";
import { Marker, useMap } from "react-leaflet";
import L from "leaflet";

function AnimatedMarker({
  position,
  nextPosition,
  startTimestamp,
  endTimestamp,
  icon,
  autoPan = true,
}) {
  const markerRef = useRef(null);
  const rafRef = useRef(null);
  const map = useMap();

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker || !position || !nextPosition) return;

    const startLatLng = L.latLng(position[0], position[1]);
    const endLatLng = L.latLng(nextPosition[0], nextPosition[1]);

    const startTime = startTimestamp;
    const endTime = endTimestamp;
    const duration = endTime - startTime; // real GPS timestamp difference

    const animate = () => {
      const now = Date.now();
      const t = Math.min(1, (now - startTime) / duration);

      const lat = startLatLng.lat + (endLatLng.lat - startLatLng.lat) * t;
      const lng = startLatLng.lng + (endLatLng.lng - startLatLng.lng) * t;

      marker.setLatLng([lat, lng]);
      if (autoPan) map.panTo([lat, lng], { animate: false });

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        marker.setLatLng(endLatLng);
        if (autoPan) map.panTo(endLatLng, { animate: true, duration: 0.25 });
      }
    };

    // start animation
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [position, nextPosition, startTimestamp, endTimestamp, map, autoPan]);

  return <Marker ref={markerRef} position={position} icon={icon} />;
}

export default AnimatedMarker;