# EduLive

Mini application web (Node.js) avec :
- Auth (inscription / connexion) via **sessions cookie**
- Base utilisateurs via **MongoDB / Mongoose**
- Salle temps-réel via **Socket.IO** + **WebRTC** (mesh simple)
- Page **admin** protégée

## Prérequis
- Node.js installé
- MongoDB local (ou une URI MongoDB accessible)

## Installation
```bash
npm install
```

## Configuration
Copie `.env.example` vers `.env` puis adapte.

Exemple :
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/edulive
SESSION_SECRET=change_me_in_dev
```

## Lancer
```bash
npm start
```

Puis ouvre `http://localhost:3000`.

## Notes
- Pour que `/api/admin/users` marche, il faut au moins un utilisateur avec `role=admin` en base. (Tu peux le modifier directement dans MongoDB pour la démo.)
- WebRTC utilise un STUN public (Google). Pour un usage “réel” hors LAN, il faudra ajouter un TURN.
# EduLive-
Plate-forme de vidéos conférence en ligne 
