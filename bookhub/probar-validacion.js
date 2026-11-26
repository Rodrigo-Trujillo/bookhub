const fs = require("fs");
const { validarLibros } = require("./validacion.js");

function crearVersionConErrores(libros) {
  const copia = JSON.parse(JSON.stringify(libros));
  copia[7].id = 7;                    // ID repetido
  copia[9].codigo = "LIB10";          // código con patrón inválido
  copia[11].titulo = "";              // título vacío
  copia[14].categoria = "Cocina";     // categoría fuera de la lista
  copia[17].precio = "69000";         // precio como texto
  copia[19].stock = -3;               // stock negativo
  copia[21].isbn = copia[20].isbn;    // ISBN duplicado
  copia[24].anioPublicacion = 1200;   // año fuera de rango
  copia[29].activo = "true";          // activo como texto
  return copia;
}

let archivo = "libros.json";
let libros = JSON.parse(fs.readFileSync("libros.json", "utf8"));

if (process.argv.includes("--demo")) {
  libros = crearVersionConErrores(libros);
  archivo = "libros-con-errores.json";
  fs.writeFileSync(archivo, JSON.stringify(libros, null, 2), "utf8");
}

const errores = validarLibros(libros);
console.log(`Archivo: ${archivo} | Registros: ${libros.length} | Errores: ${errores.length}`);
if (errores.length > 0) console.table(errores);