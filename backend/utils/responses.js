function hospitalResponse(hospital) {
  if (!hospital) return null;
  const value = typeof hospital.toObject === 'function' ? hospital.toObject() : hospital;
  return {
    ...value,
    id: String(value._id || value.id),
    bedsAvailable: value.availableBeds,
    lat: value.latitude,
    lng: value.longitude,
    phone: value.contactNumber
  };
}

function ambulanceResponse(ambulance, includeContact = false) {
  if (!ambulance) return null;
  const value = typeof ambulance.toObject === 'function' ? ambulance.toObject() : ambulance;
  const { phoneNumber, ...publicValue } = value;
  return {
    ...publicValue,
    id: String(value._id || value.id),
    vehicleNo: value.ambulanceNumber,
    driver: value.driverName,
    ...(includeContact ? { phoneNumber, phone: phoneNumber } : {}),
    lat: value.latitude,
    lng: value.longitude
  };
}

function tripResponse(trip) {
  const value = typeof trip.toObject === 'function' ? trip.toObject() : trip;
  const ambulance = value.ambulance && typeof value.ambulance === 'object' && value.ambulance.ambulanceNumber
    ? ambulanceResponse(value.ambulance)
    : null;
  const hospital = value.hospital && typeof value.hospital === 'object' && value.hospital.name
    ? hospitalResponse(value.hospital)
    : null;
  return {
    ...value,
    id: String(value._id || value.id),
    emergencyId: value.emergency ? String(value.emergency._id || value.emergency) : undefined,
    ambulanceId: ambulance ? ambulance.id : String(value.ambulance),
    hospitalId: hospital ? hospital.id : String(value.hospital),
    ambulance: ambulance ? ambulance.vehicleNo : value.ambulance,
    hospital: hospital ? hospital.name : value.hospital,
    condition: value.patientCondition,
    status: value.status === 'dispatched' ? 'Dispatched' : 'Completed',
    patientLat: value.pickupLatitude,
    patientLng: value.pickupLongitude
  };
}

module.exports = { hospitalResponse, ambulanceResponse, tripResponse };
