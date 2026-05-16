const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder,
  Colors,
} = require('discord.js');

/**
 * Handles 'leave_vouch' button: opens a modal for the user to fill in their vouch.
 */
async function handleLeaveVouchButton(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('vouch_modal')
    .setTitle('🌟 Leave a Vouch');

  const ratingInput = new TextInputBuilder()
    .setCustomId('vouch_rating')
    .setLabel('Rating (1-5 stars)')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('5')
    .setMinLength(1)
    .setMaxLength(1)
    .setRequired(true);

  const productInput = new TextInputBuilder()
    .setCustomId('vouch_product')
    .setLabel('What did you buy?')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('e.g. Netflix Premium 1 Month')
    .setMaxLength(100)
    .setRequired(true);

  const reviewInput = new TextInputBuilder()
    .setCustomId('vouch_review')
    .setLabel('Your review')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('Tell us about your experience...')
    .setMaxLength(500)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(ratingInput),
    new ActionRowBuilder().addComponents(productInput),
    new ActionRowBuilder().addComponents(reviewInput),
  );

  await interaction.showModal(modal);
}

/**
 * Handles 'vouch_modal' submission: validates input and posts the vouch.
 */
async function handleVouchSubmit(interaction) {
  const ratingRaw = interaction.fields.getTextInputValue('vouch_rating').trim();
  const product   = interaction.fields.getTextInputValue('vouch_product').trim();
  const review    = interaction.fields.getTextInputValue('vouch_review').trim();

  // Validate rating
  const rating = parseInt(ratingRaw, 10);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    return interaction.reply({
      content: '❌ Rating must be a number between **1** and **5**. Please try again!',
      ephemeral: true,
    });
  }

  // Build star display
  const stars = '⭐'.repeat(rating) + '▫️'.repeat(5 - rating);

  // Pick color by rating
  const color = rating >= 4 ? 0x57F287 : rating === 3 ? 0xFEE75C : 0xED4245;

  const vouchEmbed = new EmbedBuilder()
    .setAuthor({
      name: `Vouch from ${interaction.user.username}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setColor(color)
    .setDescription(
      [
        `**Rating:** ${stars}  \`${rating}/5\``,
        `**Product:** ${product}`,
        '',
        '**Review:**',
        `> ${review.replace(/\n/g, '\n> ')}`,
      ].join('\n')
    )
    .setFooter({ text: `Vouched by ${interaction.user.tag}` })
    .setTimestamp();

  // Post in the same vouches channel
  await interaction.channel.send({ embeds: [vouchEmbed] });

  // Confirm to user privately
  await interaction.reply({
    content: '✅ Thanks for your vouch! It\'s now posted for everyone to see. 🌟',
    ephemeral: true,
  });
}

module.exports = { handleLeaveVouchButton, handleVouchSubmit };
