require('dotenv').config();
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

// ============ COMMAND LOADER ============
client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command.data && command.execute) {
    client.commands.set(command.data.name, command);
    console.log(`✓ Loaded command: /${command.data.name}`);
  }
}

// ============ READY EVENT ============
client.once('ready', () => {
  console.log(`\n🤖 ${client.user.tag} is online!`);
  console.log(`📊 Serving ${client.guilds.cache.size} server(s)\n`);
  client.user.setActivity('the shop 🛒', { type: 3 }); // type 3 = Watching
});

// ============ INTERACTION HANDLER ============
const { handleOpenTicket, handleCloseTicket } = require('./lib/tickets');
const { handleLeaveVouchButton, handleVouchSubmit } = require('./lib/vouches');

client.on('interactionCreate', async interaction => {
  // ── Button interactions ──
  if (interaction.isButton()) {
    try {
      if (interaction.customId === 'open_ticket')  return handleOpenTicket(interaction);
      if (interaction.customId === 'close_ticket') return handleCloseTicket(interaction);
      if (interaction.customId === 'leave_vouch')  return handleLeaveVouchButton(interaction);
    } catch (err) {
      console.error('Button handler error:', err);
    }
    return;
  }

  // ── Modal submissions ──
  if (interaction.isModalSubmit()) {
    try {
      if (interaction.customId === 'vouch_modal') return handleVouchSubmit(interaction);
    } catch (err) {
      console.error('Modal handler error:', err);
    }
    return;
  }

  // ── Slash commands ──
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Error in /${interaction.commandName}:`, error);
    const reply = {
      content: `❌ Error: ${error.message || 'Something went wrong.'}`,
      ephemeral: true,
    };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply).catch(() => {});
    } else {
      await interaction.reply(reply).catch(() => {});
    }
  }
});

// ============ LOGIN ============
if (!process.env.DISCORD_TOKEN) {
  console.error('❌ DISCORD_TOKEN missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN);
