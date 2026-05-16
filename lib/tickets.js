const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  Colors,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} = require('discord.js');

/**
 * Handles the 'open_ticket' button: creates a private channel for the user
 * with staff access, sends a welcome embed and a "Close Ticket" button.
 */
async function handleOpenTicket(interaction) {
  const guild = interaction.guild;
  const user  = interaction.user;

  // Find the SUPPORT category to put the ticket inside
  const supportCategory = guild.channels.cache.find(
    c => c.name === '🎫・SUPPORT' && c.type === ChannelType.GuildCategory
  );

  // Find staff/owner roles for permission overrides
  const staffRole = guild.roles.cache.find(r => r.name === '🛠️ Staff');
  const ownerRole = guild.roles.cache.find(r => r.name === '👑 Shop Owner');

  // Prevent duplicate tickets — check if user already has one open
  const safeName = `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)}`;
  const existing = guild.channels.cache.find(
    c => c.name === safeName && c.type === ChannelType.GuildText
  );
  if (existing) {
    return interaction.reply({
      content: `❌ You already have an open ticket: ${existing}`,
      ephemeral: true,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    // Build permission overrides: deny @everyone, allow user + staff + owner
    const overwrites = [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
        ],
      },
    ];
    if (staffRole) {
      overwrites.push({
        id: staffRole.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages,
        ],
      });
    }
    if (ownerRole) {
      overwrites.push({
        id: ownerRole.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages,
        ],
      });
    }

    // Create the private ticket channel
    const ticketChannel = await guild.channels.create({
      name: safeName,
      type: ChannelType.GuildText,
      parent: supportCategory?.id,
      permissionOverwrites: overwrites,
      reason: `Ticket opened by ${user.tag}`,
    });

    // Build the "Close Ticket" button
    const closeButton = new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Close Ticket')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger);

    // Welcome message inside the ticket
    const welcome = new EmbedBuilder()
      .setTitle('🎫 Ticket Opened')
      .setColor(Colors.Orange)
      .setDescription(
        `Hello ${user}, thanks for opening a ticket!\n\n` +
        'A staff member will be with you shortly. Please describe your issue ' +
        'and include any relevant details (order ID, product name, screenshots).\n\n' +
        '_Click **Close Ticket** when your issue is resolved._'
      )
      .setTimestamp();

    await ticketChannel.send({
      content: `${user}${staffRole ? ` · ${staffRole}` : ''}`,
      embeds: [welcome],
      components: [new ActionRowBuilder().addComponents(closeButton)],
    });

    await interaction.editReply({
      content: `✅ Ticket created: ${ticketChannel}`,
    });
  } catch (err) {
    console.error('Error creating ticket:', err);
    await interaction.editReply({
      content: `❌ Could not create ticket: \`${err.message}\``,
    });
  }
}

/**
 * Handles the 'close_ticket' button: deletes the channel after 5 seconds.
 */
async function handleCloseTicket(interaction) {
  const channel = interaction.channel;

  // Only allow inside a ticket channel
  if (!channel.name.startsWith('ticket-')) {
    return interaction.reply({
      content: '❌ This button can only be used inside a ticket channel.',
      ephemeral: true,
    });
  }

  await interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🔒 Closing ticket...')
        .setColor(Colors.Red)
        .setDescription(`Ticket closed by ${interaction.user}. This channel will be deleted in 5 seconds.`)
        .setTimestamp(),
    ],
  });

  setTimeout(() => {
    channel.delete(`Ticket closed by ${interaction.user.tag}`).catch(err =>
      console.error('Failed to delete ticket channel:', err)
    );
  }, 5000);
}

module.exports = { handleOpenTicket, handleCloseTicket };
