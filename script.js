
let map = L.map("map").setView([20.5937, 78.9629], 5);

// Dark Map Tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap contributors",
}).addTo(map);

let userMarker, userLocation;

// Load user location on start
function loadUserLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      userLocation = [lat, lng];

      // Center map
      map.setView(userLocation, 14);

      // Add stickman for patient
      userMarker = L.marker(userLocation, {
        icon: L.divIcon({
          className: "custom-icon",
          html: "🧍",
          iconSize: [30, 30],
        }),
      }).addTo(map).bindPopup("📍 You are here!");
    });
  }
}

// Search function with real API
async function searchNearby() {
  const type = document.getElementById("searchType").value;
  const resultsBox = document.getElementById("results");
  resultsBox.innerHTML = "";

  if (!type) {
    resultsBox.innerHTML = "<p>Please select a service.</p>";
    return;
  }

  if (!userLocation) {
    resultsBox.innerHTML = "<p>Location not found. Please allow location access.</p>";
    return;
  }

  let query;
  if (type === "hospital") query = "hospital";
  if (type === "ambulance") query = "ambulance";
  if (type === "medical") query = "pharmacy";

  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=5&addressdetails=1&extratags=1&viewbox=${userLocation[1]-0.05},${userLocation[0]+0.05},${userLocation[1]+0.05},${userLocation[0]-0.05}`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": "HospitalFinderApp" } });
    const data = await res.json();

    if (data.length === 0) {
      resultsBox.innerHTML = "<p>No results found nearby.</p>";
      return;
    }

    data.forEach((place) => {
      const lat = place.lat;
      const lon = place.lon;

      // Marker icons
      let iconHtml = type === "hospital" ? "❣️" : type === "ambulance" ? "🚑" : "💊";

      L.marker([lat, lon], {
        icon: L.divIcon({
          className: "custom-icon",
          html: iconHtml,
          iconSize: [30, 30],
        }),
      }).addTo(map).bindPopup(`${place.display_name}`);

      // Add to results panel
      const card = document.createElement("div");
      card.className = "result-card";
      card.innerHTML = `
        <h3>${place.display_name.split(",")[0]}</h3>
        <p>${place.display_name}</p>
        <p>📍 Lat: ${lat}, Lng: ${lon}</p>
      `;
      resultsBox.appendChild(card);
    });
  } catch (err) {
    resultsBox.innerHTML = "<p>Error fetching data.</p>";
    console.error(err);
  }
}

// Run on page load
loadUserLocation();


// Place this script in a <script> tag or external .js file.
// It attaches click handlers to elements with class "hospital" (using data-* attributes)
// and exposes a global showInfo(name, phone, email) function so map markers can call it.

(function () {
  // ensure DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();

  function init() {
    // create info box if not present
    let box = document.getElementById("infoBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "infoBox";
      box.style.cssText = "position:fixed;right:20px;bottom:20px;min-width:220px;padding:12px;border-radius:8px;background:#111;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,0.4);display:none;z-index:9999";
      document.body.appendChild(box);
    }

    // attach click listeners to any element with class "hospital"
    document.querySelectorAll(".hospital").forEach(el => {
      el.style.cursor = "pointer";
      el.addEventListener("click", () => {
        const name = el.dataset.name || el.textContent.trim() || "Unknown Hospital";
        const phone = el.dataset.phone || "N/A";
        const email = el.dataset.email || "N/A";
        showInfo(name, phone, email);
      });
    });

    // hide on outside click
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#infoBox") && !e.target.closest(".hospital")) {
        hideInfo();
      }
    });

    // expose to window for map marker callbacks
    window.showInfo = showInfo;
    window.hideInfo = hideInfo;
  }

  function showInfo(name, phone, email, extraHtml = "") {
    const box = document.getElementById("infoBox");
    box.innerHTML = `
      <div style="text-align:left">
        <div style="font-weight:700;margin-bottom:6px">${escapeHtml(name)}</div>
        <div style="font-size:13px"><strong>Phone:</strong> ${escapeHtml(phone)}</div>
        <div style="font-size:13px;margin-bottom:8px"><strong>Email:</strong> ${escapeHtml(email)}</div>
        ${extraHtml}
        <div style="text-align:right;margin-top:8px">
          <button id="infoCloseBtn" style="padding:6px 8px;border-radius:6px;border:none;background:#222;color:#fff;cursor:pointer">Close</button>
        </div>
      </div>
    `;
    box.style.display = "block";
    const btn = document.getElementById("infoCloseBtn");
    if (btn) btn.addEventListener("click", hideInfo);
  }

  function hideInfo() {
    const box = document.getElementById("infoBox");
    if (box) box.style.display = "none";
  }

  // small sanitizer for inserted text
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
})();