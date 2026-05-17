import { 
    auth, db,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged,
    GoogleAuthProvider, signInWithPopup,
    collection, addDoc, getDocs, query, where, deleteDoc, doc,
    onSnapshot, orderBy, serverTimestamp, setDoc, getDoc
} from "./firebase.js";

// ===== CONFIG =====
const API_KEY = "AIzaSyBB5crsiN_2Aa1Gjinei_EGtyetTBdgJDI";
const CHANNEL_ID = "UCl1JIFU1ECa2DkaAgHIrXZw";
const ADMIN_EMAIL = "yashi@admin.com";
let currentUser = null;
let isCurrentlyLive = false;
let adminSettings = { featuredVideoId: "", bioText: "", liveOverride: false, instaPosts: [] };

// ===== SOUND SYSTEM =====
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
    },
    playGlitch: () => {
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(200, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    }
};

// ===== CYBER LOADER =====
window.addEventListener('load', () => {
    const loader = document.getElementById('cyber-loader');
    if (loader) {
        setTimeout(() => {
            loader.classList.add('hidden');
            SoundManager.playGlitch();
        }, 800);
    }
});

// ===== INTERACTIVE SOUNDS =====
document.addEventListener('mouseover', (e) => {
    if(e.target.closest('a, button, .video-card, .short-card')) {
        SoundManager.playHover();
    }
});
document.addEventListener('click', (e) => {
    if(e.target.closest('a, button, .video-card, .short-card')) {
        SoundManager.playClick();
    }
});

// ===== THEME =====
function initTheme() {
    const saved = localStorage.getItem('theme') || 'dark';
    document.body.dataset.theme = saved;
    document.getElementById('theme-icon').textContent = saved === 'dark' ? '🌙' : '☀️';
}

document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const current = document.body.dataset.theme;
    const next = current === 'dark' ? 'light' : 'dark';
    document.body.dataset.theme = next;
    localStorage.setItem('theme', next);
    document.getElementById('theme-icon').textContent = next === 'dark' ? '🌙' : '☀️';
});

// ===== NAVBAR =====
const header = document.getElementById('header');
const navIndicator = document.querySelector('.nav-indicator');
// Exclude login button from the sliding indicator
const navLinksItems = document.querySelectorAll('.nav-links a:not(.login-btn)');

function updateNavIndicator(el) {
    if (!navIndicator || !el || el.classList.contains('login-btn')) {
        if (navIndicator) navIndicator.style.opacity = '0';
        return;
    }
    const rect = el.getBoundingClientRect();
    const navRect = el.closest('nav').getBoundingClientRect();
    
    navIndicator.style.width = `${rect.width}px`;
    navIndicator.style.height = `${rect.height}px`;
    navIndicator.style.left = `${rect.left - navRect.left}px`;
    navIndicator.style.top = `${rect.top - navRect.top}px`;
    navIndicator.style.opacity = '1';
}

window.addEventListener('scroll', () => {
    header?.classList.toggle('scrolled', window.scrollY > 50);
    highlightActiveSection();
});

function highlightActiveSection() {
    const sections = document.querySelectorAll('section[id]');
    const links = document.querySelectorAll('.nav-links a:not(.login-btn)');
    let current = '';
    
    sections.forEach(sec => {
        const sectionTop = sec.offsetTop;
        if (window.scrollY >= sectionTop - 150) {
            current = sec.id;
        }
    });

    // Handle home specifically when at the very top
    if (window.scrollY < 100) current = 'home';
    
    links.forEach(link => { 
        const isActive = link.getAttribute('href') === `#${current}`;
        link.classList.toggle('active', isActive);
        if (isActive) updateNavIndicator(link);
    });
}

// Hover indicator
document.querySelectorAll('.nav-links a:not(.login-btn)').forEach(link => {
    link.addEventListener('mouseenter', () => updateNavIndicator(link));
    link.addEventListener('mouseleave', () => {
        const activeLink = document.querySelector('.nav-links a.active:not(.login-btn)');
        if (activeLink) updateNavIndicator(activeLink);
        else navIndicator.style.opacity = '0';
    });
});

// ===== HAMBURGER =====
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');
hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('active');
});
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
        hamburger?.classList.remove('active');
        navLinks?.classList.remove('active');
    });
});

// ===== SCROLL ANIMATIONS =====
const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.08 });
document.querySelectorAll('section:not(.no-observe)').forEach(s => observer.observe(s));

// ===== PARTICLES =====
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

// ===== SPARKLES & HEARTS =====
const EMOJIS = ['🎮', '🎧', '🕹️', '🏆', '📸'];
function createHeart() {
    const social = document.getElementById('social');
    if (!social) return;
    const h = document.createElement('div');
    h.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    Object.assign(h.style, {
        position: 'absolute',
        left: Math.random() * 90 + 5 + '%',
        top: '100%',
        fontSize: (Math.random() * 14 + 8) + 'px',
        opacity: Math.random() * 0.5 + 0.2,
        pointerEvents: 'none',
        zIndex: '0',
        transition: 'all 4s ease-out'
    });
    social.appendChild(h);
    setTimeout(() => {
        h.style.top = '-15%';
        h.style.transform = `translateX(${(Math.random() - 0.5) * 60}px)`;
        h.style.opacity = '0';
    }, 80);
    setTimeout(() => h.remove(), 4100);
}

// ===== RIPPLE =====
document.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    const ripple = document.createElement('span');
    const rect = btn.getBoundingClientRect();
    Object.assign(ripple.style, {
        position: 'absolute', borderRadius: '50%',
        width: '100px', height: '100px',
        background: 'rgba(255,255,255,0.2)',
        top: (e.clientY - rect.top - 50) + 'px',
        left: (e.clientX - rect.left - 50) + 'px',
        transform: 'scale(0)',
        animation: 'ripple 0.5s linear',
        pointerEvents: 'none'
    });
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 550);
});

// ===== LIVE =====
async function checkLiveStatus() {
    const liveSection = document.getElementById('live');
    const liveTitle = document.getElementById('live-title');
    const livePlayer = document.getElementById('live-player');
    if (!liveSection) return;

    if (adminSettings.liveOverride) {
        if (!isCurrentlyLive) {
            if (liveTitle) liveTitle.innerText = "🔴 Special Session Live!";
            if (livePlayer) livePlayer.innerHTML = `<iframe src="https://www.youtube.com/embed/${adminSettings.featuredVideoId || 'dQw4w9WgXcQ'}?autoplay=1&mute=1" allowfullscreen></iframe>`;
            liveSection.style.removeProperty('display');
            liveSection.classList.add('visible');
            isCurrentlyLive = true;
        }
        return;
    }

    try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${CHANNEL_ID}&eventType=live&type=video&key=${API_KEY}`);
        const data = await res.json();
        if (data.items?.length && data.items[0].snippet.liveBroadcastContent === 'live') {
            const { videoId } = data.items[0].id;
            const title = data.items[0].snippet.title;
            if (!isCurrentlyLive) {
                if (liveTitle) liveTitle.innerText = title;
                if (livePlayer) livePlayer.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1" allowfullscreen></iframe>`;
                liveSection.style.removeProperty('display');
                liveSection.classList.add('visible');
                isCurrentlyLive = true;
            }
        } else {
            liveSection.style.display = 'none';
            if (livePlayer) livePlayer.innerHTML = '';
            isCurrentlyLive = false;
        }
    } catch { liveSection.style.display = 'none'; isCurrentlyLive = false; }
}

// ===== VIDEOS =====
function showVideoSkeletons() {
    const vc = document.getElementById('video-container');
    const sc = document.getElementById('shorts-container');
    if (vc) vc.innerHTML = Array(6).fill(`
        <div class="video-card glass-card skeleton-card">
            <div class="skeleton-thumb"></div>
            <div class="skeleton-line" style="width:80%;margin:1rem 1rem 0.5rem;"></div>
            <div class="skeleton-line" style="width:55%;margin:0 1rem 1rem;"></div>
        </div>`).join('');
    if (sc) sc.innerHTML = Array(4).fill(`
        <div class="short-card glass-card skeleton-card" style="flex-shrink:0;width:180px;">
            <div class="skeleton-thumb" style="aspect-ratio:9/16;"></div>
        </div>`).join('');
}

function parseDurationSeconds(iso) {
    // Parses ISO 8601 PT#H#M#S → seconds
    const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 999;
    return ((+match[1] || 0) * 3600) + ((+match[2] || 0) * 60) + (+match[3] || 0);
}

async function fetchYouTubeVideos() {
    const vc = document.getElementById('video-container');
    const sc = document.getElementById('shorts-container');
    if (!vc || !sc) return;

    // UPLOADS PLAYLIST ID: Change UC to UU in Channel ID
    const UPLOADS_PLAYLIST_ID = CHANNEL_ID.replace('UC', 'UU');

    // Check Cache First
    const cachedVideos = localStorage.getItem('yt_videos_cache');
    const cachedShorts = localStorage.getItem('yt_shorts_cache');
    const cacheTime = localStorage.getItem('yt_cache_time');
    const isCacheFresh = cacheTime && (Date.now() - cacheTime < 1000 * 60 * 5); // Reduce to 5 mins for "Real-Time" feel

    if (cachedVideos && cachedShorts && isCacheFresh) {
        vc.innerHTML = cachedVideos;
        sc.innerHTML = cachedShorts;
        checkFavorites();
        return;
    } else if (cachedVideos && cachedShorts) {
        // Show stale cache while revalidating
        vc.innerHTML = cachedVideos;
        sc.innerHTML = cachedShorts;
        checkFavorites();
    } else {
        showVideoSkeletons();
    }

    try {
        // Fetch from Uploads Playlist for perfect order and real-time accuracy
        const playlistRes = await fetch(
            `https://www.googleapis.com/youtube/v3/playlistItems?key=${API_KEY}&playlistId=${UPLOADS_PLAYLIST_ID}&part=snippet,contentDetails&maxResults=15`
        );
        if (!playlistRes.ok) throw new Error(`API error ${playlistRes.status}`);
        const playlistData = await playlistRes.json();

        if (!playlistData.items || playlistData.items.length === 0) throw new Error('No videos returned');

        // Fetch video details for duration (to detect Shorts)
        const ids = playlistData.items.map(i => i.contentDetails.videoId).join(',');
        const detailRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?key=${API_KEY}&id=${ids}&part=contentDetails,snippet`
        );
        const detailData = await detailRes.json();

        const allVideos = (detailData.items || []).map(v => ({
            id: v.id,
            title: v.snippet.title,
            thumbnail: v.snippet.thumbnails?.high?.url || v.snippet.thumbnails?.medium?.url,
            duration: parseDurationSeconds(v.contentDetails.duration),
            isShort: parseDurationSeconds(v.contentDetails.duration) <= 90 || v.snippet.title.toLowerCase().includes('#shorts'),
            publishedAt: v.snippet.publishedAt
        }));

        let regular = allVideos.filter(v => !v.isShort).slice(0, 6);
        const shorts  = allVideos.filter(v => v.isShort).slice(0, 6);

        if (adminSettings.featuredVideoId) {
            const alreadyIn = regular.find(v => v.id === adminSettings.featuredVideoId);
            if (!alreadyIn) {
                regular.unshift({
                    id: adminSettings.featuredVideoId,
                    title: '⭐ FEATURED VIDEO',
                    thumbnail: `https://img.youtube.com/vi/${adminSettings.featuredVideoId}/hqdefault.jpg`,
                    isShort: false
                });
            }
        }

        const videosHTML = regular.map(v => `
            <div class="video-card glass-card">
                <a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">
                    <div class="video-thumb-wrap">
                        <img src="${v.thumbnail}" class="video-thumbnail" alt="${v.title}" loading="lazy">
                        ${(Date.now() - new Date(v.publishedAt).getTime() < 86400000) ? '<span class="new-badge">NEW</span>' : ''}
                    </div>
                    <div class="video-title">${v.title}</div>
                </a>
                <div class="video-interactions">
                    <button class="fav-btn" data-videoid="${v.id}">❤️ Favorite</button>
                    <div class="comments-section">
                        <div class="comments-list" id="comments-${v.id}"></div>
                        <div class="comment-form">
                            <input type="text" class="comment-input" placeholder="Say something..." id="input-${v.id}">
                            <button class="btn neon-btn post-comment-btn" data-videoid="${v.id}">Post</button>
                        </div>
                    </div>
                </div>
            </div>`).join('') || '<p class="api-fallback">No videos found. Check back soon! 💙</p>';

        const shortsHTML = shorts.map(s => `
            <a href="https://www.youtube.com/shorts/${s.id}" target="_blank" rel="noopener" class="short-card glass-card">
                <div class="short-thumb-wrap">
                    <img src="${s.thumbnail}" class="short-thumbnail" alt="${s.title}" loading="lazy">
                    ${(Date.now() - new Date(s.publishedAt).getTime() < 86400000) ? '<span class="new-badge">NEW</span>' : ''}
                </div>
                <div class="short-title">${s.title}</div>
            </a>`).join('') || '<p class="api-fallback" style="padding:1rem;">No Shorts yet 💙</p>';

        // Update UI
        vc.innerHTML = videosHTML;
        sc.innerHTML = shortsHTML;

        // Cache for next time
        localStorage.setItem('yt_videos_cache', videosHTML);
        localStorage.setItem('yt_shorts_cache', shortsHTML);
        localStorage.setItem('yt_cache_time', Date.now().toString());

        regular.forEach(v => {
            const el = document.getElementById(`comments-${v.id}`);
            if (el) loadComments(v.id, el);
        });
        checkFavorites();

    } catch (err) {
        console.error('YouTube fetch error:', err);
    }
}

// ===== INSTAGRAM EMBEDS =====
function renderInstagram() {
    const grid = document.querySelector('.instagram-embed-grid');
    if (!grid) return;
    
    // Default posts if none in admin settings
    const defaultPosts = [
        'https://www.instagram.com/reel/DXnagt8gbGc/',
        'https://www.instagram.com/reel/DXcSz7wgbYF/',
        'https://www.instagram.com/reel/DXg9c9wgQ5m/',
        'https://www.instagram.com/reel/DX1j7yrhHQO/'
    ];
    
    const posts = (adminSettings.instaPosts && adminSettings.instaPosts.length > 0) 
                  ? adminSettings.instaPosts 
                  : defaultPosts;

    grid.innerHTML = posts.map(url => `
        <div class="insta-embed-card glass-card">
            <blockquote class="instagram-media" data-instgrm-permalink="${url.trim()}" data-instgrm-version="14"></blockquote>
        </div>`).join('');
    
    if (window.instgrm) {
        window.instgrm.Embeds.process();
    } else {
        // Load the script if not present
        const script = document.createElement('script');
        script.async = true;
        script.src = "//www.instagram.com/embed.js";
        document.body.appendChild(script);
    }
}

// ===== FIRESTORE =====
async function toggleFavorite(videoId, btn) {
    if (!currentUser) { alert('Please login first 💖'); return; }
    const q = query(collection(db, 'favorites'), where('userEmail', '==', currentUser.email), where('videoId', '==', videoId));
    const snap = await getDocs(q);
    if (!snap.empty) {
        snap.forEach(async d => await deleteDoc(doc(db, 'favorites', d.id)));
        btn.classList.remove('active');
    } else {
        await addDoc(collection(db, 'favorites'), { userEmail: currentUser.email, videoId });
        btn.classList.add('active');
    }
}

async function checkFavorites() {
    if (!currentUser) return;
    const snap = await getDocs(query(collection(db, 'favorites'), where('userEmail', '==', currentUser.email)));
    const ids = new Set(snap.docs.map(d => d.data().videoId));
    document.querySelectorAll('.fav-btn').forEach(btn => { if (ids.has(btn.dataset.videoid)) btn.classList.add('active'); });
}

function loadComments(videoId, el) {
    const q = query(collection(db, 'comments'), where('videoId', '==', videoId), orderBy('timestamp', 'desc'));
    onSnapshot(q, snap => {
        el.innerHTML = snap.docs.map(d => `
            <div class="comment-item">
                <div class="comment-user">${d.data().userEmail.split('@')[0]}</div>
                <div class="comment-text">${d.data().commentText}</div>
            </div>`).join('') || '<p style="font-size:0.8rem;color:var(--muted)">No comments yet 💬</p>';
    });
}

async function addComment(videoId, text, input) {
    if (!currentUser) { alert('Please login first 💖'); return; }
    if (!text.trim()) return;
    await addDoc(collection(db, 'comments'), { userEmail: currentUser.email, videoId, commentText: text, timestamp: serverTimestamp() });
    input.value = '';
}

// Event delegation
document.addEventListener('click', e => {
    const fav = e.target.closest('.fav-btn');
    if (fav) toggleFavorite(fav.dataset.videoid, fav);
    if (e.target.classList.contains('post-comment-btn')) {
        const id = e.target.dataset.videoid;
        const inp = document.getElementById(`input-${id}`);
        if (inp) addComment(id, inp.value, inp);
    }
});

// ===== ADMIN =====
async function loadAdminSettings() {
    try {
        const snap = await getDoc(doc(db, 'settings', 'main'));
        if (snap.exists()) { adminSettings = snap.data(); applyAdminSettings(); }
    } catch {}
}

function applyAdminSettings() {
    const bio = document.getElementById('bio-container');
    if (bio && adminSettings.bioText) bio.innerHTML = `<p>${adminSettings.bioText}</p>`;
    const fi = document.getElementById('featured-video-input');
    const bi = document.getElementById('bio-edit-input');
    const ls = document.getElementById('live-override-status');
    if (fi) fi.value = adminSettings.featuredVideoId || '';
    if (bi) bi.value = adminSettings.bioText || '';
    if (ls) ls.textContent = `Override: ${adminSettings.liveOverride ? '🔴 ON' : '⚫ OFF'}`;
    const ii = document.getElementById('insta-feed-input');
    if (ii) ii.value = (adminSettings.instaPosts || []).join(', ');
}

async function saveAdmin() {
    if (!currentUser || currentUser.email !== ADMIN_EMAIL) return;
    try { await setDoc(doc(db, 'settings', 'main'), adminSettings); applyAdminSettings(); checkLiveStatus(); alert('Saved ✨'); }
    catch(e) { alert('Error: ' + e.message); }
}

document.getElementById('save-featured-btn')?.addEventListener('click', () => { adminSettings.featuredVideoId = document.getElementById('featured-video-input')?.value || ''; saveAdmin(); });
document.getElementById('save-bio-btn')?.addEventListener('click', () => { adminSettings.bioText = document.getElementById('bio-edit-input')?.value || ''; saveAdmin(); });
document.getElementById('toggle-live-override')?.addEventListener('click', () => { adminSettings.liveOverride = !adminSettings.liveOverride; saveAdmin(); });
document.getElementById('save-insta-btn')?.addEventListener('click', () => {
    const val = document.getElementById('insta-feed-input')?.value || '';
    adminSettings.instaPosts = val.split(',').map(s => s.trim()).filter(s => s.length > 0);
    saveAdmin();
});

const adminPanel = document.getElementById('admin-panel');
document.getElementById('toggle-admin-btn')?.addEventListener('click', () => { if (adminPanel) { adminPanel.style.display = 'flex'; } });
document.getElementById('close-admin')?.addEventListener('click', () => { if (adminPanel) adminPanel.style.display = 'none'; });

// ===== AUTH STATE =====
onAuthStateChanged(auth, user => {
    currentUser = user;
    const authNavItem = document.getElementById('auth-nav-item');
    const userNavItem = document.getElementById('user-nav-item');
    
    if (authNavItem) authNavItem.style.display = user ? 'none' : 'block';
    if (userNavItem) userNavItem.style.display = user ? 'flex' : 'none';
    
    if (user) {
        const emailEl = document.getElementById('user-email');
        if (emailEl) emailEl.textContent = user.displayName || user.email;
        const adminToggle = document.getElementById('admin-toggle-container');
        if (adminToggle) adminToggle.style.display = user.email === ADMIN_EMAIL ? 'block' : 'none';
        checkFavorites();
    } else {
        const adminToggle = document.getElementById('admin-toggle-container');
        if (adminToggle) adminToggle.style.display = 'none';
        document.querySelectorAll('.fav-btn').forEach(b => b.classList.remove('active'));
    }
});

// Logout
document.getElementById('logout-btn')?.addEventListener('click', e => { 
    e.preventDefault(); 
    signOut(auth); 
});

// ===== SUBSCRIBER COUNT =====
async function fetchSubscriberCount() {
    const subCountEl = document.getElementById('yt-sub-count');
    if (!subCountEl) return;
    try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${CHANNEL_ID}&key=${API_KEY}`);
        const data = await res.json();
        if (data.items && data.items.length > 0) {
            let count = parseInt(data.items[0].statistics.subscriberCount);
            if (count >= 1000000) {
                count = (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
            } else if (count >= 1000) {
                count = (count / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
            }
            subCountEl.textContent = count;
        } else {
            subCountEl.textContent = "N/A";
        }
    } catch (e) {
        subCountEl.textContent = "N/A";
    }
}

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    createParticles();
    
    // Non-blocking parallel initialization
    loadAdminSettings().then(() => {
        // Re-fetch videos if admin settings might have changed something like featured video
        // but fetchYouTubeVideos already handles initial load
    });
    
    fetchSubscriberCount();
    fetchYouTubeVideos();
    renderInstagram();
    checkLiveStatus();
    
    setInterval(fetchSubscriberCount, 300000); // update subs every 5 mins
    setInterval(checkLiveStatus, 120000);
    setInterval(createHeart, 3000);
});
