const express = require("express");
const path = require("path");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const app = express();
const SITE = path.join(__dirname, "site");

// SECRET = md5("synarchy-maint:subnode-05").substring(0, 16)
function buildSecret() {
  const raw = "synarchy-maint:subnode-05";
  const md5 = crypto.createHash("md5").update(raw, "utf8").digest("hex");
  return md5.substring(0, 16);
}

function requireMaintenance(req, res, next) {
  let token = null;

  // 1) Authorization header (Bearer)
  const auth = req.headers.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    token = auth.slice("Bearer ".length);
  }

  // 2) Cookie: token=JWT
  if (!token && req.headers.cookie) {
    const match = req.headers.cookie.match(/token=([^;]+)/);
    if (match) {
      token = match[1];
    }
  }

  if (!token) {
    return res.status(401).send("Unauthorized");
  }

  try {
    const payload = jwt.verify(token, buildSecret(), { algorithms: ["HS256"] });

    if (payload.role !== "maintenance") {
      return res.status(403).send("Maintenance privileges required.");
    }

    next();
  } catch (e) {
    return res.status(401).send("Invalid token");
  }
}



// Optional trap: /old always forbidden
app.get("/old", (_req, res) => res.status(403).send("403 Forbidden"));
app.get("/old/*", (_req, res) => res.status(403).send("403 Forbidden"));

// Servir estáticos PERO excluir /portal
app.use((req, res, next) => {
  if (req.path.startsWith("/portal")) {
    return next();
  }
  express.static(SITE, { extensions: ["html"] })(req, res, next);
});

// Portal protected
app.get("/portal/", requireMaintenance, (req, res) => {
  res.sendFile(path.join(SITE, "portal", "index.html"));
});

app.get("/portal/flag.txt", requireMaintenance, (req, res) => {
  res.sendFile(path.join(SITE, "portal", "flag.txt"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Reto 5 up on :" + PORT));
