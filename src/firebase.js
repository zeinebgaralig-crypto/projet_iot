// firebase.js
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCXpnsRoqdCxvAk8qDOjDWJyKHocDHunU0",
  authDomain: "zyneb-motor.firebaseapp.com",
  databaseURL: "https://zyneb-motor-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "zyneb-motor",
  storageBucket: "zyneb-motor.firebasestorage.app",
  messagingSenderId: "907689310239",
  appId: "1:907689310239:web:21374716dcb981dd5bfd2a"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db };
