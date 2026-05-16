const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  Colors,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('🛠️ Build the entire shop server: roles, categories, channels & permissions')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const guild = interaction.guild;

    // Safety check — bot needs admin
    const me = guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.editReply(
        '❌ I need the **Administrator** permission to set up the server. ' +
        'Please grant it and make sure my role is near the top of the role list, then try again.'
      );
    }

    await interaction.editReply('⏳ Setting up your shop... this takes ~15 seconds.');

    try {
      // ════════════════════════════════════════════════════
      //  STEP 1 — CREATE ROLES (from lowest to highest)
      // ════════════════════════════════════════════════════
      const rolesToCreate = [
        { key: 'member',   name: '👋 Member',        color: Colors.Grey,   hoist: false },
        { key: 'customer', name: '🛒 Customer',      color: Colors.Green,  hoist: true  },
        { key: 'vip',      name: '💎 VIP Customer',  color: Colors.Purple, hoist: true  },
        { key: 'staff',    name: '🛠️ Staff',         color: Colors.Blue,   hoist: true,
          permissions: [
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.KickMembers,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageNicknames,
          ],
        },
        { key: 'owner',    name: '👑 Shop Owner',    color: Colors.Gold,   hoist: true,
          permissions: [PermissionFlagsBits.Administrator],
        },
      ];

      const roles = {};
      for (const r of rolesToCreate) {
        let role = guild.roles.cache.find(x => x.name === r.name);
        if (!role) {
          role = await guild.roles.create({
            name: r.name,
            color: r.color,
            hoist: r.hoist,
            permissions: r.permissions || [],
            mentionable: false,
            reason: `Shop setup by ${interaction.user.tag}`,
          });
        }
        roles[r.key] = role;
      }

      const everyone = guild.roles.everyone;

      // ════════════════════════════════════════════════════
      //  STEP 2 — DEFINE PERMISSION PRESETS
      // ════════════════════════════════════════════════════
      // Public read-only: everyone reads, staff writes
      const readOnly = [
        {
          id: everyone.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
          deny:  [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions],
        },
        { id: roles.staff.id, allow: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions, PermissionFlagsBits.ManageMessages] },
        { id: roles.owner.id, allow: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions, PermissionFlagsBits.ManageMessages] },
      ];

      // Public writable: anyone can send
      const publicWrite = [
        {
          id: everyone.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions],
        },
      ];

      // VIP-only read
      const vipOnly = [
        { id: everyone.id,  deny:  [PermissionFlagsBits.ViewChannel] },
        { id: roles.vip.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] },
        { id: roles.staff.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageMessages] },
        { id: roles.owner.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageMessages] },
      ];

      // Staff-only (and owner)
      const staffOnly = [
        { id: everyone.id,    deny:  [PermissionFlagsBits.ViewChannel] },
        { id: roles.staff.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: roles.owner.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
      ];

      // ════════════════════════════════════════════════════
      //  STEP 3 — CREATE CATEGORIES & CHANNELS
      // ════════════════════════════════════════════════════
      const structure = [
        {
          name: '📜・INFORMATION',
          perms: [], // inherit
          channels: [
            { name: '📋・rules',          perms: readOnly },
            { name: '📢・announcements',  perms: readOnly },
            { name: '❓・faq',            perms: readOnly },
          ],
        },
        {
          name: '🛒・SHOP',
          perms: [],
          channels: [
            { name: '🛍️・products',        perms: readOnly },
            { name: '💎・vip-products',    perms: vipOnly },
            { name: '🎁・special-offers',  perms: readOnly },
          ],
        },
        {
          name: '💸・ORDERS',
          perms: [],
          channels: [
            { name: '📝・order-here',         perms: publicWrite },
            { name: '✅・completed-orders',   perms: readOnly },
            { name: '🌟・vouches',            perms: readOnly },
          ],
        },
        {
          name: '🎫・SUPPORT',
          perms: [],
          channels: [
            { name: '📩・open-ticket',  perms: readOnly },
            { name: '💬・general-help', perms: publicWrite },
          ],
        },
        {
          name: '🔒・STAFF ONLY',
          perms: staffOnly,
          channels: [
            { name: '💼・staff-chat',    perms: staffOnly },
            { name: '📊・order-logs',    perms: staffOnly },
            { name: '🤖・bot-commands',  perms: staffOnly },
          ],
        },
      ];

      const channels = {};

      for (const cat of structure) {
        let category = guild.channels.cache.find(
          c => c.name === cat.name && c.type === ChannelType.GuildCategory
        );
        if (!category) {
          category = await guild.channels.create({
            name: cat.name,
            type: ChannelType.GuildCategory,
            permissionOverwrites: cat.perms,
            reason: `Shop setup by ${interaction.user.tag}`,
          });
        }

        for (const ch of cat.channels) {
          let channel = guild.channels.cache.find(
            c => c.name === ch.name && c.parentId === category.id
          );
          if (!channel) {
            channel = await guild.channels.create({
              name: ch.name,
              type: ChannelType.GuildText,
              parent: category.id,
              permissionOverwrites: ch.perms,
              reason: `Shop setup by ${interaction.user.tag}`,
            });
          }
          channels[ch.name] = channel;
        }
      }

      // ════════════════════════════════════════════════════
      //  STEP 4 — POPULATE WITH WELCOME CONTENT
      // ════════════════════════════════════════════════════
      const DIVIDER = '━━━━━━━━━━━━━━━━━━━━━━━━━━━';

      const rulesCh = channels['📋・rules'];
      if (rulesCh) {
        await rulesCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('📋 ・  SERVER RULES  ・ 📋')
              .setColor(0x5865F2)
              .setDescription(
                [
                  `> *Welcome! Please read carefully — these rules keep our shop safe and fun for everyone.*`,
                  '',
                  DIVIDER,
                  '',
                  '**1️⃣ Respect everyone**',
                  '> No insults, harassment, racism, or hate speech.',
                  '',
                  '**2️⃣ No spam**',
                  '> Don\'t flood channels, ping staff, or send duplicate messages.',
                  '',
                  '**3️⃣ No advertising**',
                  '> Don\'t promote other servers, services, or self-promote.',
                  '',
                  '**4️⃣ Use the correct channels**',
                  '> Read channel descriptions before posting.',
                  '',
                  '**5️⃣ Open a ticket for support**',
                  '> Never DM staff directly — use 📩・open-ticket.',
                  '',
                  '**6️⃣ No scamming**',
                  '> Any scam attempt = **instant permanent ban**.',
                  '',
                  '**7️⃣ English only** in main channels',
                  '> _(Staff can change this rule for your language.)_',
                  '',
                  DIVIDER,
                  '',
                  '⚠️ **Consequences:** Warning → Mute → Kick → Ban',
                ].join('\n')
              )
              .setFooter({ text: '💙 Thanks for being part of our community' })
              .setTimestamp(),
          ],
        });
      }

      const announceCh = channels['📢・announcements'];
      if (announceCh) {
        await announceCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('🎉  ・  WELCOME TO THE SHOP  ・  🎉')
              .setColor(0xFFD700)
              .setDescription(
                [
                  `> *Glad to have you here, ${guild.name}!*`,
                  '',
                  DIVIDER,
                  '',
                  '**🛍️ Ready to shop?**',
                  `Browse our catalog in <#${channels['🛍️・products']?.id}>`,
                  '',
                  '**📝 Want to order?**',
                  `Use \`/shop\` then \`/buy\` — or visit <#${channels['📝・order-here']?.id}>`,
                  '',
                  '**🎫 Need help?**',
                  `Open a ticket in <#${channels['📩・open-ticket']?.id}>`,
                  '',
                  '**🌟 Happy with your order?**',
                  `Leave a vouch in <#${channels['🌟・vouches']?.id}>`,
                  '',
                  '**💎 Want exclusive deals?**',
                  'Buy VIP from the shop and unlock VIP-only products!',
                  '',
                  DIVIDER,
                  '',
                  '✨ *Stay tuned for special offers, drops & giveaways!*',
                ].join('\n')
              )
              .setTimestamp(),
          ],
        });
      }

      const faqCh = channels['❓・faq'];
      if (faqCh) {
        await faqCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('❓  ・  FREQUENTLY ASKED QUESTIONS  ・  ❓')
              .setColor(0x00CED1)
              .setDescription(`> *Quick answers to common questions. Can't find yours? Open a ticket!*\n\n${DIVIDER}`)
              .addFields(
                { name: '🛒  How do I buy a product?',         value: '> Type `/shop` to browse, then `/buy product-id:<id>` to purchase.\n\u200b' },
                { name: '💳  What payment methods do you accept?', value: '> *Staff: edit this with your real options (PayPal, crypto, etc.)*\n\u200b' },
                { name: '⏱️  How long does delivery take?',    value: '> Typically instant after payment confirmation — usually under 5 minutes.\n\u200b' },
                { name: '🎫  How do I get support?',           value: `> Open a ticket in <#${channels['📩・open-ticket']?.id}> — staff respond fast.\n\u200b` },
                { name: '💎  How do I become VIP?',            value: '> Buy a VIP membership from `/shop` — instant role & access to exclusive products.\n\u200b' },
                { name: '🌟  How do I leave a review?',         value: `> Click the **Leave Vouch** button in <#${channels['🌟・vouches']?.id}> after your purchase.\n\u200b` },
                { name: '🔄  Do you offer refunds?',            value: '> *Staff: edit this with your refund policy.*' },
              )
              .setFooter({ text: 'Still stuck? Open a ticket — we\'re here to help! 💙' }),
          ],
        });
      }

      const productsCh = channels['🛍️・products'];
      if (productsCh) {
        await productsCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('🛍️  ・  PRODUCT CATALOG  ・  🛍️')
              .setColor(0x57F287)
              .setDescription(
                [
                  '> *Browse our full inventory below — updated regularly!*',
                  '',
                  DIVIDER,
                  '',
                  '**🔍 To browse:**',
                  '> Type `/shop` — see everything in stock',
                  '',
                  '**🛒 To purchase:**',
                  '> Type `/buy product-id:<id>` (the ID is shown in `/shop`)',
                  '',
                  '**💎 VIP products:**',
                  `> Exclusive items are in <#${channels['💎・vip-products']?.id}> — get VIP to unlock!`,
                  '',
                  '**🎁 Special offers:**',
                  `> Check <#${channels['🎁・special-offers']?.id}> for limited-time deals`,
                  '',
                  DIVIDER,
                  '',
                  '_📌 Staff: use `/addproduct` to list new items._',
                ].join('\n')
              ),
          ],
        });
      }

      const ticketCh = channels['📩・open-ticket'];
      if (ticketCh) {
        const ticketButton = new ButtonBuilder()
          .setCustomId('open_ticket')
          .setLabel('Open Ticket')
          .setEmoji('🎫')
          .setStyle(ButtonStyle.Primary);

        await ticketCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('📩  ・  SUPPORT TICKETS  ・  📩')
              .setColor(0xFF8C00)
              .setDescription(
                [
                  '> *Need help with an order or have a question? Open a private ticket below.*',
                  '',
                  DIVIDER,
                  '',
                  '**🎫 How it works:**',
                  '> 1. Click the **Open Ticket** button below',
                  '> 2. A private channel is created — only you & staff can see',
                  '> 3. Describe your issue clearly',
                  '> 4. Staff will respond ASAP',
                  '> 5. Close the ticket when resolved',
                  '',
                  DIVIDER,
                  '',
                  '**📋 Please include in your ticket:**',
                  '> 🔹 Order ID (if applicable)',
                  '> 🔹 Product name',
                  '> 🔹 Description of your issue',
                  '> 🔹 Screenshots if relevant',
                  '',
                  '⚠️ *Do NOT DM staff directly — always use tickets.*',
                ].join('\n')
              ),
          ],
          components: [new ActionRowBuilder().addComponents(ticketButton)],
        });
      }

      // ── Vouches channel with Leave Vouch button ──
      const vouchCh = channels['🌟・vouches'];
      if (vouchCh) {
        const vouchButton = new ButtonBuilder()
          .setCustomId('leave_vouch')
          .setLabel('Leave Vouch')
          .setEmoji('🌟')
          .setStyle(ButtonStyle.Success);

        await vouchCh.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('🌟  ・  CUSTOMER VOUCHES  ・  🌟')
              .setColor(0xFEE75C)
              .setDescription(
                [
                  '> *Happy with your purchase? Leave us a vouch and help others discover the shop!*',
                  '',
                  DIVIDER,
                  '',
                  '**⭐ How to leave a vouch:**',
                  '> 1. Click the **Leave Vouch** button below',
                  '> 2. Rate your experience (1-5 stars)',
                  '> 3. Write a short review',
                  '> 4. Mention what you bought',
                  '',
                  '**💎 Why vouch?**',
                  '> 🔹 Help build trust in our shop',
                  '> 🔹 Help other customers decide',
                  '> 🔹 Show love to our staff',
                  '',
                  DIVIDER,
                  '',
                  '_All vouches are public and cannot be edited after posting._',
                ].join('\n')
              ),
          ],
          components: [new ActionRowBuilder().addComponents(vouchButton)],
        });
      }

      // ════════════════════════════════════════════════════
      //  STEP 5 — FINAL SUMMARY
      // ════════════════════════════════════════════════════
      const summary = new EmbedBuilder()
        .setTitle('✅  ・  SERVER SETUP COMPLETE  ・  ✅')
        .setColor(0x57F287)
        .setDescription(
          [
            '> *Your shop server is fully configured and ready to go!*',
            '',
            DIVIDER,
            '',
            `🎭 **${Object.keys(roles).length} roles** created with proper hierarchy`,
            `📁 **${structure.length} categories** with permission rules`,
            `📝 **${Object.keys(channels).length} channels** with custom permissions`,
            `🎫 **Ticket system** ready — button in <#${channels['📩・open-ticket']?.id}>`,
            `🌟 **Vouch system** ready — button in <#${channels['🌟・vouches']?.id}>`,
            `🛒 **Auto-Customer role** — granted on first purchase`,
            '',
            DIVIDER,
            '',
            '**🚀 Next steps:**',
            `> 1. Give yourself the ${roles.owner} role`,
            `> 2. Assign trusted users the ${roles.staff} role`,
            '> 3. Use `/addproduct` to populate your shop',
            '> 4. Customize the rules and FAQ to your needs',
            '> 5. Test the ticket & vouch buttons',
            '',
            '🎉 **Happy selling!**',
          ].join('\n')
        )
        .setTimestamp();

      await interaction.editReply({ content: null, embeds: [summary] });
    } catch (error) {
      console.error('Setup error:', error);
      await interaction.editReply(
        `❌ Setup failed: \`${error.message}\`\n\n` +
        'Common causes:\n' +
        '• Bot role is not at the top of the role list\n' +
        '• Server hit the 50-channel or 250-role limit\n' +
        '• Bot is missing Administrator permission'
      );
    }
  },
};
