const fs = require("fs");
const path = require("path");

// ✅ Modules critiques
const modules = ["express", "mongoose", "socket.io", "bcryptjs"];

// ✅ Fichiers critiques
const files = [
  "server.js",
  path.join("models", "User.js")
];

console.log("🔍 Vérification de votre projet...\n");

// 1️⃣ Vérifier les modules
console.log("📦 Vérification des modules NPM :");
modules.forEach(mod => {
  try {
    require(mod);
    console.log(`✔ Module '${mod}' installé`);
  } catch (err) {
    console.log(`❌ Module '${mod}' MANQUANT`);
  }
});
console.log("\n");

// 2️⃣ Vérifier les fichiers
console.log("📄 Vérification des fichiers critiques :");
files.forEach(f => {
  if (fs.existsSync(f)) {
    console.log(`✔ Fichier '${f}' trouvé`);
  } else {
    console.log(`❌ Fichier '${f}' MANQUANT`);
  }
});
console.log("\n");

// 3️⃣ Vérifier node_modules
console.log("📂 Vérification de node_modules :");
if (fs.existsSync("node_modules")) {
  console.log("✔ Dossier node_modules trouvé");
} else {
  console.log("❌ Dossier node_modules MANQUANT");
}

// 4️⃣ Fin
console.log("\n✅ Vérification terminée !");