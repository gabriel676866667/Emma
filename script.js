const selectorFotos = document.getElementById("selectorFotos");
const vistaPrevia = document.getElementById("vistaPrevia");
const estadoFotos = document.getElementById("estadoFotos");
const tablero = document.getElementById("tablero");

const cantidadParejas = document.getElementById("cantidadParejas");
const dificultad = document.getElementById("dificultad");
const modoJuego = document.getElementById("modoJuego");

const iniciarBtn = document.getElementById("iniciarBtn");
const reiniciarBtn = document.getElementById("reiniciarBtn");
const sonidoBtn = document.getElementById("sonidoBtn");
const temaBtn = document.getElementById("temaBtn");
const compartirBtn = document.getElementById("compartirBtn");
const jugarOtraBtn = document.getElementById("jugarOtraBtn");

const tiempoTexto = document.getElementById("tiempo");
const movimientosTexto = document.getElementById("movimientos");
const parejasTexto = document.getElementById("parejasEncontradas");
const turnoTexto = document.getElementById("turnoActual");
const mensaje = document.getElementById("mensaje");

const pantallaFinal = document.getElementById("pantallaFinal");
const resultadoFinal = document.getElementById("resultadoFinal");

const nombresJugadores = document.getElementById("nombresJugadores");
const filaJugador2 = document.getElementById("filaJugador2");

let fotos = [];
let cartas = [];
let primeraCarta = null;
let segundaCarta = null;
let bloqueado = false;
let movimientos = 0;
let parejasEncontradas = 0;
let puntos = [0, 0];
let jugadorActual = 0;
let segundosRestantes = 120;
let temporizador = null;
let sonidoActivado = true;
let partidaActiva = false;
let resultadoCompartir = "Todavía no has terminado una partida.";
let ultimaCantidad = 4;

// Sonidos sencillos creados con el navegador
function sonido(tipo) {
  if (!sonidoActivado) return;

  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const audio = new AudioContext();
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();

    oscilador.connect(volumen);
    volumen.connect(audio.destination);

    const tonos = {
      voltear: 350,
      pareja: 650,
      error: 180,
      ganar: 850
    };

    oscilador.frequency.value = tonos[tipo] || 350;
    oscilador.type = "sine";
    volumen.gain.setValueAtTime(0.08, audio.currentTime);
    volumen.gain.exponentialRampToValueAtTime(
      0.001,
      audio.currentTime + 0.25
    );

    oscilador.start();
    oscilador.stop(audio.currentTime + 0.25);
    oscilador.onended = () => audio.close();
  } catch (error) {
    console.log("No se pudo reproducir el sonido.");
  }
}

// Tiempo según dificultad
function obtenerTiempo() {
  if (dificultad.value === "facil") return 180;
  if (dificultad.value === "dificil") return 90;
  return 120;
}

function formatoTiempo(segundos) {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;

  return String(minutos).padStart(2, "0") + ":" +
    String(resto).padStart(2, "0");
}

function actualizarEstadisticas() {
  tiempoTexto.textContent = formatoTiempo(segundosRestantes);
  movimientosTexto.textContent = movimientos;
  parejasTexto.textContent =
    parejasEncontradas + "/" + ultimaCantidad;

  const nombre1 = document.getElementById("nombre1").value.trim() || "Jugador 1";
  const nombre2 = document.getElementById("nombre2").value.trim() || "Jugador 2";

  turnoTexto.textContent =
    modoJuego.value === "duo"
      ? (jugadorActual === 0 ? nombre1 : nombre2)
      : "Jugador 1";

  document.getElementById("nombreMarcador1").textContent = nombre1;
  document.getElementById("nombreMarcador2").textContent = nombre2;
  document.getElementById("puntos1").textContent = puntos[0];
  document.getElementById("puntos2").textContent = puntos[1];

  filaJugador2.classList.toggle("oculto", modoJuego.value !== "duo");
}

// Mostrar fotografías seleccionadas
selectorFotos.addEventListener("change", () => {
  const archivos = Array.from(selectorFotos.files || [])
    .filter(archivo => archivo.type.startsWith("image/"));

  if (archivos.length < 2) {
    estadoFotos.textContent = "Selecciona al menos 2 fotografías.";
    selectorFotos.value = "";
    return;
  }

  // Liberar las imágenes anteriores
  fotos.forEach(foto => URL.revokeObjectURL(foto.url));

  fotos = archivos.map((archivo, index) => ({
    id: index,
    url: URL.createObjectURL(archivo)
  }));

  vistaPrevia.innerHTML = "";

  fotos.forEach(foto => {
    const img = document.createElement("img");
    img.src = foto.url;
    img.alt = "Vista previa de fotografía";
    vistaPrevia.appendChild(img);
  });

  estadoFotos.textContent =
    "✅ Has seleccionado " + fotos.length + " fotografías.";

  // Ajustar las opciones a la cantidad de imágenes disponibles
  Array.from(cantidadParejas.options).forEach(opcion => {
    opcion.disabled = Number(opcion.value) > fotos.length;
  });

  if (Number(cantidadParejas.value) > fotos.length) {
    cantidadParejas.value = String(Math.min(4, fotos.length));
  }

  limpiarPartida();
  mensaje.textContent = "¡Fotos cargadas! Pulsa Iniciar partida.";
});

// Mezclar cartas
function mezclar(array) {
  const copia = [...array];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

// Crear las cartas del tablero
function crearTablero() {
  tablero.innerHTML = "";

  cartas.forEach((dato, indice) => {
    const carta = document.createElement("button");

    carta.type = "button";
    carta.className = "carta";
    carta.dataset.pareja = dato.pareja;
    carta.setAttribute("aria-label", "Carta " + (indice + 1) + ", oculta");
    carta.innerHTML = `
      <div class="carta-interior">
        <div class="cara frente">?</div>
        <div class="cara reverso">
          <img src="${dato.url}" alt="Fotografía del memorama">
        </div>
      </div>
    `;

    carta.addEventListener("click", () => voltearCarta(carta));
    tablero.appendChild(carta);
  });
}

// Iniciar partida
function iniciarPartida() {
  if (fotos.length < 2) {
    alert("Primero selecciona al menos 2 fotografías de tu galería.");
    return;
  }

  const cantidad = Number(cantidadParejas.value);

  if (cantidad < 2 || cantidad > fotos.length) {
    alert("No tienes suficientes fotos para esa cantidad de parejas.");
    return;
  }

  clearInterval(temporizador);
  pantallaFinal.classList.add("oculto");

  ultimaCantidad = cantidad;
  puntos = [0, 0];
  jugadorActual = 0;
  movimientos = 0;
  parejasEncontradas = 0;
  primeraCarta = null;
  segundaCarta = null;
  bloqueado = false;
  partidaActiva = true;
  segundosRestantes = obtenerTiempo();

  // Tomar las fotos necesarias y duplicarlas para formar parejas
  const seleccionadas = mezclar(fotos).slice(0, cantidad);

  cartas = [];

  seleccionadas.forEach((foto, index) => {
    cartas.push({
      pareja: index,
      url: foto.url
    });

    cartas.push({
      pareja: index,
      url: foto.url
    });
  });

  cartas = mezclar(cartas);

  crearTablero();
  actualizarEstadisticas();

  mensaje.textContent = "¡Encuentra las parejas!";
  resultadoCompartir = "Partida en curso.";

  temporizador = setInterval(() => {
    if (!partidaActiva) return;

    segundosRestantes--;
    actualizarEstadisticas();

    if (segundosRestantes <= 0) {
      terminarPartida(false);
    }
  }, 1000);
}

// Voltear una carta
function voltearCarta(carta) {
  if (!partidaActiva || bloqueado ||
      carta.classList.contains("volteada") ||
      carta.classList.contains("encontrada")) {
    return;
  }

  carta.classList.add("volteada");
  carta.setAttribute("aria-label", "Carta descubierta");
  sonido("voltear");

  if (!primeraCarta) {
    primeraCarta = carta;
    return;
  }

  segundaCarta = carta;
  movimientos++;

  actualizarEstadisticas();
  comprobarPareja();
}

// Comprobar si son iguales
function comprobarPareja() {
  const esPareja =
    primeraCarta.dataset.pareja === segundaCarta.dataset.pareja;

  if (esPareja) {
    primeraCarta.classList.add("encontrada");
    segundaCarta.classList.add("encontrada");

    primeraCarta.disabled = true;
    segundaCarta.disabled = true;

    parejasEncontradas++;
    puntos[jugadorActual] += 10;

    sonido("pareja");
    mensaje.textContent = "🎉 ¡Encontraste una pareja!";

    primeraCarta = null;
    segundaCarta = null;

    actualizarEstadisticas();

    if (parejasEncontradas === ultimaCantidad) {
      terminarPartida(true);
    }
  } else {
    bloqueado = true;
    sonido("error");
    mensaje.textContent = "No coinciden. ¡Siguiente turno!";

    setTimeout(() => {
      if (primeraCarta) {
        primeraCarta.classList.remove("volteada");
        primeraCarta.setAttribute("aria-label", "Carta oculta");
      }

      if (segundaCarta) {
        segundaCarta.classList.remove("volteada");
        segundaCarta.setAttribute("aria-label", "Carta oculta");
      }

      primeraCarta = null;
      segundaCarta = null;
      bloqueado = false;

      if (modoJuego.value === "duo") {
        jugadorActual = jugadorActual === 0 ? 1 : 0;
      }

      actualizarEstadisticas();
      mensaje.textContent = "¡Es tu turno!";
    }, 900);
  }
}

// Guardar récords
function guardarRecord() {
  const mejorTiempoGuardado = Number(
    localStorage.getItem("memoramaMejorTiempo") || 0
  );

  if (!mejorTiempoGuardado ||
      segundosRestantes < mejorTiempoGuardado) {
    localStorage.setItem(
      "memoramaMejorTiempo",
      segundosRestantes
    );
  }

  const mejorPuntuacionGuardada = Number(
    localStorage.getItem("memoramaMejorPuntuacion") || 0
  );

  const puntuacionMaxima = Math.max(...puntos);

  if (puntuacionMaxima > mejorPuntuacionGuardada) {
    localStorage.setItem(
      "memoramaMejorPuntuacion",
      puntuacionMaxima
    );
  }

  mostrarRecords();
}

function mostrarRecords() {
  const mejorTiempoGuardado = Number(
    localStorage.getItem("memoramaMejorTiempo") || 0
  );

  const mejorPuntuacionGuardada = Number(
    localStorage.getItem("memoramaMejorPuntuacion") || 0
  );

  document.getElementById("mejorTiempo").textContent =
    mejorTiempoGuardado
      ? formatoTiempo(mejorTiempoGuardado)
      : "--:--";

  document.getElementById("mejorPuntuacion").textContent =
    mejorPuntuacionGuardada;
}

// Terminar partida
function terminarPartida(gano) {
  if (!partidaActiva) return;

  partidaActiva = false;
  clearInterval(temporizador);

  const nombre1 = document.getElementById("nombre1").value.trim() || "Jugador 1";
  const nombre2 = document.getElementById("nombre2").value.trim() || "Jugador 2";

  let textoResultado = "";

  if (gano) {
    sonido("ganar");

    if (modoJuego.value === "duo") {
      if (puntos[0] > puntos[1]) {
        textoResultado = "🏆 ¡Ganó " + nombre1 + "!";
      } else if (puntos[1] > puntos[0]) {
        textoResultado = "🏆 ¡Ganó " + nombre2 + "!";
      } else {
        textoResultado = "🤝 ¡Empate!";
      }
    } else {
      textoResultado = "🎉 ¡Felicidades! Encontraste todas las parejas.";
    }

    guardarRecord();
  } else {
    textoResultado = "⏰ ¡Se acabó el tiempo! Inténtalo de nuevo.";
  }

  const resumen =
    textoResultado +
    "\nMovimientos: " + movimientos +
    "\nParejas: " + parejasEncontradas + "/" + ultimaCantidad +
    "\nPuntos de " + nombre1 + ": " + puntos[0] +
    (modoJuego.value === "duo"
      ? "\nPuntos de " + nombre2 + ": " + puntos[1]
      : "") +
    "\nTiempo restante: " + formatoTiempo(segundosRestantes);

  resultadoCompartir = "🧠 Mi Memorama\n" + resumen;

  resultadoFinal.textContent = resumen;
  pantallaFinal.classList.remove("oculto");
  mensaje.textContent = textoResultado;
}

// Reiniciar tablero sin borrar las fotos
function limpiarPartida() {
  clearInterval(temporizador);
  partidaActiva = false;
  bloqueado = false;
  primeraCarta = null;
  segundaCarta = null;
  movimientos = 0;
  parejasEncontradas = 0;
  puntos = [0, 0];
  jugadorActual = 0;
  cartas = [];
  tablero.innerHTML = "";
  pantallaFinal.classList.add("oculto");

  ultimaCantidad = Number(cantidadParejas.value);
  segundosRestantes = obtenerTiempo();

  actualizarEstadisticas();
  mensaje.textContent = "Prepara tu partida.";
}

// Botones
iniciarBtn.addEventListener("click", iniciarPartida);

reiniciarBtn.addEventListener("click", () => {
  limpiarPartida();
  if (fotos.length >= 2) {
    iniciarPartida();
  } else {
    mensaje.textContent = "Selecciona tus fotos para comenzar.";
  }
});

jugarOtraBtn.addEventListener("click", () => {
  iniciarPartida();
});

modoJuego.addEventListener("change", () => {
  nombresJugadores.classList.toggle(
    "oculto",
    modoJuego.value !== "duo"
  );

  actualizarEstadisticas();
});

sonidoBtn.addEventListener("click", () => {
  sonidoActivado = !sonidoActivado;

  sonidoBtn.textContent = sonidoActivado
    ? "🔊 Sonido activado"
    : "🔇 Sonido desactivado";

  sonidoBtn.setAttribute("aria-pressed", String(!sonidoActivado));

  if (sonidoActivado) sonido("voltear");
});

// Modo oscuro y claro
temaBtn.addEventListener("click", () => {
  document.body.classList.toggle("claro");

  const modoClaro = document.body.classList.contains("claro");

  temaBtn.textContent = modoClaro ? "🌙" : "☀️";

  localStorage.setItem(
    "memoramaTema",
    modoClaro ? "claro" : "oscuro"
  );
});

// Compartir resultado
compartirBtn.addEventListener("click", async () => {
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Mi Memorama",
        text: resultadoCompartir
      });
    } catch (error) {
      // El usuario pudo cancelar el menú de compartir.
    }
  } else {
    const enlace =
      "https://wa.me/?text=" +
      encodeURIComponent(resultadoCompartir);

    window.open(enlace, "_blank");
  }
});

// Cargar preferencias y récords
if (localStorage.getItem("memoramaTema") === "claro") {
  document.body.classList.add("claro");
  temaBtn.textContent = "🌙";
}

mostrarRecords();
actualizarEstadisticas();
