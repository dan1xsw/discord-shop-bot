const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getProducts } = require('../lib/store');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shop')
    .setDescription('🛍️ Browse all available products'),

  async execute(interaction) {
    const products = getProducts();

    if (products.length === 0) {
      return interaction.reply({
        content: '🛒 The shop is currently empty. Staff can add products with `/addproduct`.',
        ephemeral: true,
      });
    }

    // Filter VIP-only products if user isn't VIP
    const isVip = interaction.member.roles.cache.some(r => r.name.includes('VIP'));
    const visible = products.filter(p => !p.vipOnly || isVip);

    const DIVIDER = '━━━━━━━━━━━━━━━━━━━━━━━━━━━';

    const embed = new EmbedBuilder()
      .setTitle('🛍️  ・  SHOP CATALOG  ・  🛍️')
      .setColor(0x57F287)
      .setDescription(
        [
          `> *Browse our products below. ${isVip ? '💎 You have VIP access!' : 'Get VIP to unlock exclusive items!'}*`,
          '',
          DIVIDER,
          `**${visible.length} product${visible.length === 1 ? '' : 's'} available** — purchase with \`/buy product-id:<id>\``,
          DIVIDER,
        ].join('\n')
      )
      .setFooter({ text: `Requested by ${interaction.user.username} • Use the product ID to buy` })
      .setTimestamp();

    for (const p of visible.slice(0, 25)) { // embed has 25-field limit
      const stockText =
        p.stock === -1 ? '∞ Unlimited' :
        p.stock > 0   ? `📦 ${p.stock} in stock` :
                        '❌ **OUT OF STOCK**';
      const vipTag = p.vipOnly ? ' 💎 *VIP*' : '';
      const rewardTag = p.rewardRole ? ` 🎁 *(grants ${p.rewardRole})*` : '';

      embed.addFields({
        name: `${p.emoji || '📦'}  ${p.name}${vipTag}  ・  **${p.price} ${p.currency || 'credits'}**`,
        value:
          `> ${p.description}\n` +
          `> ${stockText}${rewardTag}\n` +
          `> ID: \`${p.id}\``,
      });
    }

    if (visible.length > 25) {
      embed.addFields({
        name: '⚠️ More products available',
        value: `Showing first 25 of ${visible.length}. Use \`/buy\` with the product ID if you know it.`,
      });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
