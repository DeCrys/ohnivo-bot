import "dotenv/config";
import { Client, Events, GatewayIntentBits } from "discord.js";
import { runJob } from "./apply.js";
import { botEnv } from "./env.js";
import { logger } from "./logger.js";
import {
  handleGuildMemberAdd,
  handleGuildMemberRemove,
  handleGuildMemberUpdate,
  handleMessageCreate,
  handleModuleInteraction,
} from "./modules.js";
import { markGuildAbsent, markGuildPresent, syncPresence } from "./presence.js";
import { claimJob } from "./queue.js";

const intents: GatewayIntentBits[] = [GatewayIntentBits.Guilds];
if (botEnv.memberIntent) intents.push(GatewayIntentBits.GuildMembers);
if (botEnv.messageContentIntent) {
  intents.push(GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent);
}
const client = new Client({ intents });

let busy = false;
let queueTimer: NodeJS.Timeout | null = null;
let presenceTimer: NodeJS.Timeout | null = null;

async function tick(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const job = await claimJob(botEnv.workerName);
    if (job) {
      await runJob(client, job);
    }
  } catch (error) {
    logger.error("Queue tick failed", error);
  } finally {
    busy = false;
    queueTimer = setTimeout(() => void tick(), botEnv.pollIntervalMs);
  }
}

client.once(Events.ClientReady, (ready) => {
  logger.info(`Logged in as ${ready.user.tag}`, {
    guilds: ready.guilds.cache.size,
    worker: botEnv.workerName,
  });
  if (!botEnv.memberIntent) {
    logger.warn("Member intent is off (MEMBER_INTENT=off); member-join modules such as Welcome will not run");
  }
  if (!botEnv.messageContentIntent) {
    logger.warn(
      "Message content intent is off (MESSAGE_CONTENT_INTENT=off); Moderation will not run",
    );
  }
  void syncPresence(ready);
  queueTimer = setTimeout(() => void tick(), 750);
  presenceTimer = setInterval(() => void syncPresence(ready), botEnv.presenceSyncMs);
});

client.on(Events.GuildCreate, (guild) => {
  logger.info(`Joined guild ${guild.name} (${guild.id})`);
  void markGuildPresent(guild);
});

client.on(Events.GuildDelete, (guild) => {
  logger.info(`Removed from guild ${guild.id}`);
  void markGuildAbsent(guild.id);
});

client.on(Events.GuildMemberAdd, (member) => {
  void handleGuildMemberAdd(member);
});

client.on(Events.GuildMemberRemove, (member) => {
  void handleGuildMemberRemove(member);
});

client.on(Events.GuildMemberUpdate, (oldMember, newMember) => {
  void handleGuildMemberUpdate(oldMember, newMember);
});

client.on(Events.MessageCreate, (message) => {
  void handleMessageCreate(message);
});

client.on(Events.InteractionCreate, (interaction) => {
  void handleModuleInteraction(interaction);
});

client.on(Events.Error, (error) => {
  logger.error("Discord client error", error);
});

async function shutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}, shutting down`);
  if (queueTimer) clearTimeout(queueTimer);
  if (presenceTimer) clearInterval(presenceTimer);
  await client.destroy();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled rejection", reason);
});
process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", error);
});

client.login(botEnv.discordToken).catch((error) => {
  logger.error("Discord login failed", error);
  process.exit(1);
});
