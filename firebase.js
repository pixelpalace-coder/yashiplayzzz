import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.1/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.12.1/firebase-auth.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    getDocs, 
    query, 
    where, 
    deleteDoc, 
    doc, 
    onSnapshot,
    orderBy,
    serverTimestamp,
    setDoc,
    getDoc 
} from "https://www.gstatic.com/firebasejs/10.12.1/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyDNACbKmDuNU593slP82Jb9dsfp8iqUGIo",
  authDomain: "yashiplayzzzbaddie.firebaseapp.com",
  projectId: "yashiplayzzzbaddie",
  storageBucket: "yashiplayzzzbaddie.firebasestorage.app",
  messagingSenderId: "268922193965",
  appId: "1:268922193965:web:fd42a99f9e2314ad7690a4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { 
    auth, 
    db,
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    collection, 
    addDoc, 
    getDocs, 
    query, 
    where, 
    deleteDoc, 
    doc, 
    onSnapshot,
    orderBy,
    serverTimestamp,
    setDoc,
    getDoc,
    GoogleAuthProvider,
    signInWithPopup
};
