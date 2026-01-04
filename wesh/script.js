// Récupération des éléments du lecteur
const audioPlayer = document.getElementById('audio-source');
const playPauseBtn = document.getElementById('play-pause-btn');
const progressBar = document.getElementById('progress-bar');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');
const downloadBtn = document.getElementById('download-btn');
const volumeSlider = document.getElementById('volume-slider');
const volumeIcon = document.getElementById('volume-icon');
const timeDisplay = document.getElementById('time-display');
const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');

// Variables pour l'Audio Context
let audioContext;
let analyser;
let dataArray;

// Configuration de la Playlist
const playlist = [
    { title: "Etat d'Esprit", artist: "Wally Seck", file: "uploads/etat_desprit.mp3" },
    { title: "Symphonie", artist: "Wally Seck", file: "uploads/symphonie.mp3" },
    { title: "Apéro", artist: "Wally Seck", file: "uploads/apero.mp3" },
    { title: "Xel Ci Kaw", artist: "Wally Seck", file: "uploads/xel_ci_kaw.mp3" }
];

let currentTrackIndex = 0;

// Fonction appelée quand on clique sur un album
function playTrack(title, artist, audioFile) {
    // On cherche si le morceau cliqué est dans la playlist pour mettre à jour l'index
    const index = playlist.findIndex(track => track.file === audioFile);
    if (index !== -1) {
        currentTrackIndex = index;
    }
    setupAudioContext(); // Initialisation du visualiseur
    loadAndPlay(title, artist, audioFile);
}

function loadAndPlay(title, artist, audioFile) {
    trackTitle.textContent = title;
    trackArtist.textContent = " - " + artist;
    audioPlayer.src = audioFile;
    if (downloadBtn) downloadBtn.href = audioFile; // Met à jour le lien de téléchargement
    audioPlayer.play();
    playPauseBtn.innerHTML = "&#10074;&#10074;"; // Icône Pause
}

// Basculer Lecture / Pause
function togglePlay() {
    setupAudioContext(); // Initialisation au clic sur Play
    if (audioPlayer.paused) {
        audioPlayer.play();
        playPauseBtn.innerHTML = "&#10074;&#10074;";
    } else {
        audioPlayer.pause();
        playPauseBtn.innerHTML = "&#9654;"; // Icône Play
    }
}

// --- VISUALISEUR AUDIO ---
function setupAudioContext() {
    if (!audioContext) {
        // Création du contexte audio (une seule fois)
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaElementSource(audioPlayer);
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        analyser.fftSize = 128; // Précision (plus c'est haut, plus il y a de barres)
        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
        drawVisualizer();
    }
    // Reprendre le contexte s'il est suspendu (sécurité navigateur)
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    // Adapter la taille du canvas
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    analyser.getByteFrequencyData(dataArray);
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    const barWidth = (canvas.width / dataArray.length) * 2.5;
    let barHeight;
    let x = 0;
    for(let i = 0; i < dataArray.length; i++) {
        barHeight = dataArray[i] / 2; // Hauteur de la barre
        // Couleur dynamique (Rose/Rouge du thème)
        canvasCtx.fillStyle = `rgba(255, 0, 85, ${barHeight / 100})`; // Dessiner la barre
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
    }
}

// Gestion de la barre de progression
function seek(event) {
    const container = document.getElementById('progress-container');
    const width = container.clientWidth;
    const clickX = event.offsetX;
    const duration = audioPlayer.duration;
    if (duration) {
        audioPlayer.currentTime = (clickX / width) * duration;
    }
}

// Formatage du temps (MM:SS)
function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return (min < 10 ? "0" + min : min) + ":" + (sec < 10 ? "0" + sec : sec);
}

audioPlayer.ontimeupdate = function() {
    if (audioPlayer.duration) {
        const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        progressBar.style.width = progress + "%";
        // Mise à jour du temps
        const current = formatTime(audioPlayer.currentTime);
        const total = formatTime(audioPlayer.duration);
        if (timeDisplay) timeDisplay.textContent = current + " / " + total;
    }
};

// Gestion du Volume
volumeSlider.oninput = function() {
    audioPlayer.volume = this.value;
    updateVolumeIcon();
};

function toggleMute() {
    if (audioPlayer.volume > 0) {
        audioPlayer.volume = 0;
        volumeSlider.value = 0;
    } else {
        audioPlayer.volume = 1;
        volumeSlider.value = 1;
    }
    updateVolumeIcon();
}

function updateVolumeIcon() {
    if (audioPlayer.volume == 0) volumeIcon.innerHTML = "&#128263;"; // Muet
    else if (audioPlayer.volume < 0.5) volumeIcon.innerHTML = "&#128265;"; // Volume bas
    else volumeIcon.innerHTML = "&#128266;"; // Volume haut
}

// Fonctions Suivant/Précédent
function prevTrack() {
    currentTrackIndex--;
    if (currentTrackIndex < 0) currentTrackIndex = playlist.length - 1; // Boucle vers la fin
    const track = playlist[currentTrackIndex];
    loadAndPlay(track.title, track.artist, track.file);
}

function nextTrack() {
    currentTrackIndex++;
    if (currentTrackIndex >= playlist.length) currentTrackIndex = 0; // Boucle vers le début
    const track = playlist[currentTrackIndex];
    loadAndPlay(track.title, track.artist, track.file);
}

// Quand la musique finit
audioPlayer.onended = function() {
    nextTrack();
};

// --- NAVIGATION SPA (Single Page Application) ---
// Permet de changer de page sans couper la musique
document.addEventListener('DOMContentLoaded', () => {
    const contentContainer = document.getElementById('spa-content');
    const header = document.querySelector('header');

    // Effet de scroll sur le header pour changer son apparence
    if (header) {
        window.addEventListener('scroll', () => {
            // On ajoute la classe 'scrolled' si l'utilisateur a défilé de plus de 50px
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // --- BOUTON RETOUR EN HAUT ---
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            // Affiche le bouton si on a descendu de plus de 300px
            if (window.scrollY > 300) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        });
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Interception des clics sur les liens
    document.body.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        // On ignore si ce n'est pas un lien, si c'est externe, admin, ou téléchargement
        if (!link || !link.href.startsWith(window.location.origin) || link.href.includes('admin.php') || link.hasAttribute('download')) return;
        
        // On ignore les ancres pures (#) sur la même page (ex: clic sur Accueil alors qu'on y est déjà)
        const targetUrl = new URL(link.href);
        if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search && targetUrl.hash) return;
        
        e.preventDefault();
        loadPage(link.href);
    });

    // Interception des formulaires (Recherche, Contact...)
    document.body.addEventListener('submit', (e) => {
        const form = e.target;
        // On laisse l'admin se recharger normalement
        if (form.action.includes('admin.php')) return;
        
        e.preventDefault();
        const method = form.method.toUpperCase();
        const url = form.action;
        const formData = new FormData(form);
        
        if (method === 'POST') {
            contentContainer.style.opacity = '0'; // Fade Out
            setTimeout(() => {
                fetch(url, { method: 'POST', body: formData })
                    .then(response => response.text())
                    .then(html => {
                        updateContent(html, url);
                        contentContainer.style.opacity = '1';
                    })
                    .catch(err => {
                        console.error(err);
                        contentContainer.style.opacity = '1';
                    });
            }, 300);
        } else {
            // GET (Recherche)
            const params = new URLSearchParams(formData);
            // Construction propre de l'URL avec les paramètres
            const fetchUrl = url.split('?')[0] + '?' + params.toString() + (url.includes('#') ? '#' + url.split('#')[1] : '');
            loadPage(fetchUrl);
        }
    });

    // Gestion du bouton Précédent/Suivant du navigateur
    window.addEventListener('popstate', () => {
        loadPage(window.location.href, false);
    });

    function loadPage(url, push = true) {
        contentContainer.style.opacity = '0'; // Fade Out
        setTimeout(() => {
            fetch(url)
                .then(response => response.text())
                .then(html => {
                    updateContent(html, url, push);
                    contentContainer.style.opacity = '1';
                })
                .catch(err => {
                    console.error('Erreur SPA:', err);
                    contentContainer.style.opacity = '1';
                });
        }, 300);
    }

    function updateContent(html, url, push = true) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const newContent = doc.getElementById('spa-content');
        
        if (newContent && contentContainer) {
            contentContainer.innerHTML = newContent.innerHTML;
            document.title = doc.title; // Met à jour le titre de l'onglet
            
            if (push) window.history.pushState({}, '', url); // Change l'URL dans la barre d'adresse
            
            // Gestion du scroll vers l'ancre si nécessaire
            if (url.includes('#')) {
                const anchorId = url.split('#')[1];
                const anchor = document.getElementById(anchorId);
                if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
            } else {
                window.scrollTo(0, 0);
            }
            
            // Ré-initialiser l'animation d'apparition pour le nouveau contenu
            initRevealObserver();
        }
    }

    // Initialiser l'animation au chargement de la page
    initRevealObserver();

    // --- MENU BURGER MOBILE ---
    const burger = document.querySelector('.burger');
    const nav = document.querySelector('nav');
    const navLinks = document.querySelectorAll('nav ul li a'); // Sélectionne les liens
    
    if (burger) {
        burger.addEventListener('click', () => {
            nav.classList.toggle('nav-active'); // Affiche/Cache le menu
            burger.classList.toggle('toggle'); // Anime l'icône
        });
        
        // Fermer le menu quand on clique sur un lien
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('nav-active');
                burger.classList.remove('toggle');
            });
        });
    }

    // --- COMPTE À REBOURS ---
    const countdownContainer = document.getElementById('countdown-timer');
    if (countdownContainer) {
        // Date de sortie (Exemple : J+30). Remplacez par : new Date("Dec 31, 2025 00:00:00").getTime();
        const releaseDate = new Date();
        releaseDate.setDate(releaseDate.getDate() + 30);
        
        // Son de fin (Assurez-vous d'avoir un fichier 'release.mp3' dans uploads)
        const releaseSound = new Audio('uploads/release.mp3');
        let timerInterval;
        
        function updateTimer() {
            const now = new Date().getTime();
            const distance = releaseDate - now;
            
            if (distance < 0) {
                countdownContainer.innerHTML = "<h3>L'album est disponible !</h3>";
                // Arrête le timer et joue le son
                if (timerInterval) clearInterval(timerInterval);
                releaseSound.play().catch(e => console.log("Autoplay bloqué :", e));
                return;
            }
            
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            
            document.getElementById('days').innerText = days < 10 ? '0' + days : days;
            document.getElementById('hours').innerText = hours < 10 ? '0' + hours : hours;
            document.getElementById('minutes').innerText = minutes < 10 ? '0' + minutes : minutes;
            document.getElementById('seconds').innerText = seconds < 10 ? '0' + seconds : seconds;
        }
        
        timerInterval = setInterval(updateTimer, 1000);
        updateTimer();
    }

    // --- MODAL PRÉCOMMANDE ---
    window.openPreorderModal = function(e) {
        if(e) e.preventDefault();
        const modal = document.getElementById('preorder-modal');
        if(modal) {
            modal.style.display = 'flex';
            // Petite animation d'entrée
            const content = modal.querySelector('.modal-content');
            content.style.transform = 'scale(0.7)';
            content.style.opacity = '0';
            setTimeout(() => {
                content.style.transition = 'all 0.3s ease';
                content.style.transform = 'scale(1)';
                content.style.opacity = '1';
            }, 10);
        }
    };
    
    window.closePreorderModal = function() {
        const modal = document.getElementById('preorder-modal');
        if(modal) {
            modal.style.display = 'none';
        }
    };
    
    // Fermer le modal si on clique en dehors
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('preorder-modal');
        if (e.target === modal) {
            closePreorderModal();
        }
    });
});

// --- ANIMATION REVEAL (Apparition au scroll) ---
function initRevealObserver() {
    const revealElements = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                obs.unobserve(entry.target); // On arrête d'observer une fois affiché
            }
        });
    }, {
        root: null,
        threshold: 0.15 // Déclenche quand 15% de l'élément est visible
    });
    revealElements.forEach(el => observer.observe(el));
}