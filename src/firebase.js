import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBSON8VC4cHKvTpy5HDx8Be9gFdKFfaZ5Y",
  authDomain: "meowledger-d732b.firebaseapp.com",
  projectId: "meowledger-d732b",
  storageBucket: "meowledger-d732b.firebasestorage.app",
  messagingSenderId: "386239227498",
  appId: "1:386239227498:web:71b601a62957616024cc13",
  measurementId: "G-3QLFYD23JG"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);