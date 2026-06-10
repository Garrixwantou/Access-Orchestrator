import { db, tasksTable, logsTable, usersTable, platformsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function addLog(
  taskId: number,
  platform: string,
  action: string,
  level: "info" | "success" | "warning" | "error",
  message: string
) {
  await db.insert(logsTable).values({ taskId, platform, action, level, message });
}

async function automateOnboardPlatform(
  taskId: number,
  platform: { name: string; type: string; url: string },
  user: { firstName: string; lastName: string; email: string; department: string; role: string }
) {
  const baseUrl = process.env["INTERNAL_BASE_URL"] || "http://localhost:80";

  await addLog(taskId, platform.name, "navigate", "info", `[RPA] Ouverture du navigateur — navigation vers ${platform.url}`);
  await delay(600);

  await addLog(taskId, platform.name, "detect", "info", `[RPA] Détection du formulaire d'inscription sur la page d'administration`);
  await delay(400);

  await addLog(taskId, platform.name, "fill", "info", `[RPA] Saisie du prénom : "${user.firstName}"`);
  await delay(250);

  await addLog(taskId, platform.name, "fill", "info", `[RPA] Saisie du nom : "${user.lastName}"`);
  await delay(250);

  await addLog(taskId, platform.name, "fill", "info", `[RPA] Saisie de l'e-mail : "${user.email}"`);
  await delay(250);

  await addLog(taskId, platform.name, "fill", "info", `[RPA] Saisie du département : "${user.department}" — Rôle : "${user.role}"`);
  await delay(300);

  await addLog(taskId, platform.name, "submit", "info", `[RPA] Clic sur le bouton "Créer le compte"`);
  await delay(200);

  try {
    const resp = await fetch(`${baseUrl}/api/mock/${platform.type}/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        department: user.department,
        role: user.role,
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    await delay(400);
    await addLog(taskId, platform.name, "confirm", "success", `[RPA] Compte créé avec succès — confirmation reçue de ${platform.name}`);
    return true;
  } catch (err) {
    await addLog(taskId, platform.name, "error", "error", `[RPA] Échec lors de la création du compte : ${String(err)}`);
    return false;
  }
}

async function automateOffboardPlatform(
  taskId: number,
  platform: { name: string; type: string; url: string },
  user: { email: string; firstName: string; lastName: string }
) {
  const baseUrl = process.env["INTERNAL_BASE_URL"] || "http://localhost:80";

  await addLog(taskId, platform.name, "navigate", "info", `[RPA] Ouverture du navigateur — navigation vers ${platform.url}`);
  await delay(500);

  await addLog(taskId, platform.name, "search", "info", `[RPA] Recherche de l'utilisateur : "${user.email}"`);
  await delay(400);

  await addLog(taskId, platform.name, "detect", "info", `[RPA] Compte localisé : ${user.firstName} ${user.lastName}`);
  await delay(300);

  await addLog(taskId, platform.name, "click", "warning", `[RPA] Clic sur "Désactiver le compte" — confirmation de la suppression`);
  await delay(350);

  try {
    const resp = await fetch(`${baseUrl}/api/mock/${platform.type}/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    await delay(400);
    await addLog(taskId, platform.name, "confirm", "success", `[RPA] Compte supprimé avec succès sur ${platform.name}`);
    return true;
  } catch (err) {
    await addLog(taskId, platform.name, "error", "error", `[RPA] Échec lors de la suppression : ${String(err)}`);
    return false;
  }
}

export async function runOnboardingTask(taskId: number, userId: number) {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (!user) {
      logger.error({ taskId, userId }, "User not found for onboarding task");
      return;
    }

    const platforms = await db.select().from(platformsTable).where(eq(platformsTable.status, "active"));

    await db.update(tasksTable).set({ status: "running", startedAt: new Date() }).where(eq(tasksTable.id, taskId));

    await addLog(taskId, "Système", "start", "info", `[RPA] Démarrage du scénario d'onboarding pour ${user.firstName} ${user.lastName} (${user.email})`);
    await addLog(taskId, "Système", "scan", "info", `[RPA] ${platforms.length} plateforme(s) détectée(s) : ${platforms.map((p) => p.name).join(", ")}`);
    await delay(500);

    let done = 0;
    for (const platform of platforms) {
      await addLog(taskId, platform.name, "start", "info", `[RPA] === Traitement de la plateforme : ${platform.name} ===`);
      await automateOnboardPlatform(taskId, platform, user);
      done++;
      await db.update(tasksTable).set({ platformsDone: done }).where(eq(tasksTable.id, taskId));
      await delay(300);
    }

    await db.update(usersTable).set({ status: "active", updatedAt: new Date() }).where(eq(usersTable.id, userId));
    await db.update(tasksTable).set({ status: "completed", completedAt: new Date(), platformsDone: done }).where(eq(tasksTable.id, taskId));

    await addLog(taskId, "Système", "done", "success", `[RPA] Onboarding terminé — ${done}/${platforms.length} plateforme(s) traitée(s). Compte utilisateur activé.`);
  } catch (err) {
    logger.error({ taskId, err }, "RPA onboarding task failed");
    await db.update(tasksTable).set({ status: "failed" }).where(eq(tasksTable.id, taskId));
    await addLog(taskId, "Système", "fatal", "error", `[RPA] Erreur critique : ${String(err)}`);
  }
}

export async function runOffboardingTask(taskId: number, userId: number) {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (!user) {
      logger.error({ taskId, userId }, "User not found for offboarding task");
      return;
    }

    const platforms = await db.select().from(platformsTable).where(eq(platformsTable.status, "active"));

    await db.update(tasksTable).set({ status: "running", startedAt: new Date() }).where(eq(tasksTable.id, taskId));

    await addLog(taskId, "Système", "start", "info", `[RPA] Démarrage du scénario d'offboarding pour ${user.firstName} ${user.lastName} (${user.email})`);
    await addLog(taskId, "Système", "scan", "info", `[RPA] Révocation des accès sur ${platforms.length} plateforme(s) : ${platforms.map((p) => p.name).join(", ")}`);
    await delay(500);

    let done = 0;
    for (const platform of platforms) {
      await addLog(taskId, platform.name, "start", "info", `[RPA] === Révocation sur : ${platform.name} ===`);
      await automateOffboardPlatform(taskId, platform, user);
      done++;
      await db.update(tasksTable).set({ platformsDone: done }).where(eq(tasksTable.id, taskId));
      await delay(300);
    }

    await db.update(usersTable).set({ status: "offboarded", updatedAt: new Date() }).where(eq(usersTable.id, userId));
    await db.update(tasksTable).set({ status: "completed", completedAt: new Date(), platformsDone: done }).where(eq(tasksTable.id, taskId));

    await addLog(taskId, "Système", "done", "success", `[RPA] Offboarding terminé — accès révoqués sur ${done}/${platforms.length} plateforme(s). Compte désactivé.`);
  } catch (err) {
    logger.error({ taskId, err }, "RPA offboarding task failed");
    await db.update(tasksTable).set({ status: "failed" }).where(eq(tasksTable.id, taskId));
    await addLog(taskId, "Système", "fatal", "error", `[RPA] Erreur critique : ${String(err)}`);
  }
}
