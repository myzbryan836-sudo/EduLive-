const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

// Modules essentiels
const modules = ["express", "mongoose", "socket.io", "bcryptjs"];

// Fichiers critiques
const files = [
  "server.js",
  path.join("models", "User.js")
];

console.log("🔍 Vérification complète de votre projet...\n");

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
console.log("\n");

// 4️⃣ Test rapide bcryptjs
console.log("🔑 Test bcryptjs :");
(async () => {
  try {
    const bcrypt = require("bcryptjs");
    const password = "Test123!";
    const hash = await bcrypt.hash(password, 10);
    const match = await bcrypt.compare(password, hash);
    console.log(match ? "✔ bcryptjs fonctionne" : "❌ bcryptjs NE FONCTIONNE PAS");
  } catch (err) {
    console.log(`❌ Erreur bcryptjs : ${err.message}`);
  }

  // 5️⃣ Test connexion MongoDB
  console.log("\n🗄️ Test connexion MongoDB :");
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/edulive");
    console.log("✔ MongoDB connecté");
    mongoose.connection.close();
  } catch (err) {
    console.log(`❌ Erreur MongoDB : ${err.message}`);
  }

  console.log("\n✅ Vérification complète terminée !");
})();