import React, { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import { db } from "./firebase";
import { ref, onValue, remove } from "firebase/database"; 
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip,
} from "chart.js";

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Legend,
  Tooltip
);

function Dashboard() {
  const [dataList, setDataList] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [lastEvent, setLastEvent] = useState("Aucun événement pour le moment.");
  const [history, setHistory] = useState([]);

 useEffect(() => {
  const dbRef = ref(db, "moteurs");

  onValue(dbRef, (snapshot) => {
    const val = snapshot.val();
    if (!val) {
      setDataList([]);
      return;
    }

    // Get current timestamp
    const now = Date.now();
    
    // Check if data is in the format from your image (direct values, not nested objects)
    if (val.courant !== undefined && val.temperature !== undefined && val.vibration !== undefined) {
      // Data is in the format: {courant: 5, temperature: 29, vibration: 2}
      const newEntry = {
        id: `data_${now}`,
        courant: val.courant,
        temperature: val.temperature,
        vibration: val.vibration,
        timestamp: now
      };
      
      setDataList([newEntry]);
      
      // Ajouter à l'historique pour les graphiques
      setHistory(prev => {
        const updated = [...prev, newEntry];
        // Garder seulement les 20 dernières valeurs
        return updated.slice(-20);
      });
      
      checkAlerts(newEntry);
    } else {
      // Handle if data comes as multiple entries with IDs
      const list = Object.entries(val).map(([id, v]) => ({
        id,
        courant: v.courant,
        temperature: v.temperature,
        vibration: v.vibration,
        timestamp: v.timestamp || now,
      }));

      list.sort((a, b) => a.timestamp - b.timestamp);
      setDataList(list);
      
      // Ajouter à l'historique pour les graphiques
      if (list.length > 0) {
        setHistory(prev => {
          const newHistory = [...prev, ...list.slice(-1)]; // Prendre le dernier élément
          // Garder seulement les 20 dernières valeurs
          return newHistory.slice(-20);
        });
        checkAlerts(list[list.length - 1]);
      }
    }
  });
}, []);

  // ---------------- ALERT SYSTEM -----------------
  const checkAlerts = (data) => {
    const tempAlerts = [];

    if (data.temperature > 70) {
      tempAlerts.push("🔥 Température critique (> 70°C)");
      setLastEvent("🔥 Température trop élevée !");
    } else if (data.vibration > 5) {
      tempAlerts.push("⚡ Vibration excessive détectée");
      setLastEvent("⚡ Vibration anormale détectée");
    } else if (data.courant > 5) {
      tempAlerts.push("⚠️ Courant anormal (> 5A)");
      setLastEvent("⚠️ Surcharge de courant");
    } else {
      tempAlerts.push("✔️ Système stable");
      setLastEvent("✔️ Aucun problème détecté");
    }

    setAlerts(tempAlerts);
  };

  // ---------------- CLEAR DATABASE -----------------
  const clearData = () => {
    if (window.confirm("Supprimer toutes les données moteurs ?")) {
      remove(ref(db, "moteurs"));
      setDataList([]);
      setAlerts(["✔️ Système stable"]);
      setLastEvent("🗑️ Données effacées manuellement");
    }
  };

  // ---------------- GRAPH DATA -----------------
  // Format timestamps for display
  const formatTimestamp = (timestamp) => {
  if (!timestamp) return "N/A";
  const date = new Date(timestamp);
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
};

  // For charts, we need arrays even if we have single data point
 const timestamps = history.map((d) => formatTimestamp(d.timestamp));
const tempValues = history.map((d) => d.temperature);
const vibValues = history.map((d) => d.vibration);
const courantValues = history.map((d) => d.courant);

  const createChart = (label, data, borderColor) => ({
  labels: timestamps,
  datasets: [
    {
      label,
      data,
      borderColor,
      backgroundColor: borderColor + "55",
      tension: 0.3,
      borderWidth: 2,
      pointRadius: 4,
      pointBackgroundColor: borderColor,
      fill: false
    },
  ],
});

// Chart options améliorés
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 0 // Désactive les animations pour un affichage en temps réel
  },
  scales: {
    x: {
      grid: {
        color: '#444',
        borderColor: '#555'
      },
      ticks: {
        color: '#aaa',
        maxTicksLimit: 10
      }
    },
    y: {
      grid: {
        color: '#444',
        borderColor: '#555'
      },
      ticks: {
        color: '#aaa'
      },
      beginAtZero: false
    }
  },
  plugins: {
    legend: {
      labels: {
        color: '#fff'
      }
    },
    tooltip: {
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      titleColor: '#fff',
      bodyColor: '#fff'
    }
  },
  elements: {
    line: {
      tension: 0.4 // Légère courbure pour une meilleure visibilité
    }
  }
};
// Options spécifiques pour chaque graphique
const tempChartOptions = {
  ...chartOptions,
  scales: {
    ...chartOptions.scales,
    y: {
      ...chartOptions.scales.y,
      suggestedMin: 20,
      suggestedMax: 40
    }
  }
};

const vibChartOptions = {
  ...chartOptions,
  scales: {
    ...chartOptions.scales,
    y: {
      ...chartOptions.scales.y,
      suggestedMin: 1.5,
      suggestedMax: 2.5
    }
  }
};

const courantChartOptions = {
  ...chartOptions,
  scales: {
    ...chartOptions.scales,
    y: {
      ...chartOptions.scales.y,
      suggestedMin: 4,
      suggestedMax: 6
    }
  }
};

// Ajouter un bouton pour simuler des données (pour le développement)
const addTestData = () => {
  const now = Date.now();
  const testData = {
    id: `test_${now}`,
    courant: 5 + Math.random() * 0.5 - 0.25, // Valeur aléatoire autour de 5
    temperature: 29 + Math.random() * 2 - 1, // Valeur aléatoire autour de 29
    vibration: 2 + Math.random() * 0.2 - 0.1, // Valeur aléatoire autour de 2
    timestamp: now
  };
  
  setHistory(prev => [...prev, testData].slice(-20));
};
  return (
    <div style={{ padding: "20px", fontFamily: "Arial", background: "#1e1e1e", color: "white", minHeight: "100vh" }}>
      
      <h1 style={{ textAlign: "center", marginBottom: "30px" }}>⚙️ Dashboard Moteurs – Temps Réel</h1>

      {/* STATUS SUMMARY */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "20px",
        flexWrap: "wrap",
        gap: "10px"
      }}>
        <div style={{ 
          background: "#2c2c2c", 
          padding: "15px", 
          borderRadius: "10px",
          flex: 1,
          minWidth: "200px"
        }}>
          <h3>🌡️ Température</h3>
          <p style={{ 
            fontSize: "24px", 
            color: dataList[0]?.temperature > 70 ? "red" : "#2ecc71",
            fontWeight: "bold"
          }}>
            {dataList[0]?.temperature || "N/A"}°C
          </p>
        </div>

        <div style={{ 
          background: "#2c2c2c", 
          padding: "15px", 
          borderRadius: "10px",
          flex: 1,
          minWidth: "200px"
        }}>
          <h3>⚡ Vibration</h3>
          <p style={{ 
            fontSize: "24px", 
            color: dataList[0]?.vibration > 5 ? "orange" : "#3498db",
            fontWeight: "bold"
          }}>
            {dataList[0]?.vibration || "N/A"}
          </p>
        </div>

        <div style={{ 
          background: "#2c2c2c", 
          padding: "15px", 
          borderRadius: "10px",
          flex: 1,
          minWidth: "200px"
        }}>
          <h3>🔌 Courant</h3>
          <p style={{ 
            fontSize: "24px", 
            color: dataList[0]?.courant > 5 ? "red" : "#27ae60",
            fontWeight: "bold"
          }}>
            {dataList[0]?.courant || "N/A"}A
          </p>
        </div>
      </div>

      {/* CLEAR BUTTON & ALERTS */}
      <div style={{
        display: "flex",
        gap: "20px",
        marginBottom: "20px",
        flexWrap: "wrap"
      }}>
        <button
          onClick={clearData}
          style={{
            padding: "10px 18px",
            background: "#c0392b",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          🗑️ Effacer les données
        </button>

        {/* ALERT BOX */}
        <div
          style={{
            background: "#2c2c2c",
            padding: "15px",
            borderRadius: "10px",
            flex: 1,
            minWidth: "300px"
          }}
        >
          <h3>🚨 Alertes système</h3>
          {alerts.map((a, i) => (
            <p key={i} style={{ 
              color: a.includes("✔️") ? "#2ecc71" : (a.includes("⚠️") ? "orange" : "red"),
              margin: "5px 0"
            }}>
              {a}
            </p>
          ))}
        </div>

        {/* LOGS */}
        <div
          style={{
            background: "#2c2c2c",
            padding: "15px",
            borderRadius: "10px",
            flex: 1,
            minWidth: "300px"
          }}
        >
          <h3>📜 Dernier événement</h3>
          <p style={{ 
            color: lastEvent.includes("✔️") ? "#2ecc71" : 
                   lastEvent.includes("⚠️") ? "orange" : 
                   lastEvent.includes("🔥") ? "red" : 
                   lastEvent.includes("⚡") ? "#f1c40f" : "#fff"
          }}>
            {lastEvent}
          </p>
        </div>
      </div>

      {/* TABLE */}
      <div style={{ marginTop: "25px", overflowX: "auto", marginBottom: "40px" }}>
        <h3>📊 Données en temps réel</h3>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            background: "#2b2b2b",
            color: "white",
            borderRadius: "10px",
            overflow: "hidden",
            marginTop: "10px"
          }}
        >
          <thead style={{ background: "#111" }}>
            <tr>
              <th style={{ padding: "15px" }}>ID</th>
              <th>Température (°C)</th>
              <th>Vibration</th>
              <th>Courant (A)</th>
              <th>Heure</th>
            </tr>
          </thead>

          <tbody>
            {dataList.length > 0 ? (
              dataList.map((item) => (
                <tr key={item.id} style={{ textAlign: "center" }}>
                  <td style={{ padding: "12px" }}>{item.id}</td>
                  <td style={{ 
                    color: item.temperature > 70 ? "red" : "#2ecc71",
                    fontWeight: item.temperature > 70 ? "bold" : "normal"
                  }}>
                    {item.temperature}°C
                  </td>
                  <td style={{ 
                    color: item.vibration > 5 ? "orange" : "#3498db",
                    fontWeight: item.vibration > 5 ? "bold" : "normal"
                  }}>
                    {item.vibration}
                  </td>
                  <td style={{ 
                    color: item.courant > 5 ? "red" : "#27ae60",
                    fontWeight: item.courant > 5 ? "bold" : "normal"
                  }}>
                    {item.courant}A
                  </td>
                  <td>{formatTimestamp(item.timestamp)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ padding: "20px", textAlign: "center", color: "#aaa" }}>
                  Aucune donnée disponible
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* CHARTS */}
      <h2 style={{ textAlign: "center", marginTop: "40px", marginBottom: "20px" }}>📈 Visualisation temps réel</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "20px",
          marginTop: "20px",
        }}
      >
        <div style={{ 
          background: "#2b2b2b", 
          padding: "20px", 
          borderRadius: "10px",
          height: "300px"
        }}>
          <h3>Température (°C)</h3>
          <Line 
            data={createChart("Température", tempValues, "#e74c3c")} 
            options={chartOptions}
          />
        </div>

        <div style={{ 
          background: "#2b2b2b", 
          padding: "20px", 
          borderRadius: "10px",
          height: "300px"
        }}>
          <h3>Vibration</h3>
          <Line 
            data={createChart("Vibration", vibValues, "#2980b9")} 
            options={chartOptions}
          />
        </div>

        <div
          style={{
            background: "#2b2b2b",
            padding: "20px",
            borderRadius: "10px",
            gridColumn: "span 2",
            height: "300px"
          }}
        >
          <h3>Courant (A)</h3>
          <Line 
            data={createChart("Courant", courantValues, "#27ae60")} 
            options={chartOptions}
          />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;