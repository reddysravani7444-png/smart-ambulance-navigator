function distanceKm(latitudeA, longitudeA, latitudeB, longitudeB) {
  const radians = degrees => degrees * Math.PI / 180;
  const latitudeDelta = radians(latitudeB - latitudeA);
  const longitudeDelta = radians(longitudeB - longitudeA);
  const a = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB)) *
    Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestByLocation(records, latitude, longitude) {
  return records.map(record => ({
    record,
    distanceKm: distanceKm(latitude, longitude, record.latitude, record.longitude)
  })).sort((left, right) => left.distanceKm - right.distanceKm);
}

module.exports = { distanceKm, nearestByLocation };
