const CATEGORIAS_VALIDAS = [
  "Literatura",
  "Ciencia y tecnología",
  "Educación",
  "Historia",
  "Infantil y juvenil",
  "Desarrollo personal"
];
const ANIO_MINIMO = 1450;
const ANIO_MAXIMO = 2026;

function esEnteroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0;
}

function esEnteroNoNegativo(valor) {
  return Number.isInteger(valor) && valor >= 0;
}

function textoEnRango(valor, min, max) {
  return typeof valor === "string" && valor.trim().length >= min && valor.trim().length <= max;
}

// Valida formato y dígito de control del ISBN-13.
// Con datos simulados solo comprueba que el formato sea correcto:
// no afirma que el ISBN corresponda a una publicación real.
function isbn13Valido(isbn) {
  if (typeof isbn !== "string" || !/^\d{13}$/.test(isbn)) return false;
  const suma = [...isbn].reduce((acc, digito, i) => acc + Number(digito) * (i % 2 === 0 ? 1 : 3), 0);
  return suma % 10 === 0;
}

function validarLibros(lista) {
  const errores = [];

  if (!Array.isArray(lista)) {
    return [{ indice: -1, id: null, campo: "dataset", descripcion: "El dataset debe ser un arreglo." }];
  }

  const ids = new Set();
  const codigos = new Set();
  const isbns = new Set();

  lista.forEach((libro, indice) => {
    const id = libro && libro.id !== undefined ? libro.id : null;
    const reportar = (campo, descripcion) => errores.push({ indice, id, campo, descripcion });

    if (!libro || typeof libro !== "object") {
      reportar("registro", "El registro debe ser un objeto.");
      return;
    }

    // id: único, entero y mayor que 0
    if (!esEnteroPositivo(libro.id)) {
      reportar("id", "Debe ser un entero mayor que 0.");
    } else if (ids.has(libro.id)) {
      reportar("id", `ID repetido (${libro.id}).`);
    }
    ids.add(libro.id);

    // codigo: LIB + 3 dígitos, único
    if (typeof libro.codigo !== "string" || !/^LIB\d{3}$/.test(libro.codigo)) {
      reportar("codigo", "Debe tener el patrón LIB seguido de tres dígitos (ej. LIB001).");
    } else if (codigos.has(libro.codigo)) {
      reportar("codigo", `Código repetido (${libro.codigo}).`);
    }
    codigos.add(libro.codigo);

    // textos
    if (!textoEnRango(libro.titulo, 3, 120)) reportar("titulo", "Debe ser texto de 3 a 120 caracteres.");
    if (!textoEnRango(libro.autor, 3, 80)) reportar("autor", "Debe ser texto de 3 a 80 caracteres.");
    if (!textoEnRango(libro.editorial, 3, 80)) reportar("editorial", "Debe ser texto de 3 a 80 caracteres.");

    // categoría
    if (!CATEGORIAS_VALIDAS.includes(libro.categoria)) {
      reportar("categoria", `Categoría no válida (${libro.categoria}).`);
    }

    // números
    if (!esEnteroPositivo(libro.precio)) reportar("precio", "Debe ser un entero positivo (COP).");
    if (!esEnteroNoNegativo(libro.stock)) reportar("stock", "Debe ser un entero mayor o igual a 0.");
    if (!esEnteroNoNegativo(libro.stockMinimo)) reportar("stockMinimo", "Debe ser un entero mayor o igual a 0.");

    // isbn: 13 dígitos, dígito de control válido y sin duplicados
    if (!isbn13Valido(libro.isbn)) {
      reportar("isbn", "Debe tener 13 dígitos y un dígito de control válido.");
    } else if (isbns.has(libro.isbn)) {
      reportar("isbn", `ISBN duplicado (${libro.isbn}).`);
    }
    if (typeof libro.isbn === "string") isbns.add(libro.isbn);

    // año
    if (!Number.isInteger(libro.anioPublicacion) ||
        libro.anioPublicacion < ANIO_MINIMO || libro.anioPublicacion > ANIO_MAXIMO) {
      reportar("anioPublicacion", `Debe ser un entero entre ${ANIO_MINIMO} y ${ANIO_MAXIMO}.`);
    }

    // activo
    if (typeof libro.activo !== "boolean") reportar("activo", "Debe ser un booleano (true o false).");
  });

  return errores;
}

// Permite usar el archivo en el navegador y en Node.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { validarLibros, isbn13Valido, CATEGORIAS_VALIDAS };
}