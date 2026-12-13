// ---------- Configuración de los 4 niveles ----------
const TODAS = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]];

const NIVELES = [
  { nombre: 'Fácil',   tam: 10, direcciones: [[0, 1], [1, 0]] },
  { nombre: 'Medio',   tam: 12, direcciones: [[0, 1], [1, 0], [1, 1], [1, -1]] },
  { nombre: 'Difícil', tam: 15, direcciones: TODAS },
  { nombre: 'Experto', tam: 18, direcciones: TODAS }
];

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Hoja 1: Fácil (arriba) y Medio (abajo) · Hoja 2: Difícil (arriba) y Experto (abajo)
const PAGINAS = [[0, 1], [2, 3]];

let sopas = null;   // array de 4 sopas generadas
let actual = null;  // sopa que se muestra en pantalla

const $ = (id) => document.getElementById(id);

// ---------- Utilidades de texto ----------
function limpiarPalabra(texto) {
  let out = '';
  for (const ch of texto) {
    if (ch === 'ñ' || ch === 'Ñ') { out += 'Ñ'; continue; }
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (/^[A-Z]$/.test(base)) out += base;
  }
  return out;
}

function leerPalabras(texto) {
  const set = new Set();
  texto.split(/[\n,;]+/).forEach((p) => {
    const limpia = limpiarPalabra(p);
    if (limpia.length >= 2) set.add(limpia);
  });
  return [...set];
}

function aleatorio(n) {
  return Math.floor(Math.random() * n);
}

// ---------- Colocación de palabras ----------
function posicionesValidas(grilla, palabra, direcciones, tam) {
  const res = [];
  for (const [dr, dc] of direcciones) {
    for (let r = 0; r < tam; r++) {
      for (let c = 0; c < tam; c++) {
        const fr = r + dr * (palabra.length - 1);
        const fc = c + dc * (palabra.length - 1);
        if (fr < 0 || fr >= tam || fc < 0 || fc >= tam) continue;

        let ok = true;
        for (let i = 0; i < palabra.length; i++) {
          const celda = grilla[r + dr * i][c + dc * i];
          if (celda && celda !== palabra[i]) { ok = false; break; }
        }
        if (ok) res.push({ dr, dc, r, c });
      }
    }
  }
  return res;
}

// idx = índice del nivel (0 a 3)
function generarGrilla(palabras, idx) {
  const { tam, direcciones } = NIVELES[idx];
  let mejor = null;

  for (let intento = 0; intento < 60; intento++) {
    const grilla = Array.from({ length: tam }, () => Array(tam).fill(''));
    const colocadas = [];
    const noEntraron = [];
    const orden = [...palabras].sort((a, b) => b.length - a.length);

    for (const p of orden) {
      const posibles = posicionesValidas(grilla, p, direcciones, tam);
      if (!posibles.length) { noEntraron.push(p); continue; }

      const { dr, dc, r, c } = posibles[aleatorio(posibles.length)];
      const celdas = [];
      for (let i = 0; i < p.length; i++) {
        grilla[r + dr * i][c + dc * i] = p[i];
        celdas.push([r + dr * i, c + dc * i]);
      }
      colocadas.push({ palabra: p, celdas });
    }

    if (!mejor || noEntraron.length < mejor.noEntraron.length) {
      mejor = { grilla, colocadas, noEntraron };
    }
    if (!noEntraron.length) break;
  }

  for (const fila of mejor.grilla) {
    for (let c = 0; c < tam; c++) {
      if (!fila[c]) fila[c] = LETRAS[aleatorio(LETRAS.length)];
    }
  }

  return { nivel: idx, tam, grilla: mejor.grilla, colocadas: mejor.colocadas, noEntraron: mejor.noEntraron };
}

// ---------- Vista previa en pantalla ----------
function nivelSeleccionado() {
  return Number(document.querySelector('input[name="nivel"]:checked').value);
}

function mostrarPreview() {
  if (!sopas) return;
  actual = sopas[nivelSeleccionado()];
  const { tam, grilla, colocadas, nivel } = actual;
  const marcadas = new Set();
  colocadas.forEach((p) => p.celdas.forEach(([r, c]) => marcadas.add(`${r},${c}`)));
  const mostrar = $('mostrarRespuestas').checked;

  $('titulo').textContent = `Nivel ${nivel + 1} · ${NIVELES[nivel].nombre}`;

  const cont = $('grilla');
  cont.innerHTML = '';
  cont.style.gridTemplateColumns = `repeat(${tam}, 1fr)`;
  grilla.forEach((fila, r) => fila.forEach((letra, c) => {
    const d = document.createElement('div');
    d.className = 'celda' + (mostrar && marcadas.has(`${r},${c}`) ? ' resaltada' : '');
    d.textContent = letra;
    cont.appendChild(d);
  }));

  const ul = $('listaPalabras');
  ul.innerHTML = '';
  colocadas.map((p) => p.palabra).sort().forEach((p) => {
    const li = document.createElement('li');
    li.textContent = p;
    ul.appendChild(li);
  });

  $('resultado').hidden = false;
}

// ---------- PDF propio (sin librerías externas) ----------
const ANCHO_HOJA = 210;
const ALTO_HOJA = 297;
const MITAD = 148.5;

// Anchos de caracteres de Helvetica (por 1000), para centrar las letras
const ANCHO_REG = { A:667,B:667,C:722,D:722,E:667,F:611,G:778,H:722,I:278,J:500,K:667,L:556,M:833,N:722,O:778,P:667,Q:778,R:722,S:667,T:611,U:722,V:667,W:944,X:667,Y:667,Z:611,Ñ:722 };
const ANCHO_BOLD = { A:722,B:722,C:722,D:722,E:667,F:611,G:778,H:722,I:278,J:556,K:722,L:611,M:833,N:722,O:778,P:667,Q:778,R:722,S:667,T:611,U:722,V:667,W:944,X:667,Y:667,Z:611,Ñ:722 };

function anchoTexto(texto, tamano, negrita) {
  const tabla = negrita ? ANCHO_BOLD : ANCHO_REG;
  let total = 0;
  for (const ch of texto) total += tabla[ch] || 556;
  return (total * tamano) / 1000;
}

function escaparPDF(texto) {
  return texto.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

// Todas las coordenadas se dan en mm, con origen arriba a la izquierda
function dibujarTexto(out, texto, x, y, tamano, negrita) {
  const fuente = negrita ? 'F2' : 'F1';
  const yPdf = ALTO_HOJA - y;
  out.push(`BT /${fuente} ${tamano.toFixed(2)} Tf ${x.toFixed(2)} ${yPdf.toFixed(2)} Td (${escaparPDF(texto)}) Tj ET`);
}

function dibujarRect(out, x, y, w, h) {
  out.push(`${x.toFixed(2)} ${(ALTO_HOJA - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
}

function dibujarBloque(out, s, y0) {
  const { tam, grilla, colocadas, nivel } = s;
  const palabras = colocadas.map((p) => p.palabra).sort();

  // Título centrado
  const titulo = `Nivel ${nivel + 1}: ${NIVELES[nivel].nombre}`;
  dibujarTexto(out, titulo, (ANCHO_HOJA - anchoTexto(titulo, 5, true)) / 2, y0 + 9, 5, true);

  // Sopa (118 mm de lado, a la izquierda)
  const LADO = 118;
  const cell = LADO / tam;
  const gx = 12;
  const gy = y0 + 14;

  out.push('0.2 w 0.6 G');
  for (let r = 0; r < tam; r++) {
    for (let c = 0; c < tam; c++) {
      const x = gx + c * cell;
      const y = gy + r * cell;
      dibujarRect(out, x, y, cell, cell);

      const letra = grilla[r][c];
      const fs = cell * 0.6;
      const ancho = anchoTexto(letra, fs, true);
      dibujarTexto(out, letra, x + (cell - ancho) / 2, y + cell / 2 + 0.36 * fs, fs, true);
    }
  }

  // Borde exterior de la sopa
  out.push('0.5 w 0 G');
  dibujarRect(out, gx, gy, LADO, LADO);

  // Lista de palabras a la derecha, en columna
  const xL = 138;
  out.push('0.2 w 0.6 G');
  dibujarTexto(out, 'Palabras para encontrar:', xL, gy + 4, 3.6, true);

  const lineas = Math.max(1, Math.floor((y0 + 138.5 - (gy + 12)) / 6));
  const columnas = Math.ceil(palabras.length / lineas);
  const anchoCol = 62 / columnas;

  palabras.forEach((p, i) => {
    const col = Math.floor(i / lineas);
    const fila = i % lineas;
    dibujarTexto(out, p, xL + col * anchoCol, gy + 12 + fila * 6, 3.6, false);
  });
}

function construirPaginaPDF([arriba, abajo]) {
  const out = ['2.83465 0 0 2.83465 0 0 cm']; // unidades en mm
  dibujarBloque(out, sopas[arriba], 0);
  dibujarBloque(out, sopas[abajo], MITAD);

  // Línea de corte entre los dos niveles
  out.push('0.5 w 0.6 G [1.5 1.5] 0 d');
  out.push(`10 ${(ALTO_HOJA - MITAD).toFixed(2)} m 200 ${(ALTO_HOJA - MITAD).toFixed(2)} l S`);
  out.push('[] 0 d');

  return out.join('\n');
}

function crearPDF(contenidos) {
  const enc = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 255);
  const objetos = [];

  objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const kids = contenidos.map((_, i) => `${5 + 2 * i} 0 R`).join(' ');
  objetos[2] = `<< /Type /Pages /Kids [${kids}] /Count ${contenidos.length} >>`;
  objetos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

  contenidos.forEach((contenido, i) => {
    const idPag = 5 + 2 * i;
    const idCont = idPag + 1;
    objetos[idPag] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${idCont} 0 R >>`;
    objetos[idCont] = `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`;
  });

  const partes = [];
  const offsets = [];
  let pos = 0;
  const push = (str) => {
    const bytes = enc(str);
    partes.push(bytes);
    pos += bytes.length;
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  for (let id = 1; id < objetos.length; id++) {
    offsets[id] = pos;
    push(`${id} 0 obj\n${objetos[id]}\nendobj\n`);
  }

  const xrefPos = pos;
  let xref = `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objetos.length; id++) {
    xref += String(offsets[id]).padStart(10, '0') + ' 00000 n \n';
  }
  xref += `trailer\n<< /Size ${objetos.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  push(xref);

  return new Blob(partes, { type: 'application/pdf' });
}

function descargarPDF() {
  if (!sopas) return;
  const contenidos = PAGINAS.map((par) => construirPaginaPDF(par));
  const blob = crearPDF(contenidos);

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sopas-de-letras-4-niveles.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Eventos ----------
$('generar').addEventListener('click', () => {
  const palabras = leerPalabras($('palabras').value);
  const msg = $('mensaje');

  if (!palabras.length) {
    msg.textContent = 'Escribí al menos una palabra de 2 letras o más.';
    msg.className = 'mensaje error';
    return;
  }

  sopas = NIVELES.map((niv, i) => {
    const validas = palabras.filter((p) => p.length <= niv.tam);
    const largas = palabras.filter((p) => p.length > niv.tam);
    const s = generarGrilla(validas, i);
    s.noEntraron = [...largas, ...s.noEntraron];
    return s;
  });

  const avisos = sopas
    .filter((s) => s.noEntraron.length)
    .map((s) => `Nivel ${s.nivel + 1}: ${s.noEntraron.join(', ')}`);

  if (avisos.length) {
    msg.textContent = 'No pudieron ubicarse → ' + avisos.join(' | ');
    msg.className = 'mensaje aviso';
  } else {
    msg.textContent = '¡Listo! Las 4 sopas están generadas.';
    msg.className = 'mensaje ok';
  }

  $('descargar').disabled = false;
  mostrarPreview();
});

document.querySelectorAll('input[name="nivel"]').forEach((r) =>
  r.addEventListener('change', mostrarPreview)
);
$('mostrarRespuestas').addEventListener('change', mostrarPreview);
$('descargar').addEventListener('click', descargarPDF);