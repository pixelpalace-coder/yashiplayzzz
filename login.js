import { 
    auth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    GoogleAuthProvider, 
    signInWithPopup, 
    onAuthStateChanged 
} from "./firebase.js";

// Audio Context for sound effects
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

const SoundManager = {
    playHover: () => {
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    },
    playClick: () => {
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    }
};

// Particles logic for the login page
function createParticles() {
    const container = document.getElementById('particles-container');
    if (!container) return;
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        const size = Math.random() * 2 + 1;
        const color = Math.random() > 0.5 ? '#ff2a6d' : '#8a2be2';
        Object.assign(p.style, {
            position: 'absolute',
            width: size + 'px', height: size + 'px',
            background: color,
            borderRadius: '50%',
            top: Math.random() * 100 + '%', left: Math.random() * 100 + '%',
            opacity: Math.random() * 0.5 + 0.1,
            boxShadow: `0 0 8px ${color}`,
            animation: `float ${Math.random() * 8 + 6}s ease-in-out infinite`,
            animationDelay: Math.random() * 5 + 's'
        });
        container.appendChild(p);
    }
}

// Add event listeners for sound effects
document.addEventListener('mouseover', (e) => {
    if(e.target.closest('a, button, .auth-switch a')) {
        SoundManager.playHover();
    }
});
document.addEventListener('click', (e) => {
    if(e.target.closest('a, button, .auth-switch a')) {
        SoundManager.playClick();
    }
});

// Check if user is already logged in, redirect to index
onAuthStateChanged(auth, user => {
    if (user) {
        window.location.href = 'index.html';
    }
});

// UI Elements
const loginView = document.getElementById('login-view');
const googleBtn = document.getElementById('google-login-btn');
const loginError = document.getElementById('login-error');

function showError(el, msg) {
    el.textContent = msg;
    el.style.display = 'block';
}


// Google Login
googleBtn.addEventListener('click', async () => {
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
        // onAuthStateChanged will handle redirect
    } catch (error) {
        showError(loginError, error.message.replace('Firebase: ', ''));
    }
});

window.addEventListener('DOMContentLoaded', () => {
    // Check local storage for theme
    const saved = localStorage.getItem('theme') || 'dark';
    document.body.dataset.theme = saved;
    createParticles();
});
