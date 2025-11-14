import dotenv from 'dotenv'; // Cargar variables de entorno desde .env
import mysql from "mysql2";

// Cargar variables de entorno (si existe un .env en la raíz)
dotenv.config();

// --- Tu Script SQL ---
// Pega el SQL de creación/seed aquí. Es idempotente (usa IF NOT EXISTS y checks antes de insertar).
const sqlScript = `
CREATE TABLE IF NOT EXISTS autores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS libros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    autor_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (autor_id) REFERENCES autores(id)
    ON DELETE SET NULL
);

-- Insertar autores (solo si la tabla está vacía)
INSERT INTO autores (nombre)
SELECT * FROM (SELECT 'Gabriel García Márquez') AS tmp
WHERE NOT EXISTS (SELECT nombre FROM autores WHERE nombre = 'Gabriel García Márquez');

INSERT INTO autores (nombre)
SELECT * FROM (SELECT 'Mario Vargas Llosa') AS tmp
WHERE NOT EXISTS (SELECT nombre FROM autores WHERE nombre = 'Mario Vargas Llosa');

INSERT INTO autores (nombre)
SELECT * FROM (SELECT 'Isabel Allende') AS tmp
WHERE NOT EXISTS (SELECT nombre FROM autores WHERE nombre = 'Isabel Allende');

INSERT INTO autores (nombre)
SELECT * FROM (SELECT 'Jorge Luis Borges') AS tmp
WHERE NOT EXISTS (SELECT nombre FROM autores WHERE nombre = 'Jorge Luis Borges');

INSERT INTO autores (nombre)
SELECT * FROM (SELECT 'Pablo Neruda') AS tmp
WHERE NOT EXISTS (SELECT nombre FROM autores WHERE nombre = 'Pablo Neruda');


-- Insertar libros (solo si la tabla está vacía)
INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'Cien años de soledad', 1) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'Cien años de soledad');

INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'El amor en los tiempos del cólera', 1) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'El amor en los tiempos del cólera');

INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'La ciudad y los perros', 2) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'La ciudad y los perros');

INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'La casa de los espíritus', 3) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'La casa de los espíritus');

INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'Ficciones', 4) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'Ficciones');

INSERT INTO libros (titulo, autor_id)
SELECT * FROM (SELECT 'Veinte poemas de amor', 5) AS tmp
WHERE NOT EXISTS (SELECT titulo FROM libros WHERE titulo = 'Veinte poemas de amor');
`;
// --- Fin del Script SQL ---


// Configuración de la base de datos (usar variables de entorno en .env)
// Valores por defecto no contienen credenciales sensibles.
const dbUser = process.env.DB_USER || 'defaultdb';
const dbHost = process.env.DB_HOST || 'localhost';
const dbPassword = process.env.DB_PASSWORD || '';
const dbName = process.env.DB_NAME || 'biblioteca';
const dbPort = process.env.DB_PORT || 3306;

// Crear la conexión real (puede fallar)
let actualConnection = mysql.createConnection({
  host: dbHost,
  user: dbUser,
  password: dbPassword,
  database: dbName,
  port: Number(dbPort),
  multipleStatements: true // Permite ejecutar el script SQL completo
});

// Wrapper que exportaremos y que delega en `actualConnection` cuando esté disponible.
const connection = {
  query: (...args) => {
    if (actualConnection && typeof actualConnection.query === 'function') {
      return actualConnection.query(...args);
    }
    // Normalizar callback si existe
    const cb = args.length && typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null;
    const err = new Error('Base de datos no disponible');
    if (cb) return cb(err);
    // Si no hay callback, devolver un rejected Promise (por compatibilidad con promise API)
    return Promise.reject(err);
  },
  end: () => {
    if (actualConnection && typeof actualConnection.end === 'function') {
      return actualConnection.end();
    }
  }
};

/*
  Nota: este script ejecuta las sentencias SQL al iniciar la conexión.
  - Si la conexión falla, ahora no terminamos el proceso; en su lugar la app
    puede seguir arrancando y los endpoints que dependan de la BD devolverán
    un error controlado.
*/

actualConnection.connect((err) => {
  if (err) {
    console.error("❌ Error al conectar a MySQL:", err.message);
    console.error("Soluciones posibles:");
    console.error("1. Verifica que MySQL esté ejecutándose");
    console.error("2. Revisa las variables de entorno en .env o en tu entorno");
    console.error("3. Crea la base de datos si no existe: CREATE DATABASE biblioteca;");
    console.error('La aplicación continuará sin conexión a la base de datos.');
    // Dejamos `actualConnection` tal cual; el wrapper `connection` devolverá errores controlados.
    return;
  }

  console.log("✅ Conexión exitosa a MySQL ✅");

  // Ejecutar script de creación/seed (idempotente)
  console.log("Creando tablas e insertando datos (si es necesario)...");
  actualConnection.query(sqlScript, (err, results) => {
    if (err) {
      console.error("Error al ejecutar el script SQL:", err.message);
    } else {
      console.log("Tablas creadas y datos insertados (si procedía).\n");
    }

    // NOTA: No cerramos la conexión aquí para que el resto de la app pueda usarla.
  });
});

export default connection;