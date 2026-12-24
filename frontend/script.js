const API = '/api';
const $ = id => document.getElementById(id);
let map, hospitalLayer, ambulanceLayer;
let authMode = 'login';
let currentUser = null;
try { currentUser = JSON.parse(localStorage.getItem('smartAmbulanceUser') || 'null'); } catch (_error) { localStorage.removeItem('smartAmbulanceUser'); }
const authToken = () => localStorage.getItem('smartAmbulanceToken');
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[character]));
async function request(path, options={}) {
 const headers={'Content-Type':'application/json',...(authToken()?{Authorization:`Bearer ${authToken()}`}:{}) ,...(options.headers||{})};
 const r=await fetch(API+path,{...options,headers});
 const data=await r.json();
 if(!r.ok) throw new Error(data.error||'Request failed');
 return data;
}
function table(headers, rows) { return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${headers.length}" class="muted">No records available</td></tr>`}</tbody></table>`; }
function initMap(){ map=L.map('map').setView([12.9716,77.5946],12); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(map); hospitalLayer=L.layerGroup().addTo(map); ambulanceLayer=L.layerGroup().addTo(map); }
function updateAccountUI(){
 $('accountStatus').textContent=currentUser?`${currentUser.name} · ${currentUser.role.replace('_',' ')}`:'Not signed in';
 $('logoutButton').hidden=!currentUser;
 $('nameField').hidden=authMode==='login';
 $('nameField').querySelector('input').required=authMode==='register';
 $('authSubmit').textContent=authMode==='login'?'Sign in':'Create account';
 $('authModeToggle').textContent=authMode==='login'?'Create an operator account':'Back to sign in';
 $('accountSummary').textContent=currentUser?'Account':'Sign in / Register';
}
async function validateSavedLogin(){
 if(!authToken())return;
 try{const data=await request('/auth/me');currentUser=data.user;localStorage.setItem('smartAmbulanceUser',JSON.stringify(currentUser))}
 catch(_error){localStorage.removeItem('smartAmbulanceToken');localStorage.removeItem('smartAmbulanceUser');currentUser=null}
 updateAccountUI();
}
async function refresh(){ try{const d=await request('/dashboard'); $('apiStatus').textContent='● Backend connected'; $('hospitalCount').textContent=d.hospitals; $('ambulanceCount').textContent=d.ambulances; $('availableCount').textContent=d.availableAmbulances; $('tripCount').textContent=d.totalTrips;
 $('hospitalList').innerHTML=table(['Hospital','Specialties','Beds','Phone','Action'],d.hospitalsData.map(h=>`<tr><td>${escapeHTML(h.name)}</td><td>${escapeHTML(h.specialties.join(', '))}</td><td>${escapeHTML(h.bedsAvailable)}</td><td>${escapeHTML(h.phone||'—')}</td><td><button class="small" onclick="removeHospital('${escapeHTML(h.id)}')">Delete</button></td></tr>`));
 $('ambulanceList').innerHTML=table(['Vehicle','Driver','Status','Action'],d.ambulancesData.map(a=>`<tr><td>${escapeHTML(a.vehicleNo)}</td><td>${escapeHTML(a.driver)}</td><td>${escapeHTML(a.status.replace('_',' '))}</td><td>${a.status==='on_trip'?`<span class="muted">Assigned</span>`:`<button class="small" onclick="setMaintenance('${escapeHTML(a.id)}','${a.status==='available'?'maintenance':'available'}')">${a.status==='available'?'Maintenance':'Set available'}</button>`}</td></tr>`));
 $('tripList').innerHTML=table(['Trip ID','Patient','Condition','Ambulance','Hospital','Distance','ETA','Status','Action'],d.recentTrips.map(t=>`<tr><td>${escapeHTML(t.id)}</td><td>${escapeHTML(t.patientName)}</td><td>${escapeHTML(t.condition)}</td><td>${escapeHTML(t.ambulance)}</td><td>${escapeHTML(t.hospital)}</td><td>${escapeHTML(t.distanceKm)} km</td><td>${escapeHTML(t.etaMinutes)} min</td><td>${escapeHTML(t.status)}</td><td>${t.status==='Completed'?'—':`<button class="small" onclick="completeTrip('${escapeHTML(t.id)}')">Complete</button>`}</td></tr>`));
 hospitalLayer.clearLayers(); ambulanceLayer.clearLayers(); d.hospitalsData.forEach(h=>L.marker([h.lat,h.lng]).bindPopup(`<b>${escapeHTML(h.name)}</b><br>Beds: ${escapeHTML(h.bedsAvailable)}`).addTo(hospitalLayer)); d.ambulancesData.forEach(a=>L.circleMarker([a.lat,a.lng],{radius:8,color:'#1769aa'}).bindPopup(`<b>${escapeHTML(a.vehicleNo)}</b><br>${escapeHTML(a.status)}`).addTo(ambulanceLayer));
 }catch(e){$('apiStatus').textContent='Backend not connected'; console.error(e);}}
window.removeHospital=async id=>{if(confirm('Delete this hospital?')){try{await request('/hospitals/'+id,{method:'DELETE'});refresh()}catch(e){alert(e.message)}}};
window.setMaintenance=async (id,status)=>{try{await request('/ambulances/'+id+'/availability',{method:'PATCH',body:JSON.stringify({status})});refresh()}catch(e){alert(e.message)}};
window.completeTrip=async id=>{try{await request('/trips/'+id+'/complete',{method:'PATCH'});refresh()}catch(e){alert(e.message)}};
 $('authModeToggle').addEventListener('click',()=>{authMode=authMode==='login'?'register':'login';updateAccountUI()});
 $('authForm').addEventListener('submit',async e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));try{const data=await request('/auth/'+(authMode==='login'?'login':'register'),{method:'POST',body:JSON.stringify(values)});localStorage.setItem('smartAmbulanceToken',data.token);currentUser=data.user;localStorage.setItem('smartAmbulanceUser',JSON.stringify(currentUser));updateAccountUI();$('accountPanel').open=false;e.target.reset();refresh()}catch(error){alert(error.message)}});
 $('logoutButton').addEventListener('click',()=>{localStorage.removeItem('smartAmbulanceToken');localStorage.removeItem('smartAmbulanceUser');currentUser=null;updateAccountUI();refresh()});
$('hospitalForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target),v=Object.fromEntries(f);v.specialties=v.specialties.split(',').map(x=>x.trim()).filter(Boolean);v.bedsAvailable=Number(v.bedsAvailable);v.lat=Number(v.lat);v.lng=Number(v.lng);try{await request('/hospitals',{method:'POST',body:JSON.stringify(v)});e.target.reset();refresh()}catch(err){alert(err.message)}});
$('ambulanceForm').addEventListener('submit',async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.lat=Number(v.lat);v.lng=Number(v.lng);try{await request('/ambulances',{method:'POST',body:JSON.stringify(v)});e.target.reset();refresh()}catch(err){alert(err.message)}});
$('useLocationButton').addEventListener('click',()=>{
 if(!navigator.geolocation){alert('Geolocation is not supported by this browser.');return;}
 navigator.geolocation.getCurrentPosition(position=>{
  document.querySelector('[name="patientLat"]').value=position.coords.latitude.toFixed(6);
  document.querySelector('[name="patientLng"]').value=position.coords.longitude.toFixed(6);
  const pickup=document.querySelector('[name="pickupLocation"]');
  if(!pickup.value) pickup.value='Current mobile device location';
 },()=>alert('Location permission was denied or unavailable.'),{enableHighAccuracy:true,timeout:10000,maximumAge:30000});
});
$('dispatchForm').addEventListener('submit',async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.patientLat=Number(v.patientLat);v.patientLng=Number(v.patientLng);try{const d=await request('/dispatch',{method:'POST',body:JSON.stringify(v)});$('dispatchResult').innerHTML=`<div class="success"><b>Ambulance dispatched successfully (simulation)</b><p>Ambulance: ${escapeHTML(d.ambulance.vehicleNo)} · Driver: ${escapeHTML(d.ambulance.driver)}</p><p>Recommended hospital: ${escapeHTML(d.hospital.name)}</p><p>Estimated distance: ${escapeHTML(d.trip.distanceKm)} km · Estimated time: ${escapeHTML(d.trip.etaMinutes)} minutes</p><p class="muted">ETA is a simple distance-based estimate, not live traffic data.</p></div>`;refresh()}catch(err){$('dispatchResult').innerHTML=`<div class="error">${escapeHTML(err.message)}</div>`}});
initMap();updateAccountUI();validateSavedLogin().then(refresh);setInterval(refresh,20000);
