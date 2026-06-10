#!/usr/bin/env python3
"""
RPA CLI — Provisionnement et fermeture de comptes utilisateurs
Usage:
  python rpa_cli.py onboard  <prenom> <nom> <email> [departement] [role]
  python rpa_cli.py offboard <email>
  python rpa_cli.py status
  python rpa_cli.py users
  python rpa_cli.py platforms
"""

import sys
import json
import time
import urllib.request
import urllib.error
from datetime import datetime

BASE_URL = "http://localhost:80/api"

# ─── Couleurs ANSI ────────────────────────────────────────────────
RESET  = "\033[0m"
BOLD   = "\033[1m"
DIM    = "\033[2m"
GREEN  = "\033[92m"
BLUE   = "\033[94m"
CYAN   = "\033[96m"
YELLOW = "\033[93m"
RED    = "\033[91m"
GRAY   = "\033[90m"
WHITE  = "\033[97m"

def color_level(level: str) -> str:
    return {
        "info":    BLUE,
        "success": GREEN,
        "warning": YELLOW,
        "error":   RED,
    }.get(level, GRAY)

def color_status(status: str) -> str:
    return {
        "queued":    GRAY,
        "running":   CYAN,
        "completed": GREEN,
        "failed":    RED,
        "active":    GREEN,
        "pending":   YELLOW,
        "offboarded":GRAY,
    }.get(status, WHITE)

def banner():
    print(f"""
{CYAN}{BOLD}╔══════════════════════════════════════════════════════╗
║          RPA — Automatisation RPA v1.0               ║
║  Provisionnement & Fermeture de Comptes SaaS         ║
╚══════════════════════════════════════════════════════╝{RESET}
""")

def api(method: str, path: str, body=None):
    url = BASE_URL + path
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body_text = e.read().decode()
        try:
            err = json.loads(body_text)
            print(f"{RED}Erreur {e.code}: {err.get('error', body_text)}{RESET}")
        except Exception:
            print(f"{RED}Erreur {e.code}: {body_text}{RESET}")
        sys.exit(1)
    except urllib.error.URLError as e:
        print(f"{RED}Impossible de joindre le serveur RPA ({BASE_URL}).{RESET}")
        print(f"{GRAY}Assurez-vous que l'API server tourne sur le port 80.{RESET}")
        sys.exit(1)

def fmt_time(iso: str) -> str:
    try:
        dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        return dt.strftime("%H:%M:%S")
    except Exception:
        return iso

def print_log(entry: dict):
    ts    = fmt_time(entry["createdAt"])
    lvl   = entry["level"].upper().ljust(7)
    plat  = entry["platform"].ljust(20)
    msg   = entry["message"]
    c     = color_level(entry["level"])
    print(f"  {GRAY}{ts}{RESET}  {c}{lvl}{RESET}  {CYAN}{plat}{RESET}  {msg}")

def watch_task(task_id: int):
    seen_log_ids = set()
    spin = ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"]
    i = 0

    print(f"\n{BOLD}═══ Journal d'exécution du robot RPA ═══{RESET}\n")

    while True:
        task = api("GET", f"/tasks/{task_id}")
        logs = api("GET", f"/logs?taskId={task_id}&limit=200")

        for entry in logs:
            if entry["id"] not in seen_log_ids:
                seen_log_ids.add(entry["id"])
                print_log(entry)

        status = task["status"]
        done   = task["platformsDone"]
        total  = task["platformsTotal"]
        bar_filled = int((done / total * 20)) if total > 0 else 0
        bar    = "█" * bar_filled + "░" * (20 - bar_filled)
        s_col  = color_status(status)

        if status in ("running", "queued"):
            sp = spin[i % len(spin)]
            print(f"\r  {sp} [{bar}] {done}/{total} plateformes  {s_col}{status.upper()}{RESET}    ", end="", flush=True)
            i += 1
            time.sleep(0.8)
        else:
            print(f"\r  [{bar}] {done}/{total} plateformes  {s_col}{status.upper()}{RESET}    ")
            break

    print()
    if task["status"] == "completed":
        print(f"{GREEN}{BOLD}✔  Tâche terminée avec succès — {done}/{total} plateforme(s) traitée(s).{RESET}")
    else:
        print(f"{RED}{BOLD}✘  Tâche échouée. Consultez les logs ci-dessus.{RESET}")
    print()

def cmd_onboard(args):
    if len(args) < 3:
        print(f"{RED}Usage: python rpa_cli.py onboard <prenom> <nom> <email> [departement] [role]{RESET}")
        sys.exit(1)

    first  = args[0]
    last   = args[1]
    email  = args[2]
    dept   = args[3] if len(args) > 3 else "Général"
    role   = args[4] if len(args) > 4 else "Employé"

    print(f"{BOLD}Lancement du scénario d'onboarding RPA{RESET}")
    print(f"  Utilisateur  : {WHITE}{first} {last}{RESET}")
    print(f"  E-mail       : {WHITE}{email}{RESET}")
    print(f"  Département  : {WHITE}{dept}{RESET}")
    print(f"  Rôle         : {WHITE}{role}{RESET}")
    print()

    user = api("POST", "/users", {
        "firstName":  first,
        "lastName":   last,
        "email":      email,
        "department": dept,
        "role":       role,
    })

    print(f"{GREEN}Utilisateur créé (ID: {user['id']}) — robot en cours de démarrage...{RESET}")

    tasks = api("GET", "/tasks")
    onboarding_tasks = [t for t in tasks if t["userId"] == user["id"] and t["type"] == "onboarding"]
    if not onboarding_tasks:
        print(f"{YELLOW}Tâche introuvable immédiatement, attente...{RESET}")
        time.sleep(1)
        tasks = api("GET", "/tasks")
        onboarding_tasks = [t for t in tasks if t["userId"] == user["id"] and t["type"] == "onboarding"]

    if not onboarding_tasks:
        print(f"{RED}Impossible de trouver la tâche d'onboarding.{RESET}")
        sys.exit(1)

    task = sorted(onboarding_tasks, key=lambda t: t["id"], reverse=True)[0]
    print(f"{GRAY}Tâche RPA #{task['id']} créée — suivi en direct :{RESET}")
    watch_task(task["id"])

def cmd_offboard(args):
    if len(args) < 1:
        print(f"{RED}Usage: python rpa_cli.py offboard <email>{RESET}")
        sys.exit(1)

    email = args[0]
    users = api("GET", "/users")
    found = [u for u in users if u["email"].lower() == email.lower()]

    if not found:
        print(f"{RED}Aucun utilisateur trouvé avec l'e-mail : {email}{RESET}")
        sys.exit(1)

    user = found[0]
    print(f"{BOLD}Lancement du scénario d'offboarding RPA{RESET}")
    print(f"  Utilisateur  : {WHITE}{user['firstName']} {user['lastName']}{RESET}")
    print(f"  E-mail       : {WHITE}{user['email']}{RESET}")
    print(f"  Statut actuel: {color_status(user['status'])}{user['status'].upper()}{RESET}")
    print()

    task = api("DELETE", f"/users/{user['id']}")
    print(f"{GRAY}Tâche RPA #{task['id']} créée — suivi en direct :{RESET}")
    watch_task(task["id"])

def cmd_status():
    stats = api("GET", "/dashboard/stats")
    print(f"{BOLD}État du système RPA{RESET}")
    print(f"  Utilisateurs gérés : {WHITE}{stats['totalUsers']}{RESET}  ({GREEN}{stats['activeUsers']} actifs{RESET}, {GRAY}{stats['offboardedUsers']} désactivés{RESET})")
    print(f"  Tâches             : {WHITE}{stats['totalTasks']}{RESET}  ({CYAN}{stats['runningTasks']} en cours{RESET}, {GREEN}{stats['completedTasks']} terminées{RESET}, {RED}{stats['failedTasks']} échouées{RESET})")
    print()
    recent = stats.get("recentActivity", [])
    if recent:
        print(f"{BOLD}Activité récente{RESET}")
        for e in recent[-5:]:
            print_log(e)

def cmd_users():
    users = api("GET", "/users")
    if not users:
        print(f"{GRAY}Aucun utilisateur enregistré.{RESET}")
        return
    print(f"{BOLD}Utilisateurs gérés ({len(users)}){RESET}\n")
    print(f"  {'ID':<4}  {'Nom':<25}  {'E-mail':<35}  {'Département':<15}  {'Statut'}")
    print(f"  {'─'*4}  {'─'*25}  {'─'*35}  {'─'*15}  {'─'*10}")
    for u in users:
        name  = f"{u['firstName']} {u['lastName']}"
        s_col = color_status(u["status"])
        print(f"  {u['id']:<4}  {name:<25}  {u['email']:<35}  {u['department']:<15}  {s_col}{u['status'].upper()}{RESET}")

def cmd_platforms():
    platforms = api("GET", "/platforms")
    print(f"{BOLD}Plateformes intégrées ({len(platforms)}){RESET}\n")
    for p in platforms:
        s_col = GREEN if p["status"] == "active" else RED
        print(f"  {CYAN}{p['name']}{RESET}")
        print(f"    Type    : {WHITE}{p['type']}{RESET}")
        print(f"    URL     : {GRAY}{p['url']}{RESET}")
        print(f"    Statut  : {s_col}{p['status'].upper()}{RESET}")
        print(f"    Info    : {p['description']}")
        print()

def usage():
    print(f"""{BOLD}Commandes disponibles :{RESET}

  {GREEN}python rpa_cli.py onboard{RESET}  <prenom> <nom> <email> [departement] [role]
      Lance le robot RPA pour créer les comptes sur toutes les plateformes.

  {RED}python rpa_cli.py offboard{RESET} <email>
      Lance le robot RPA pour supprimer les accès de l'utilisateur.

  {CYAN}python rpa_cli.py status{RESET}
      Affiche les statistiques globales du système.

  {CYAN}python rpa_cli.py users{RESET}
      Liste tous les utilisateurs gérés.

  {CYAN}python rpa_cli.py platforms{RESET}
      Liste les plateformes SaaS intégrées.

{DIM}Exemple :
  python rpa_cli.py onboard Alice Martin alice.martin@corp.fr Informatique Manager
  python rpa_cli.py offboard alice.martin@corp.fr{RESET}
""")

def main():
    banner()

    if len(sys.argv) < 2:
        usage()
        sys.exit(0)

    cmd  = sys.argv[1].lower()
    args = sys.argv[2:]

    if cmd == "onboard":
        cmd_onboard(args)
    elif cmd == "offboard":
        cmd_offboard(args)
    elif cmd == "status":
        cmd_status()
    elif cmd == "users":
        cmd_users()
    elif cmd == "platforms":
        cmd_platforms()
    else:
        print(f"{RED}Commande inconnue : {cmd}{RESET}\n")
        usage()
        sys.exit(1)

if __name__ == "__main__":
    main()
