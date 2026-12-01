import { useState, useEffect } from "react";

const COLORES_NUMEROS = {
  1: "blue",
  2: "green",
  3: "red",
  4: "darkblue",
  5: "brown",
  6: "teal",
  7: "black",
  8: "gray",
};

function crearTableroInicial(filas, columnas, totalMinas) {
  const matriz = Array.from({ length: filas }, (_, f) =>
    Array.from({ length: columnas }, (_, c) => ({
      fila: f,
      columna: c,
      esMina: false,
      revelada: false,
      tieneBandera: false,
      minasAlrededor: 0,
      explotada: false,
    })),
  );

  let minasPuestas = 0;
  while (minasPuestas < totalMinas) {
    const f = Math.floor(Math.random() * filas);
    const c = Math.floor(Math.random() * columnas);
    if (!matriz[f][c].esMina) {
      matriz[f][c].esMina = true;
      minasPuestas++;
    }
  }

  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      if (matriz[f][c].esMina) continue;
      let contador = 0;
      for (let df = -1; df <= 1; df++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (df === 0 && dc === 0) continue;
          const nf = f + df;
          const nc = c + dc;
          if (
            nf >= 0 &&
            nf < filas &&
            nc >= 0 &&
            nc < columnas &&
            matriz[nf][nc].esMina
          ) {
            contador++;
          }
        }
      }
      matriz[f][c].minasAlrededor = contador;
    }
  }

  return matriz;
}

export default function Buscaminas() {
  const [dificultad, setDificultad] = useState("facil");
  const [config, setConfig] = useState({ filas: 8, columnas: 8, minas: 10 });

  const [tablero, setTablero] = useState(() => crearTableroInicial(8, 8, 10));
  const [estadoJuego, setEstadoJuego] = useState("jugando");
  const [enMarcha, setEnMarcha] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [mensajeError, setMensajeError] = useState("");
  const [mejorTiempo, setMejorTiempo] = useState(null);

  const claveRecord = `buscaminas_react_${config.filas}x${config.columnas}_${config.minas}`;

  useEffect(() => {
    const recordGuardado = localStorage.getItem(claveRecord);
    setMejorTiempo(recordGuardado ? parseInt(recordGuardado) : null);
  }, [claveRecord]);

  useEffect(() => {
    if (!enMarcha || estadoJuego !== "jugando") return;

    const intervalo = setInterval(() => {
      setSegundos((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(intervalo); // Limpieza automática al desmontar o pausar
  }, [enMarcha, estadoJuego]);

  const manejarCambioDificultad = (e) => {
    const nivel = e.target.value;
    setDificultad(nivel);
    if (nivel === "facil") setConfig({ filas: 8, columnas: 8, minas: 10 });
    if (nivel === "medio") setConfig({ filas: 12, columnas: 12, minas: 25 });
    if (nivel === "dificil") setConfig({ filas: 16, columnas: 16, minas: 40 });
  };

  const iniciarNuevoJuego = () => {
    const { filas, columnas, minas } = config;
    if (filas < 5 || columnas < 5) {
      setMensajeError("El tamaño mínimo del tablero es 5x5.");
      return;
    }
    if (minas < 1 || minas >= filas * columnas) {
      setMensajeError("Cantidad de minas no válida para este tablero.");
      return;
    }

    setMensajeError("");
    setTablero(crearTableroInicial(filas, columnas, minas));
    setEstadoJuego("jugando");
    setEnMarcha(false);
    setSegundos(0);
  };

  const manejarClicIzquierdo = (f, c) => {
    if (estadoJuego !== "jugando") return;
    const celdaActual = tablero[f][c];
    if (celdaActual.revelada || celdaActual.tieneBandera) return;

    if (!enMarcha) setEnMarcha(true);

    const nuevoTablero = tablero.map((fila) =>
      fila.map((celda) => ({ ...celda })),
    );

    if (nuevoTablero[f][c].esMina) {
      nuevoTablero[f][c].explotada = true;
      nuevoTablero.forEach((fila) =>
        fila.forEach((celda) => {
          if (celda.esMina) celda.revelada = true;
        }),
      );
      setTablero(nuevoTablero);
      setEstadoJuego("perdido");
      setEnMarcha(false);
      return;
    }

    const revelarRecursivo = (fila, col) => {
      const celda = nuevoTablero[fila][col];
      if (celda.revelada || celda.tieneBandera || celda.esMina) return;

      celda.revelada = true;

      if (celda.minasAlrededor === 0) {
        for (let df = -1; df <= 1; df++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (df === 0 && dc === 0) continue;
            const nf = fila + df;
            const nc = col + dc;
            if (
              nf >= 0 &&
              nf < config.filas &&
              nc >= 0 &&
              nc < config.columnas
            ) {
              revelarRecursivo(nf, nc);
            }
          }
        }
      }
    };

    revelarRecursivo(f, c);

    const totalSeguras = config.filas * config.columnas - config.minas;
    const reveladas = nuevoTablero
      .flat()
      .filter((c) => c.revelada && !c.esMina).length;

    if (reveladas === totalSeguras) {
      nuevoTablero.forEach((fila) =>
        fila.forEach((celda) => {
          if (celda.esMina) celda.tieneBandera = true;
        }),
      );
      setEstadoJuego("ganado");
      setEnMarcha(false);

      if (mejorTiempo === null || segundos < mejorTiempo) {
        localStorage.setItem(claveRecord, segundos.toString());
        setMejorTiempo(segundos);
      }
    }

    setTablero(nuevoTablero);
  };

  const manejarClicDerecho = (e, f, c) => {
    e.preventDefault();
    if (estadoJuego !== "jugando" || tablero[f][c].revelada) return;

    const nuevoTablero = tablero.map((fila) =>
      fila.map((celda) => ({ ...celda })),
    );
    nuevoTablero[f][c].tieneBandera = !nuevoTablero[f][c].tieneBandera;
    setTablero(nuevoTablero);
  };

  const banderasColocadas = tablero.flat().filter((c) => c.tieneBandera).length;
  const minasRestantes = config.minas - banderasColocadas;

  return (
    <div style={{ fontFamily: "sans-serif", padding: "20px" }}>
      <h1>Buscaminas en React</h1>

      {/* Panel de configuración */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <label>
          Dificultad:{" "}
          <select value={dificultad} onChange={manejarCambioDificultad}>
            <option value="facil">Fácil (8x8 - 10 minas)</option>
            <option value="medio">Medio (12x12 - 25 minas)</option>
            <option value="dificil">Difícil (16x16 - 40 minas)</option>
            <option value="personalizado">Personalizado</option>
          </select>
        </label>

        <label>
          Filas:{" "}
          <input
            type="number"
            min="5"
            max="25"
            value={config.filas}
            onChange={(e) => {
              setDificultad("personalizado");
              setConfig({ ...config, filas: Number(e.target.value) });
            }}
          />
        </label>

        <label>
          Columnas:{" "}
          <input
            type="number"
            min="5"
            max="25"
            value={config.columnas}
            onChange={(e) => {
              setDificultad("personalizado");
              setConfig({ ...config, columnas: Number(e.target.value) });
            }}
          />
        </label>

        <label>
          Minas:{" "}
          <input
            type="number"
            min="1"
            max="200"
            value={config.minas}
            onChange={(e) => {
              setDificultad("personalizado");
              setConfig({ ...config, minas: Number(e.target.value) });
            }}
          />
        </label>

        <button onClick={iniciarNuevoJuego}>Nuevo Juego</button>
      </div>

      {/* Marcadores */}
      <div style={{ margin: "15px 0" }}>
        <strong>Minas restantes: {minasRestantes}</strong> |{" "}
        <strong>Tiempo: {segundos}s</strong> |{" "}
        <strong>
          Mejor tiempo: {mejorTiempo !== null ? `${mejorTiempo}s` : "--"}
        </strong>
      </div>

      {/* Mensajes de estado */}
      {mensajeError && <p style={{ color: "red" }}>{mensajeError}</p>}
      {estadoJuego === "perdido" && (
        <p style={{ color: "red", fontWeight: "bold" }}>
          💥 ¡Game Over! Has pisado una mina.
        </p>
      )}
      {estadoJuego === "ganado" && (
        <p style={{ color: "green", fontWeight: "bold" }}>
          🎉 ¡Felicidades! Has ganado en {segundos} segundos.
        </p>
      )}

      {/* Cuadrícula del tablero */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${tablero[0]?.length || 8}, 32px)`,
          gap: "2px",
          marginTop: "10px",
        }}
      >
        {tablero.map((fila, f) =>
          fila.map((celda, c) => {
            let contenido = "";
            if (celda.tieneBandera && !celda.revelada) contenido = "🚩";
            else if (celda.revelada && celda.esMina) contenido = "💣";
            else if (celda.revelada && celda.minasAlrededor > 0)
              contenido = celda.minasAlrededor;

            return (
              <button
                key={`${f}-${c}`}
                onClick={() => manejarClicIzquierdo(f, c)}
                onContextMenu={(e) => manejarClicDerecho(e, f, c)}
                style={{
                  width: "32px",
                  height: "32px",
                  fontWeight: "bold",
                  cursor: celda.revelada ? "default" : "pointer",
                  backgroundColor: celda.explotada
                    ? "#ff4d4d"
                    : celda.revelada
                      ? "#e9e9e9"
                      : "#ccc",
                  border: celda.revelada ? "1px solid #999" : "2px outset #eee",
                  color: COLORES_NUMEROS[celda.minasAlrededor] || "black",
                }}
              >
                {contenido}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
