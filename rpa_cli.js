#!/usr/bin/env node
/**
 * RPA CLI — Provisionnement et fermeture de comptes utilisateurs
 * Usage:
 *   node rpa_cli.js onboard  <prenom> <nom> <email> [departement] [role]
 *   node rpa_cli.js offboard <email>
 *   node rpa_cli.js status
 *   node rpa_cli.js users
 *   node rpa_cli.js platforms
 */

const BASE_URL = process.env.RPA_API_URL || "http://localhost:80/api";

// ─── Couleurs ANSI ────────────────────────────────────────────────
const R    = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM  = "\x1b[2m";
const GREEN  = "\x1b[92m";
const BLUE   = "\x1b[94m";
const CYAN   = "\x1b[96m";
const YELLOW = "\x1b[93m";
const RED    = "\x1b[91m";
const GRAY   = "\x1b[90m";
const WHITE  = "\x1b[97m";

const LEVEL_COLOR = { info: BLUE, success: GREEN, warning: YELLOW, error: RED };
const STATUS_COLOR = { queued: GRAY, running: CYAN, completed: GREEN, failed: RED, active: GREEN, pending: YELLOW, offboarded: GRAY };

function fmtTime(iso) {
  try { return new Date(iso).toLocaleTimeString("fr-FR"); } catch { return iso; }
}

function printLog(e) {
  const ts   = fmtTime(e.createdAt);
  const lvl  = (e.level.toUpperCase()).padEnd(7);
  const plat = e.platform.padEnd(20);
  const c    = LEVEL_COLOR[e.level] || GRAY;
  process.stdout.write(`  ${GRAY}${ts}${R}  ${c}${lvl}${R}  ${CYAN}${plat}${R}  ${e.message}\n`);
}

async function api(method, path, body) {
  const url = BASE_URL + path;
  const opts = {
    method,
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  let res;
  try {
    res = await fetch(url, opts);
  } catch (err) {
    console.error(`\n${RED}Impossible de joindre le serveur RPA.${R}`);
    console.error(`${GRAY}URL: ${url}${R}`);
    console.error(`${GRAY}Vérifiez que l'API server est démarré (workflow "API Server").${R}\n`);
    process.exit(1);
  }
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) {
    const msg = typeof data === "object" ? (data.error || text) : text;
    console.error(`\n${RED}Erreur ${res.status}: ${msg}${R}\n`);
    process.exit(1);
  }
  return data;
}

async function watchTask(taskId) {
  const seen = new Set();
  const spin = ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"];
  let i = 0;

  console.log(`\n${BOLD}═══ Journal d'exécution du robot RPA ═══${R}\n`);

  while (true) {
    const [task, logs] = await Promise.all([
      api("GET", `/tasks/${taskId}`),
      api("GET", `/logs?taskId=${taskId}&limit=200`),
    ]);

    for (const e of logs) {
      if (!seen.has(e.id)) { seen.add(e.id); printLog(e); }
    }

    const { status, platformsDone: done, platformsTotal: total } = task;
    const filled = total > 0 ? Math.round(done / total * 20) : 0;
    const bar = "█".repeat(filled) + "░".repeat(20 - filled);
    const sc  = STATUS_COLOR[status] || WHITE;

    if (status === "running" || status === "queued") {
      process.stdout.write(`\r  ${spin[i++ % spin.length]} [${bar}] ${done}/${total} plateformes  ${sc}${status.toUpperCase()}${R}    `);
      await new Promise(r => setTimeout(r, 800));
    } else {
      process.stdout.write(`\r  [${bar}] ${done}/${total} plateformes  ${sc}${status.toUpperCase()}${R}    \n`);
      break;
    }
  }

  console.log();
  const task = await api("GET", `/tasks/${taskId}`);
  if (task.status === "completed") {
    console.log(`${GREEN}${BOLD}✔  Tâche terminée avec succès — ${task.platformsDone}/${task.platformsTotal} plateforme(s) traitée(s).${R}`);
  } else {
    console.log(`${RED}${BOLD}✘  Tâche échouée. Consultez les logs ci-dessus.${R}`);
  }
  console.log();
}

async function cmdOnboard(args) {
  if (args.length < 3) {
    console.error(`${RED}Usage: node rpa_cli.js onboard <prenom> <nom> <email> [departement] [role]${R}`);
    process.exit(1);
  }
  const [firstName, lastName, email] = args;
  const department = args[3] || "Général";
  const role       = args[4] || "Employé";

  console.log(`${BOLD}Lancement du scénario d'onboarding RPA${R}`);
  console.log(`  Utilisateur  : ${WHITE}${firstName} ${lastName}${R}`);
  console.log(`  E-mail       : ${WHITE}${email}${R}`);
  console.log(`  Département  : ${WHITE}${department}${R}`);
  console.log(`  Rôle         : ${WHITE}${role}${R}\n`);

  const user = await api("POST", "/users", { firstName, lastName, email, department, role });
  console.log(`${GREEN}Utilisateur créé (ID: ${user.id}) — robot en cours de démarrage...${R}`);

  await new Promise(r => setTimeout(r, 300));
  const tasks = await api("GET", "/tasks");
  const candidates = tasks.filter(t => t.userId === user.id && t.type === "onboarding");

  if (!candidates.length) {
    await new Promise(r => setTimeout(r, 1000));
    const retried = await api("GET", "/tasks");
    candidates.push(...retried.filter(t => t.userId === user.id && t.type === "onboarding"));
  }

  if (!candidates.length) {
    console.error(`${RED}Impossible de trouver la tâche d'onboarding.${R}`);
    process.exit(1);
  }

  const task = candidates.sort((a, b) => b.id - a.id)[0];
  console.log(`${GRAY}Tâche RPA #${task.id} créée — suivi en direct :${R}`);
  await watchTask(task.id);
}

async function cmdOffboard(args) {
  if (!args[0]) {
    console.error(`${RED}Usage: node rpa_cli.js offboard <email>${R}`);
    process.exit(1);
  }
  const email = args[0];
  const users = await api("GET", "/users");
  const user  = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    console.error(`${RED}Aucun utilisateur trouvé avec l'e-mail : ${email}${R}`);
    process.exit(1);
  }

  const sc = STATUS_COLOR[user.status] || WHITE;
  console.log(`${BOLD}Lancement du scénario d'offboarding RPA${R}`);
  console.log(`  Utilisateur  : ${WHITE}${user.firstName} ${user.lastName}${R}`);
  console.log(`  E-mail       : ${WHITE}${user.email}${R}`);
  console.log(`  Statut actuel: ${sc}${user.status.toUpperCase()}${R}\n`);

  const task = await api("DELETE", `/users/${user.id}`);
  console.log(`${GRAY}Tâche RPA #${task.id} créée — suivi en direct :${R}`);
  await watchTask(task.id);
}

async function cmdStatus() {
  const s = await api("GET", "/dashboard/stats");
  console.log(`${BOLD}État du système RPA${R}`);
  console.log(`  Utilisateurs  : ${WHITE}${s.totalUsers} total${R}  (${GREEN}${s.activeUsers} actifs${R}  ${GRAY}${s.offboardedUsers} désactivés${R})`);
  console.log(`  Tâches        : ${WHITE}${s.totalTasks} total${R}  (${CYAN}${s.runningTasks} en cours${R}  ${GREEN}${s.completedTasks} terminées${R}  ${RED}${s.failedTasks} échouées${R})`);

  if (s.recentActivity.length) {
    console.log(`\n${BOLD}Activité récente${R}`);
    s.recentActivity.slice(-5).forEach(printLog);
  }
  console.log();
}

async function cmdUsers() {
  const users = await api("GET", "/users");
  if (!users.length) { console.log(`${GRAY}Aucun utilisateur enregistré.${R}`); return; }
  console.log(`${BOLD}Utilisateurs gérés (${users.length})${R}\n`);
  console.log(`  ${"ID".padEnd(4)}  ${"Nom".padEnd(25)}  ${"E-mail".padEnd(35)}  ${"Département".padEnd(15)}  Statut`);
  console.log(`  ${"─".repeat(4)}  ${"─".repeat(25)}  ${"─".repeat(35)}  ${"─".repeat(15)}  ${"─".repeat(10)}`);
  for (const u of users) {
    const name = `${u.firstName} ${u.lastName}`;
    const sc   = STATUS_COLOR[u.status] || WHITE;
    console.log(`  ${String(u.id).padEnd(4)}  ${name.padEnd(25)}  ${u.email.padEnd(35)}  ${u.department.padEnd(15)}  ${sc}${u.status.toUpperCase()}${R}`);
  }
  console.log();
}

async function cmdPlatforms() {
  const platforms = await api("GET", "/platforms");
  console.log(`${BOLD}Plateformes intégrées (${platforms.length})${R}\n`);
  for (const p of platforms) {
    const sc = p.status === "active" ? GREEN : RED;
    console.log(`  ${CYAN}${p.name}${R}`);
    console.log(`    Type   : ${WHITE}${p.type}${R}`);
    console.log(`    URL    : ${GRAY}${p.url}${R}`);
    console.log(`    Statut : ${sc}${p.status.toUpperCase()}${R}`);
    console.log(`    Info   : ${p.description}\n`);
  }
}

function banner() {
  console.log(`
${CYAN}${BOLD}╔══════════════════════════════════════════════════════╗
║          RPA — Automatisation RPA v1.0               ║
║  Provisionnement & Fermeture de Comptes SaaS         ║
╚══════════════════════════════════════════════════════╝${R}
`);
}

function usage() {
  console.log(`${BOLD}Commandes disponibles :${R}

  ${GREEN}node rpa_cli.js onboard${R}  <prenom> <nom> <email> [departement] [role]
      Lance le robot RPA pour créer les comptes sur toutes les plateformes.

  ${RED}node rpa_cli.js offboard${R} <email>
      Lance le robot RPA pour supprimer les accès de l'utilisateur.

  ${CYAN}node rpa_cli.js status${R}
      Affiche les statistiques globales du système.

  ${CYAN}node rpa_cli.js users${R}
      Liste tous les utilisateurs gérés.

  ${CYAN}node rpa_cli.js platforms${R}
      Liste les plateformes SaaS intégrées.

${DIM}Exemples :
  node rpa_cli.js onboard Alice Martin alice.martin@corp.fr Informatique Manager
  node rpa_cli.js offboard alice.martin@corp.fr${R}
`);
}

async function main() {
  banner();
  const [,, cmd, ...args] = process.argv;

  if (!cmd) { usage(); process.exit(0); }

  switch (cmd.toLowerCase()) {
    case "onboard":   await cmdOnboard(args);   break;
    case "offboard":  await cmdOffboard(args);  break;
    case "status":    await cmdStatus();        break;
    case "users":     await cmdUsers();         break;
    case "platforms": await cmdPlatforms();     break;
    default:
      console.error(`${RED}Commande inconnue : ${cmd}${R}\n`);
      usage();
      process.exit(1);
  }
}

main().catch(err => {
  console.error(`${RED}Erreur inattendue : ${err.message}${R}`);
  process.exit(1);
});
