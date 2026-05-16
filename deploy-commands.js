require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command.data) commands.push(command.data.toJSON());
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(`📤 Registering ${commands.length} slash command(s)...`);

    // Guild-scoped registration (instant) — switch to applicationCommands for global (1h propagation)
    const route = process.env.GUILD_ID
      ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
      : Routes.applicationCommands(process.env.CLIENT_ID);

    const data = await rest.put(route, { body: commands });
    console.log(`✅ Successfully registered ${data.length} command(s)!`);
    if (process.env.GUILD_ID) {
      console.log(`   Scope: Guild ${process.env.GUILD_ID} (instant)`);
    } else {
      console.log('   Scope: Global (may take up to 1 hour to appear)');
    }
  } catch (error) {
    console.error('❌ Failed to register commands:', error);
  }
})();
