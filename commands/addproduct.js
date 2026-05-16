const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, Colors } = require('discord.js');
const { findProduct, addProduct } = require('../lib/store');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addproduct')
    .setDescription('➕ Add a new product to the shop (staff only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName('id').setDescription('Unique short ID, e.g. "vip-month"').setRequired(true))
    .addStringOption(o => o.setName('name').setDescription('Display name').setRequired(true))
    .addStringOption(o => o.setName('description').setDescription('Short description').setRequired(true))
    .addNumberOption(o => o.setName('price').setDescription('Price (number)').setRequired(true))
    .addIntegerOption(o => o.setName('stock').setDescription('Stock count (-1 for unlimited)').setRequired(true))
    .addStringOption(o => o.setName('emoji').setDescription('Emoji to show (e.g. 💎)').setRequired(false))
    .addStringOption(o => o.setName('currency').setDescription('Currency label (default: credits)').setRequired(false))
    .addBooleanOption(o => o.setName('vip-only').setDescription('Restrict to VIP customers?').setRequired(false))
    .addStringOption(o => o.setName('reward-role').setDescription('Role name to grant on purchase').setRequired(false)),

  async execute(interaction) {
    const id = interaction.options.getString('id').toLowerCase().replace(/\s+/g, '-');

    if (findProduct(id)) {
      return interaction.reply({
        content: `❌ A product with ID \`${id}\` already exists. Use \`/removeproduct\` first.`,
        ephemeral: true,
      });
    }

    const product = {
      id,
      name:        interaction.options.getString('name'),
      description: interaction.options.getString('description'),
      price:       interaction.options.getNumber('price'),
      stock:       interaction.options.getInteger('stock'),
      emoji:       interaction.options.getString('emoji') || '📦',
      currency:    interaction.options.getString('currency') || 'credits',
      vipOnly:     interaction.options.getBoolean('vip-only') || false,
      rewardRole:  interaction.options.getString('reward-role') || null,
    };

    addProduct(product);

    const embed = new EmbedBuilder()
      .setTitle('✅ Product Added')
      .setColor(Colors.Green)
      .addFields(
        { name: 'ID',          value: `\`${product.id}\``, inline: true },
        { name: 'Name',        value: `${product.emoji} ${product.name}`, inline: true },
        { name: 'Price',       value: `${product.price} ${product.currency}`, inline: true },
        { name: 'Stock',       value: product.stock === -1 ? 'Unlimited' : `${product.stock}`, inline: true },
        { name: 'VIP only?',   value: product.vipOnly ? 'Yes 💎' : 'No', inline: true },
        { name: 'Reward role', value: product.rewardRole || 'None', inline: true },
        { name: 'Description', value: product.description },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
