import { Router } from "express";

const router = Router();

const mockUsers: Map<string, Map<string, { firstName: string; lastName: string; email: string; department: string; role: string }>> = new Map([
  ["email", new Map()],
  ["storage", new Map()],
  ["messaging", new Map()],
]);

const platformMeta: Record<string, { name: string; color: string; icon: string; description: string }> = {
  email: { name: "MailAdmin Pro", color: "#3b82f6", icon: "✉", description: "Gestion des boîtes e-mail professionnelles" },
  storage: { name: "CloudStorage Admin", color: "#10b981", icon: "☁", description: "Espace de stockage partagé d'entreprise" },
  messaging: { name: "TeamChat Admin", color: "#8b5cf6", icon: "💬", description: "Messagerie instantanée d'équipe" },
};

function renderAdminPage(type: string, req: Express.Request & { headers: Record<string, string> }): string {
  const meta = platformMeta[type] || { name: "Admin", color: "#6b7280", icon: "⚙", description: "" };
  const users = Array.from((mockUsers.get(type) || new Map()).values());

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${meta.name} — Administration</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f172a; color: #e2e8f0; min-height: 100vh; }
    .header { background: ${meta.color}18; border-bottom: 1px solid ${meta.color}44; padding: 20px 32px; display: flex; align-items: center; gap: 16px; }
    .header-icon { font-size: 32px; }
    .header-title { font-size: 20px; font-weight: 700; color: ${meta.color}; }
    .header-sub { font-size: 13px; color: #94a3b8; margin-top: 2px; }
    .badge { display: inline-block; background: ${meta.color}22; color: ${meta.color}; border: 1px solid ${meta.color}44; padding: 2px 10px; border-radius: 99px; font-size: 11px; font-weight: 600; margin-left: 12px; }
    .container { max-width: 900px; margin: 32px auto; padding: 0 24px; }
    .section { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 24px; margin-bottom: 24px; }
    .section-title { font-size: 14px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 16px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-field { display: flex; flex-direction: column; gap: 6px; }
    .form-field label { font-size: 12px; color: #94a3b8; font-weight: 500; }
    input, select { background: #0f172a; border: 1px solid #334155; border-radius: 6px; padding: 8px 12px; color: #e2e8f0; font-size: 14px; width: 100%; }
    input:focus, select:focus { outline: none; border-color: ${meta.color}; }
    .btn { padding: 9px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; border: none; transition: opacity 0.15s; }
    .btn-primary { background: ${meta.color}; color: white; }
    .btn-danger { background: #ef4444; color: white; }
    .btn:hover { opacity: 0.85; }
    .btn-row { margin-top: 16px; display: flex; gap: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; padding: 8px 12px; border-bottom: 1px solid #334155; }
    td { padding: 10px 12px; font-size: 13px; border-bottom: 1px solid #1e293b; }
    tr:last-child td { border-bottom: none; }
    .status-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #22c55e; margin-right: 8px; }
    .empty { color: #475569; font-size: 13px; text-align: center; padding: 24px; }
    .rpa-notice { background: ${meta.color}11; border: 1px solid ${meta.color}33; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 12px; color: ${meta.color}; }
  </style>
</head>
<body>
  <div class="header">
    <span class="header-icon">${meta.icon}</span>
    <div>
      <div class="header-title">${meta.name} <span class="badge">ADMIN</span></div>
      <div class="header-sub">${meta.description} — Interface d'administration des comptes</div>
    </div>
  </div>
  <div class="container">
    <div class="rpa-notice">
      Cette interface est la cible du robot RPA. Le robot navigue automatiquement ici pour provisionner ou supprimer des comptes utilisateurs.
    </div>
    <div class="section">
      <div class="section-title">Créer un compte utilisateur</div>
      <form id="createForm">
        <div class="form-grid">
          <div class="form-field"><label>Prénom</label><input id="firstName" name="firstName" placeholder="Jean" required /></div>
          <div class="form-field"><label>Nom</label><input id="lastName" name="lastName" placeholder="Dupont" required /></div>
          <div class="form-field"><label>E-mail</label><input id="email" name="email" type="email" placeholder="jean.dupont@entreprise.com" required /></div>
          <div class="form-field"><label>Département</label><input id="department" name="department" placeholder="Informatique" /></div>
          <div class="form-field"><label>Rôle</label>
            <select id="role" name="role">
              <option>Employé</option><option>Manager</option><option>Admin</option><option>Stagiaire</option>
            </select>
          </div>
        </div>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Créer le compte</button>
        </div>
      </form>
      <div id="msg" style="margin-top:12px;font-size:13px;"></div>
    </div>
    <div class="section">
      <div class="section-title">Comptes actifs (${users.length})</div>
      ${users.length === 0 ? '<div class="empty">Aucun compte actif sur cette plateforme</div>' : `
      <table>
        <thead><tr><th>Nom</th><th>E-mail</th><th>Département</th><th>Rôle</th><th>Statut</th></tr></thead>
        <tbody>
          ${users.map((u) => `<tr>
            <td>${u.firstName} ${u.lastName}</td>
            <td>${u.email}</td>
            <td>${u.department}</td>
            <td>${u.role}</td>
            <td><span class="status-dot"></span>Actif</td>
          </tr>`).join("")}
        </tbody>
      </table>`}
    </div>
  </div>
  <script>
    document.getElementById('createForm').addEventListener('submit', async function(e) {
      e.preventDefault();
      const data = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        department: document.getElementById('department').value,
        role: document.getElementById('role').value,
      };
      const msg = document.getElementById('msg');
      try {
        const r = await fetch(window.location.pathname.replace('/admin', '/create'), { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data) });
        if (r.ok) { msg.style.color = '#22c55e'; msg.textContent = 'Compte créé avec succès !'; setTimeout(() => location.reload(), 1000); }
        else { msg.style.color = '#ef4444'; msg.textContent = 'Erreur lors de la création.'; }
      } catch { msg.style.color = '#ef4444'; msg.textContent = 'Erreur réseau.'; }
    });
  </script>
</body>
</html>`;
}

for (const type of ["email", "storage", "messaging"]) {
  router.get(`/${type}/admin`, (req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.send(renderAdminPage(type, req as unknown as Express.Request & { headers: Record<string, string> }));
  });

  router.post(`/${type}/create`, (req, res) => {
    const { firstName, lastName, email, department, role } = req.body as Record<string, string>;
    if (!email) {
      res.status(400).json({ error: "email required" });
      return;
    }
    const map = mockUsers.get(type)!;
    map.set(email, { firstName, lastName, email, department, role });
    res.json({ success: true, message: `Account created for ${email} on ${type}` });
  });

  router.post(`/${type}/delete`, (req, res) => {
    const { email } = req.body as { email: string };
    if (!email) {
      res.status(400).json({ error: "email required" });
      return;
    }
    const map = mockUsers.get(type)!;
    map.delete(email);
    res.json({ success: true, message: `Account deleted for ${email} on ${type}` });
  });
}

export default router;
