const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
// Initial hardcoded students
const INITIAL_STUDENTS = Array.from({ length: 20 }, (_, i) => ({
    nim: `2023${String(i + 1).padStart(3, '0')}`,
    name: ['Ahmad Rizki', 'Budi Santoso', 'Citra Dewi', 'Dedi Pratama', 'Eka Saputra',
        'Fani Wijaya', 'Gita Permata', 'Hadi Kurniawan', 'Indah Sari', 'Joko Susilo',
        'Kartika Putri', 'Lukman Hakim', 'Maya Anggraini', 'Nina Karlina', 'Oscar Firdaus',
        'Putri Wahyuni', 'Qori Amelia', 'Rudi Hartono', 'Siti Nurhaliza', 'Tono Sutrisno'][i],
    kelas: 'IF-2023',
    status: 'Belum Hadir',
    time: '-',
    descriptors: [] // Array of arrays (serialized Float32Array)
}));

let students = [];
let faceMatcher = null;
let stream = null;
let isDetecting = false;
let detectionInterval;

// DOM Elements
const video = document.getElementById('video');
const canvas = document.getElementById('overlay');
const studentTableBody = document.getElementById('student-table-body');
const statusMessage = document.getElementById('status-message');
const btnStart = document.getElementById('btn-start');
const btnRegister = document.getElementById('btn-register-mode');
const registrationPanel = document.getElementById('registration-panel');
const selectStudent = document.getElementById('select-student');
const btnCapture = document.getElementById('btn-capture');
const btnReset = document.getElementById('btn-reset');
const btnClear = document.getElementById('btn-clear-data');
const loadingOverlay = document.getElementById('loading-overlay');

// Initialize
async function init() {
    try {
        await loadModels();
        loadData();
        renderTable();
        updateStudentSelect();
        loadingOverlay.style.display = 'none';
        statusMessage.innerText = 'Sistem Siap. Silakan mulai kamera.';
    } catch (error) {
        console.error(error);
        statusMessage.innerText = 'Gagal memuat model. Periksa koneksi internet.';
        loadingOverlay.style.display = 'none';
    }
}

async function loadModels() {
    statusMessage.innerText = 'Memuat model AI...';
    await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL) // Fallback/Better accuracy
    ]);
}

function loadData() {
    const stored = localStorage.getItem('attendanceData');
    if (stored) {
        students = JSON.parse(stored);
        rebuildFaceMatcher();
    } else {
        students = JSON.parse(JSON.stringify(INITIAL_STUDENTS));
    }
}

function saveData() {
    localStorage.setItem('attendanceData', JSON.stringify(students));
    renderTable();
}

function rebuildFaceMatcher() {
    const labeledDescriptors = students
        .filter(s => s.descriptors && s.descriptors.length > 0)
        .map(s => {
            const descriptors = s.descriptors.map(d => new Float32Array(d));
            return new faceapi.LabeledFaceDescriptors(s.nim, descriptors);
        });

    if (labeledDescriptors.length > 0) {
        faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);
    } else {
        faceMatcher = null;
    }
}

// UI Rendering
function renderTable() {
    studentTableBody.innerHTML = students.map((s, index) => {
        const statusBadge = s.status === 'Hadir'
            ? `<span class="badge badge-hadir"><i class="bi bi-check-circle-fill"></i> Hadir</span>`
            : `<span class="badge badge-belum"><i class="bi bi-dash-circle"></i> Belum</span>`;

        return `
        <tr style="transition: all 0.3s">
            <td>${index + 1}</td>
            <td>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                    <i class="bi bi-person-circle" style="opacity:0.6"></i> ${s.name}
                </div>
            </td>
            <td>${s.kelas}</td>
            <td>${statusBadge}</td>
            <td style="font-family: monospace;">${s.time}</td>
        </tr>
    `}).join('');
}

function updateStudentSelect() {
    selectStudent.innerHTML = students.map(s =>
        `<option value="${s.nim}">${s.name} (${s.nim})</option>`
    ).join('');
}

// Camera Handling
async function startCamera() {
    if (stream) return;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: {} });
        video.srcObject = stream;

        // Wait for video to play to get dimensions
        video.onloadedmetadata = () => {
            video.play();
            startDetection();
        };

        btnStart.innerHTML = '<i class="bi bi-camera-video-off"></i> Matikan Kamera';
        btnStart.onclick = stopCamera;
        statusMessage.innerText = 'Kamera aktif. Mendeteksi...';
        document.querySelector('.scan-line').style.display = 'block';
    } catch (err) {
        statusMessage.innerText = 'Gagal akses kamera: ' + err.message;
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null;
    }
    clearInterval(detectionInterval);
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);

    btnStart.innerHTML = '<i class="bi bi-power"></i> Mulai Absensi';
    btnStart.onclick = startCamera;
    statusMessage.innerText = 'Kamera mati.';
    document.querySelector('.scan-line').style.display = 'none';
}

// Face Detection Loop
async function startDetection() {
    // Canvas setup
    const displaySize = { width: video.videoWidth, height: video.videoHeight };
    faceapi.matchDimensions(canvas, displaySize);

    detectionInterval = setInterval(async () => {
        if (!video.videoWidth) return;

        // Detect
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptors();

        const resizedDetections = faceapi.resizeResults(detections, displaySize);

        // Clear canvas
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Draw boxes
        faceapi.draw.drawDetections(canvas, resizedDetections);

        // Recognition
        if (faceMatcher) {
            resizedDetections.forEach(detection => {
                const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
                const box = detection.detection.box;
                const label = bestMatch.label === 'unknown' ? 'Tidak Dikenal' : bestMatch.label;
                const drawBox = new faceapi.draw.DrawBox(box, { label: label });
                drawBox.draw(canvas);

                if (bestMatch.label !== 'unknown') {
                    markAttendance(bestMatch.label);
                }
            });
        }
    }, 200); // Check every 200ms
}

function markAttendance(nim) {
    const studentIndex = students.findIndex(s => s.nim === nim);
    if (studentIndex !== -1 && students[studentIndex].status !== 'Hadir') {
        const now = new Date();
        const timeString = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        students[studentIndex].status = 'Hadir';
        students[studentIndex].time = timeString;

        saveData(); // Save to local storage
        renderTable();

        // Visual feedback
        const notification = document.createElement('div');
        notification.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px;">
                <i class="bi bi-check-circle-fill" style="font-size:1.2rem;"></i>
                <div>
                    <strong>Absen Berhasil</strong><br>
                    ${students[studentIndex].name}
                </div>
            </div>
        `;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.background = 'rgba(16, 185, 129, 0.9)';
        notification.style.backdropFilter = 'blur(10px)';
        notification.style.color = 'white';
        notification.style.padding = '15px 20px';
        notification.style.borderRadius = '12px';
        notification.style.zIndex = 10000;
        notification.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.3)';
        notification.style.animation = 'slideIn 0.3s ease-out';

        // Add style for slideIn if not exists (in JS directly for simplicity now)
        notification.style.transform = 'translateX(0)';

        document.body.appendChild(notification);

        // Play sound effect (optional) 
        // const audio = new Audio('ding.mp3'); audio.play().catch(e=>{});

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateY(-20px)';
            notification.style.transition = 'all 0.5s';
            setTimeout(() => notification.remove(), 500);
        }, 3000);
    }
}

// Registration Logic
async function captureFace() {
    if (!stream) {
        alert('Nyalakan kamera terlebih dahulu!');
        return;
    }

    statusMessage.innerText = 'Mencoba menangkap wajah...';

    // Higher accuracy for registration
    const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

    if (detection) {
        const nim = selectStudent.value;
        const student = students.find(s => s.nim === nim);

        if (student) {
            // Save descriptor (convert Float32Array to normal array)
            student.descriptors.push(Array.from(detection.descriptor));
            saveData();
            rebuildFaceMatcher();

            // Success animation/alert
            const btn = document.getElementById('btn-capture');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="bi bi-check-lg"></i> Berhasil!';
            btn.classList.add('btn-success');
            setTimeout(() => {
                btn.innerHTML = originalText;
            }, 2000);

            statusMessage.innerText = `Wajah ${student.name} terdaftar. Siap absen.`;
        }
    } else {
        alert('Wajah tidak terdeteksi. Pastikan wajah terlihat jelas dan pencahayaan cukup.');
    }
}

// Event Listeners
btnStart.onclick = startCamera;
btnReset.onclick = () => {
    if (confirm('Reset absensi hari ini?')) {
        students.forEach(s => {
            s.status = 'Belum Hadir';
            s.time = '-';
        });
        saveData();
    }
};

btnClear.onclick = () => {
    if (confirm('HAPUS SEMUA data wajah registrasi? Tindakan ini tidak bisa dibatalkan.')) {
        localStorage.removeItem('attendanceData');
        location.reload();
    }
};

btnRegister.onclick = () => {
    registrationPanel.classList.toggle('active');
    updateStudentSelect();
};

btnCapture.onclick = captureFace;

// Start
document.addEventListener('DOMContentLoaded', init);

// Add keyframes for notification
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes slideIn {
  from { opacity: 0; transform: translateX(100%); }
  to { opacity: 1; transform: translateX(0); }
}`;
document.head.appendChild(styleSheet);
