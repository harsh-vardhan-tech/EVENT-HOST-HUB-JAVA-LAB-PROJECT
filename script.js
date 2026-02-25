/* ==============================================
   1. DATABASE LOGIC (LOCALSTORAGE)
   ============================================== */
const demoEvents = [
    { id: 101, name: "Neon DJ Night 🎧", date: "2026-03-20T20:00", loc: "Sky Club, Jaipur", price: "500" },
    { id: 102, name: "Java Hackathon 💻", date: "2026-04-05T09:00", loc: "CSE Block, Lab 4", price: "0" },
    { id: 103, name: "Gaming War 🎮", date: "2026-04-12T15:00", loc: "Cyber Hub", price: "200" }
];

// Initialize Events
let events = JSON.parse(localStorage.getItem("eh_events"));
if (!events || events.length === 0) {
    events = demoEvents;
    localStorage.setItem("eh_events", JSON.stringify(events));
}

// Initialize Bookings
let myBookings = JSON.parse(localStorage.getItem("eh_bookings")) || [];

function saveData() {
    localStorage.setItem("eh_events", JSON.stringify(events));
    localStorage.setItem("eh_bookings", JSON.stringify(myBookings));
}

function formatDateTime(datetimeStr) {
    const date = new Date(datetimeStr);
    return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}


/* ==============================================
   2. THREE.JS & OVERLAPPING SCROLL ANIMATIONS
   ============================================== */
const canvas = document.getElementById("bgCanvas");
if (canvas) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.position.z = 30;

    const geometry = new THREE.IcosahedronGeometry(1.2, 0);
    const material = new THREE.MeshBasicMaterial({ color: 0xff00cc, wireframe: true });
    const shapes = [];

    for (let i = 0; i < 60; i++) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set((Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80);
        scene.add(mesh);
        shapes.push(mesh);
    }

    let scrollSpeed = 0;
    window.addEventListener("scroll", () => {
        scrollSpeed = window.scrollY * 0.003;
        camera.position.y = -window.scrollY * 0.02; // Parallax
    });

    function animate() {
        requestAnimationFrame(animate);
        shapes.forEach(s => {
            s.rotation.x += 0.002;
            s.rotation.y += 0.003;
            s.position.y += 0.01 + scrollSpeed;
            if (s.position.y > 40) s.position.y = -40;
        });
        renderer.render(scene, camera);
    }
    animate();
}

// GSAP Overlapping Fade Logic (Only runs on index.html)
if(document.querySelector(".scroll-container")) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray(".glass-panel").forEach((panel, i) => {
        gsap.from(panel.querySelector(".content-box"), {
            y: 100,
            opacity: 0,
            duration: 1,
            scrollTrigger: {
                trigger: panel,
                start: "top 70%",
                toggleActions: "play none none reverse"
            }
        });
    });
}


/* ==============================================
   3. JOIN PAGE: RENDER & BOOKING/CANCEL LOGIC
   ============================================== */
const availableGrid = document.getElementById("availableGrid");
const bookedGrid = document.getElementById("bookedGrid");

function renderJoinPage() {
    if (!availableGrid || !bookedGrid) return;

    availableGrid.innerHTML = "";
    bookedGrid.innerHTML = "";

    events.forEach(ev => {
        const isBooked = myBookings.includes(ev.id);
        const priceText = ev.price == 0 ? "FREE" : `₹${ev.price}`;
        const fDate = formatDateTime(ev.date);

        const cardHTML = `
            <div class="event-card">
                <span class="price-tag">${priceText}</span>
                <h3>${ev.name}</h3>
                <p style="color:#aaa; margin: 10px 0; font-size: 14px;">📅 ${fDate} <br> 📍 ${ev.loc}</p>
                ${isBooked 
                    ? `<button onclick="cancelEvent(${ev.id})" class="btn danger w-100">❌ Cancel Booking</button>`
                    : `<button onclick="bookEvent(${ev.id})" class="btn primary w-100">🎟 Book Ticket</button>`
                }
            </div>
        `;

        if (isBooked) {
            bookedGrid.innerHTML += cardHTML;
        } else {
            availableGrid.innerHTML += cardHTML;
        }
    });

    if(bookedGrid.innerHTML === "") {
        bookedGrid.innerHTML = "<p style='color:#777;'>You haven't booked any events yet.</p>";
    }
}

window.bookEvent = function(id) {
    if(!myBookings.includes(id)) {
        myBookings.push(id);
        saveData();
        renderJoinPage();
    }
};

window.cancelEvent = function(id) {
    if(confirm("Are you sure you want to cancel your ticket?")) {
        myBookings = myBookings.filter(bId => bId !== id);
        saveData();
        renderJoinPage();
    }
};

if(availableGrid) renderJoinPage();


/* ==============================================
   4. HOST PAGE: ADD, EDIT, DELETE LOGIC
   ============================================== */
const hostForm = document.getElementById("hostForm");
const hostList = document.getElementById("hostList");

function renderHostList() {
    if (!hostList) return;
    hostList.innerHTML = "";
    
    events.forEach(ev => {
        hostList.innerHTML += `
            <div class="list-item">
                <div>
                    <h4>${ev.name}</h4>
                    <p style="color:#aaa; font-size:12px;">${formatDateTime(ev.date)}</p>
                </div>
                <div class="actions">
                    <button onclick="editEvent(${ev.id})" class="btn edit-btn">Edit</button>
                    <button onclick="deleteEvent(${ev.id})" class="btn danger">Delete</button>
                </div>
            </div>
        `;
    });
}

if (hostForm) {
    renderHostList();

    hostForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const id = document.getElementById("eventId").value;
        const name = document.getElementById("eventName").value;
        const date = document.getElementById("eventDate").value;
        const loc = document.getElementById("eventLoc").value;
        const price = document.getElementById("eventPrice").value;

        if (id) {
            const index = events.findIndex(ev => ev.id == id);
            events[index] = { id: Number(id), name, date, loc, price };
            document.getElementById("saveBtn").innerText = "Publish Event";
        } else {
            events.push({ id: Date.now(), name, date, loc, price });
        }

        saveData();
        hostForm.reset();
        document.getElementById("eventId").value = "";
        renderHostList();
    });
}

window.deleteEvent = function(id) {
    if(confirm("Delete this event completely?")) {
        events = events.filter(ev => ev.id !== id);
        // Also remove from bookings if deleted
        myBookings = myBookings.filter(bId => bId !== id);
        saveData();
        renderHostList();
    }
};

window.editEvent = function(id) {
    const ev = events.find(e => e.id === id);
    document.getElementById("eventId").value = ev.id;
    document.getElementById("eventName").value = ev.name;
    document.getElementById("eventDate").value = ev.date;
    document.getElementById("eventLoc").value = ev.loc;
    document.getElementById("eventPrice").value = ev.price;
    document.getElementById("saveBtn").innerText = "Update Event";
    window.scrollTo({ top: 0, behavior: 'smooth' });
};