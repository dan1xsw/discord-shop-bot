const { SlashCommandBuilder, EmbedBuilder, Colors, ChannelType } = require('discord.js');
const { findProduct, decrementStock } = require('../lib/store');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('buy')
    .setDescription('💰 Purchase a product from the shop')
    .addStringOption(opt =>
      opt.setName('product-id')
        .setDescription('The product ID (see /shop)')
        .setRequired(true)
    ),

  async execute(interaction) {
    const id = interaction.options.getString('product-id');
    const product = findProduct(id);

    if (!product) {
      return interaction.reply({
        content: `❌ No product with ID \`${id}\`. Use \`/shop\` to see available products.`,
        ephemeral: true,
      });
    }

    // VIP check
    if (product.vipOnly) {
      const isVip = interaction.member.roles.cache.some(r => r.name.includes('VIP'));
      if (!isVip) {
        return interaction.reply({
          content: '💎 This product is for VIP customers only.',
          ephemeral: true,
        });
      }
    }

    // Stock check
    if (product.stock === 0) {
      return interaction.reply({
        content: '❌ This product is out of stock.',
        ephemeral: true,
      });
    }

    // Decrement stock
    decrementStock(product.id);

    // ─── Auto-grant 🛒 Customer role on every purchase ───
    const customerRole = interaction.guild.roles.cache.find(r => r.name === '🛒 Customer');
    let firstPurchase = false;
    if (customerRole && !interaction.member.roles.cache.has(customerRole.id)) {
      try {
        await interaction.member.roles.add(customerRole, `First purchase: ${product.name}`);
        firstPurchase = true;
      } catch (e) {
        console.warn('Could not assign Customer role:', e.message);
      }
    }

    // ─── Optionally grant a product-specific reward role (e.g. VIP) ───
    if (product.rewardRole) {
      const role = interaction.guild.roles.cache.find(r => r.name === product.rewardRole);
      if (role && !interaction.member.roles.cache.has(role.id)) {
        try {
          await interaction.member.roles.add(role, `Purchased ${product.name}`);
        } catch (e) {
          console.warn(`Could not assign role ${product.rewardRole}:`, e.message);
        }
      }
    }

    // Confirmation to buyer
    const receipt = new EmbedBuilder()
      .setTitle('✅ Order Received!')
      .setColor(Colors.Green)
      .setDescription(
        `Thanks for your purchase, ${interaction.user}!` +
        (firstPurchase ? '\n\n🎉 **You\'ve been promoted to 🛒 Customer!**' : '')
      )
      .addFields(
        { name: 'Product',  value: `${product.emoji || '📦'} ${product.name}`, inline: true },
        { name: 'Price',    value: `${product.price} ${product.currency || 'credits'}`, inline: true },
        { name: 'Order ID', value: `\`${Date.now().toString(36).toUpperCase()}\``, inline: true },
      )
      .setFooter({ text: 'Staff will contact you shortly for delivery.' })
      .setTimestamp();

    await interaction.reply({ embeds: [receipt], ephemeral: true });

    // Log to order-logs channel for staff
    const logChannel = interaction.guild.channels.cache.find(
      c => c.name === '📊・order-logs' && c.type === ChannelType.GuildText
    );
    if (logChannel) {
      await logChannel.send({
        embeds: [
          new EmbedBuilder()
            .setTitle('🛒 New Order')
            .setColor(Colors.Gold)
            .addFields(
              { name: 'Customer', value: `${interaction.user} (\`${interaction.user.id}\`)` },
              { name: 'Product',  value: `${product.emoji || '📦'} **${product.name}** (\`${product.id}\`)` },
              { name: 'Price',    value: `${product.price} ${product.currency || 'credits'}` },
            )
            .setTimestamp(),
        ],
      }).catch(() => {});
    }

    // Public completed-orders announcement
    const completedChannel = interaction.guild.channels.cache.find(
      c => c.name === '✅・completed-orders' && c.type === ChannelType.GuildText
    );
    if (completedChannel) {
      await completedChannel.send(
        `🎉 ${interaction.user} just purchased **${product.name}**! Thanks for your order!`
      ).catch(() => {});
    }
  },
};
