const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { removeProduct } = require('../lib/store');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('removeproduct')
    .setDescription('🗑️ Remove a product from the shop (staff only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName('id').setDescription('Product ID to remove').setRequired(true)),

  async execute(interaction) {
    const id = interaction.options.getString('id').toLowerCase();
    const ok = removeProduct(id);
    await interaction.reply({
      content: ok ? `🗑️ Removed product \`${id}\`.` : `❌ No product with ID \`${id}\`.`,
      ephemeral: true,
    });
  },
};
