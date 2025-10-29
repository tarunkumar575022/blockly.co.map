export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
const toRad = (deg) => (deg * Math.PI) / 180;
const R = 6371; // Earth radius in km
const dLat = toRad(lat2 - lat1);
const dLon = toRad(lon2 - lon1);
const a =
Math.sin(dLat / 2) * Math.sin(dLat / 2) +
Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
Math.sin(dLon / 2) * Math.sin(dLon / 2);
const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
return R * c;
}


export function calculateSpeedKmH(currentIndex, routeData) {
if (currentIndex === 0 || routeData.length <= 1) return '0.00';
const curr = routeData[currentIndex];
const prev = routeData[currentIndex - 1];
if (!curr || !prev) return '0.00';
const distanceKm = haversineDistanceKm(prev.lat, prev.lng, curr.lat, curr.lng);
const deltaMs = new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime();
const hours = deltaMs / (1000 * 60 * 60);
if (hours <= 0) return 'N/A';
return (distanceKm / hours).toFixed(2);
}