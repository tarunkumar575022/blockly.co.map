import React, { useEffect, useState, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Polyline } from 'react-leaflet';
import L from 'leaflet';
import AnimatedMarker from './AnimatedMarker';
import Controls from './Controls';
import { calculateSpeedKmH } from '../utils';

const vehicleIcon = L.divIcon({
  className: 'vehicle-icon',
  html: `<div style="transform: translate(-50%, -50%) scale(1.2); font-size: 20px;">🚗</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const INITIAL_CENTER = [17.385044, 78.486671];

export default function VehicleMap() {
  const [routeData, setRouteData] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const intervalRef = useRef(null);

  const totalDurationMs = useMemo(() => {
    if (routeData.length < 2) return 0;
    const start = new Date(routeData[0].timestamp).getTime();
    const end = new Date(routeData[routeData.length - 1].timestamp).getTime();
    return end - start;
  }, [routeData]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch('/dummy-route.json');
        const data = await res.json();
        const transformed = data.map(p => ({ lat: p.latitude, lng: p.longitude, timestamp: p.timestamp }));
        setRouteData(transformed);
      } catch (err) {
        console.error('Error loading dummy-route.json', err);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!isPlaying || routeData.length === 0) {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    if (currentIndex >= routeData.length - 1) {
      setIsPlaying(false);
      return;
    }

    const curr = routeData[currentIndex];
    const next = routeData[currentIndex + 1];
    const deltaMs = new Date(next.timestamp).getTime() - new Date(curr.timestamp).getTime();
    const adjusted = Math.max(100, deltaMs / playbackSpeed);

    intervalRef.current = setTimeout(() => {
      setCurrentIndex(i => Math.min(routeData.length - 1, i + 1));
    }, adjusted);

    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current);
    };
  }, [isPlaying, currentIndex, routeData, playbackSpeed]);

  const togglePlay = () => setIsPlaying(p => !p);
  const reset = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
  };
  const seekTo = (fraction) => {
    if (routeData.length === 0) return;
    const idx = Math.round(fraction * (routeData.length - 1));
    setCurrentIndex(idx);
  };

  const currentPosition = routeData[currentIndex] || routeData[0] || null;
  const fullRouteCoords = routeData.map(p => [p.lat, p.lng]);
  const traveledCoords = routeData.slice(0, currentIndex + 1).map(p => [p.lat, p.lng]);
  const speed = calculateSpeedKmH(currentIndex, routeData);
  const progress = routeData.length > 0 ? currentIndex / (routeData.length - 1) : 0;

  return (
    <div className="h-screen w-full relative">
      <MapContainer center={INITIAL_CENTER} zoom={16} scrollWheelZoom={true} className="h-full w-full z-0">
        <TileLayer
          attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {fullRouteCoords.length > 0 && (
          <Polyline pathOptions={{ color: 'gray', weight: 3, opacity: 0.6 }} positions={fullRouteCoords} />
        )}

        {traveledCoords.length > 0 && (
          <Polyline pathOptions={{ color: 'red', weight: 5, opacity: 0.9 }} positions={traveledCoords} />
        )}

        {currentPosition && (() => {
          const nextData =
            currentIndex < routeData.length - 1
              ? routeData[currentIndex + 1]
              : routeData[currentIndex];

          const nextPosition = [nextData.lat, nextData.lng];
          const startTs = new Date(routeData[currentIndex].timestamp).getTime();
          const endTs = new Date(nextData.timestamp).getTime();

          return (
            <AnimatedMarker
              position={[currentPosition.lat, currentPosition.lng]}
              nextPosition={nextPosition}
              startTimestamp={startTs}
              endTimestamp={endTs}
              icon={vehicleIcon}
              autoPan={true}
            />
          );
        })()}
      </MapContainer>

      <Controls
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onReset={reset}
        currentPosition={currentPosition}
        speed={speed}
        progress={progress}
        onSeek={seekTo}
        durationMs={totalDurationMs}
      />

      <div className="absolute bottom-4 left-4 z-[1000] p-3 bg-white rounded-lg shadow-md">
        <div className="text-sm font-medium">Playback Speed</div>
        <div className="flex items-center gap-2 mt-2">
          <button className="px-2 py-1 rounded border" onClick={() => setPlaybackSpeed(s => Math.max(0.25, s/2))}>-</button>
          <div className="font-mono">{playbackSpeed.toFixed(2)}x</div>
          <button className="px-2 py-1 rounded border" onClick={() => setPlaybackSpeed(s => Math.min(8, s*2))}>+</button>
        </div>
      </div>
    </div>
  );
}