require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// 📊 לוגים מה־env
const logs = {
  joinLeave: process.env.JOIN_LEAVE_LOGS,
  message: process.env.MESSAGE_LOGS,
  role: process.env.ROLE_LOGS,
  member: process.env.MEMBER_LOGS,
  voice: process.env.VOICE_LOGS,
  invite: process.env.INVITE_LOGS,
  automation: process.env.AUTOMATION_LOGS,
  security: process.env.SECURITY_LOGS
};

// 🎛️ כפתורים
function buttons(user) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`user_${user.id}`)
      .setLabel("👤 משתמש")
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId(`time_${Date.now()}`)
      .setLabel("🕒 זמן")
      .setStyle(ButtonStyle.Secondary)
  );
}

// ⏱️ זמן
function getTime() {
  return `<t:${Math.floor(Date.now() / 1000)}:F>`;
}

// 🟢 כניסה
client.on("guildMemberAdd", member => {
  const ch = member.guild.channels.cache.get(logs.joinLeave);
  if (!ch) return;

  const embed = new EmbedBuilder()
    .setColor("Green")
    .setTitle("📥 כניסה לשרת")
    .setDescription(`${member} נכנס לשרת`)
    .addFields({ name: "🕒 זמן", value: getTime() })
    .setThumbnail(member.user.displayAvatarURL());

  ch.send({ embeds: [embed], components: [buttons(member.user)] });
});

// 🔴 יציאה
client.on("guildMemberRemove", member => {
  const ch = member.guild.channels.cache.get(logs.joinLeave);
  if (!ch) return;

  const embed = new EmbedBuilder()
    .setColor("Red")
    .setTitle("📤 יציאה מהשרת")
    .setDescription(`${member.user.tag} יצא`)
    .addFields({ name: "🕒 זמן", value: getTime() });

  ch.send({ embeds: [embed], components: [buttons(member.user)] });
});

// 📝 מחיקת הודעה
client.on("messageDelete", message => {
  if (!message.guild || message.author?.bot) return;

  const ch = message.guild.channels.cache.get(logs.message);
  if (!ch) return;

  const embed = new EmbedBuilder()
    .setColor("Orange")
    .setTitle("🗑️ הודעה נמחקה")
    .setDescription(`**${message.author.tag}**\n${message.content || "אין תוכן"}`)
    .addFields({ name: "🕒 זמן", value: getTime() });

  ch.send({ embeds: [embed], components: [buttons(message.author)] });
});

// 🎭 שינוי רולים
client.on("guildMemberUpdate", (oldMember, newMember) => {
  // רול לוג
  const roleCh = newMember.guild.channels.cache.get(logs.role);
  if (roleCh) {
    const oldRoles = oldMember.roles.cache;
    const newRoles = newMember.roles.cache;

    const added = newRoles.filter(r => !oldRoles.has(r.id));
    const removed = oldRoles.filter(r => !newRoles.has(r.id));

    if (added.size > 0 || removed.size > 0) {
      const embed = new EmbedBuilder()
        .setColor("Blue")
        .setTitle("🎭 שינוי רולים")
        .setDescription(`${newMember}`)
        .addFields(
          { name: "➕ נוספו", value: added.map(r => r.name).join(", ") || "אין", inline: true },
          { name: "➖ הוסרו", value: removed.map(r => r.name).join(", ") || "אין", inline: true },
          { name: "🕒 זמן", value: getTime() }
        );

      roleCh.send({ embeds: [embed], components: [buttons(newMember.user)] });
    }
  }

  // member logs – שינוי שם משתמש
  const memberCh = newMember.guild.channels.cache.get(logs.member);
  if (memberCh && oldMember.user.username !== newMember.user.username) {
    const embed = new EmbedBuilder()
      .setColor("Yellow")
      .setTitle("✏️ שינוי שם משתמש")
      .setDescription(`${newMember}`)
      .addFields(
        { name: "👤 ישן", value: oldMember.user.username, inline: true },
        { name: "👤 חדש", value: newMember.user.username, inline: true },
        { name: "🕒 זמן", value: getTime() }
      );
    memberCh.send({ embeds: [embed], components: [buttons(newMember.user)] });
  }
});

// 🔊 Voice logs
client.on("voiceStateUpdate", (oldState, newState) => {
  const ch = newState.guild.channels.cache.get(logs.voice);
  if (!ch) return;

  let action = "";

  if (!oldState.channel && newState.channel) {
    action = `🔊 נכנס ל־${newState.channel}`;
  } else if (oldState.channel && !newState.channel) {
    action = `🔇 יצא מ־${oldState.channel}`;
  } else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
    action = `🔁 עבר מ־${oldState.channel} ל־${newState.channel}`;
  } else {
    return;
  }

  const embed = new EmbedBuilder()
    .setColor("Purple")
    .setTitle("🎤 Voice Update")
    .setDescription(`${newState.member}\n${action}`)
    .addFields({ name: "🕒 זמן", value: getTime() });

  ch.send({ embeds: [embed], components: [buttons(newState.member.user)] });
});

// 🔗 Invite log
client.on("inviteCreate", invite => {
  const ch = invite.guild.channels.cache.get(logs.invite);
  if (!ch) return;

  const embed = new EmbedBuilder()
    .setColor("Teal")
    .setTitle("🔗 קישור חדש")
    .setDescription(`קישור חדש נוצר: ${invite.url}`)
    .addFields(
      { name: "יוצר הקישור", value: `${invite.inviter}`, inline: true },
      { name: "🕒 זמן", value: getTime() }
    );

  ch.send({ embeds: [embed] });
});

// ⚙️ Automation logs (דוגמה על יצירת רולים)
client.on("roleCreate", role => {
  const ch = role.guild.channels.cache.get(logs.automation);
  if (!ch) return;

  const embed = new EmbedBuilder()
    .setColor("DarkOrange")
    .setTitle("⚙️ יצירת רול אוטומטית")
    .setDescription(`רול נוצר: ${role.name}`)
    .addFields({ name: "🕒 זמן", value: getTime() });

  ch.send({ embeds: [embed] });
});

// 🛡️ Security logs – ban, kick, מחיקת ערוץ
client.on("guildBanAdd", async (guild, user) => {
  const ch = guild.channels.cache.get(logs.security);
  if (!ch) return;

  const audit = await guild.fetchAuditLogs({ limit: 1, type: 22 });
  const entry = audit.entries.first();

  const embed = new EmbedBuilder()
    .setColor("Red")
    .setTitle("🚨 משתמש בוצע לו BAN")
    .setDescription(`**${user.tag}**`)
    .addFields(
      { name: "בוצע ע״י", value: `${entry.executor.tag}`, inline: true },
      { name: "🕒 זמן", value: getTime() }
    );

  ch.send({ embeds: [embed], components: [buttons(entry.executor)] });
});

client.on("channelDelete", async channel => {
  const ch = channel.guild.channels.cache.get(logs.security);
  if (!ch) return;

  const audit = await channel.guild.fetchAuditLogs({ limit: 1, type: 12 });
  const entry = audit.entries.first();

  const embed = new EmbedBuilder()
    .setColor("Red")
    .setTitle("🗑️ ערוץ נמחק")
    .setDescription(`**${channel.name}** נמחק`)
    .addFields(
      { name: "בוצע ע״י", value: `${entry.executor.tag}`, inline: true },
      { name: "🕒 זמן", value: getTime() }
    );

  ch.send({ embeds: [embed], components: [buttons(entry.executor)] });
});

// 🔘 תגובה לכפתורים
client.on("interactionCreate", async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId.startsWith("user_")) {
    const id = interaction.customId.split("_")[1];
    return interaction.reply({ content: `🆔 ID: ${id}`, ephemeral: true });
  }

  if (interaction.customId.startsWith("time_")) {
    return interaction.reply({ content: `🕒 ${getTime()}`, ephemeral: true });
  }
});

client.login(process.env.TOKEN);