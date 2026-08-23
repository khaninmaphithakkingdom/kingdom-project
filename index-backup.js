require("dotenv").config();

const fs = require("fs");

const {
  Client,
  GatewayIntentBits,
  Events,
  ChannelType,
  PermissionFlagsBits,
  MessageFlags,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  AttachmentBuilder,
} = require("discord.js");

const SERVER_ID = "1534355217057841212";
const ADMIN_ROLE_ID = "1534361127092359168";
const STAFF_ROLE_ID = "1535202647064191076";
const PANEL_CHANNEL_ID = "1534381198552469746";
const LOG_CHANNEL_ID = "1534393847520559297";

const COUNTER_FILE = "./ticket-counter.json";
const GOLD = 0xc8a45d;

function nextTicketNumber() {
  let data = { lastTicket: -1 };

  if (fs.existsSync(COUNTER_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(COUNTER_FILE, "utf8"));
    } catch {
      data = { lastTicket: -1 };
    }
  }

  data.lastTicket += 1;
  fs.writeFileSync(COUNTER_FILE, JSON.stringify(data, null, 2));

  return String(data.lastTicket).padStart(4, "0");
}

function question(id, label, placeholder, style = TextInputStyle.Short) {
  return { id, label, placeholder, style };
}

const ticketTypes = {
  report_staff: {
    label: "ร้องเรียนทีมงาน • Report Staff",
    menuLabel: "ร้องเรียนทีมงาน | Report Staff",
    description: "ร้องเรียนทีมงานหรือแอดมิน",
    emoji: "🚨",
    category: "🚨・REPORT STAFF",
    color: 0xb83232,
    questions: [
      question(
        "steam",
        "Steam ID64 ของคุณ • Your Steam ID64",
        "กรอก Steam ID64 จำนวน 17 หลัก"
      ),
      question(
        "ingame",
        "ชื่อในเกม • In-game name",
        "กรอกชื่อที่คุณใช้ภายในเกม"
      ),
      question(
        "staff_name",
        "ชื่อทีมงาน • Staff member",
        "ชื่อทีมงานหรือแอดมินที่ต้องการร้องเรียน"
      ),
      question(
        "reason",
        "เหตุผล • Reason for report",
        "อธิบายเหตุการณ์โดยละเอียด",
        TextInputStyle.Paragraph
      ),
      question(
        "evidence",
        "มีหลักฐานไหม • Evidence?",
        "มี / ไม่มี — Yes / No"
      ),
    ],
  },

  support: {
    label: "ช่วยเหลือในเกม • In-Game Support",
    menuLabel: "ช่วยเหลือในเกม | In-Game Support",
    description: "ขอความช่วยเหลือเกี่ยวกับปัญหาในเกม",
    emoji: "🛠️",
    category: "🛠️・IN-GAME SUPPORT",
    color: 0x4b8ec9,
    questions: [
      question(
        "steam",
        "Steam ID64 ของคุณ • Your Steam ID64",
        "กรอก Steam ID64 จำนวน 17 หลัก"
      ),
      question(
        "ingame",
        "ชื่อในเกม • In-game name",
        "กรอกชื่อที่คุณใช้ภายในเกม"
      ),
      question(
        "dinosaur",
        "ไดโนเสาร์ • Dinosaur",
        "เช่น Stegosaurus หรือ Allosaurus"
      ),
      question(
        "problem",
        "ปัญหาที่พบ • Describe the issue",
        "อธิบายปัญหาโดยละเอียด",
        TextInputStyle.Paragraph
      ),
      question(
        "evidence",
        "มีหลักฐานไหม • Evidence?",
        "มี / ไม่มี — Yes / No"
      ),
    ],
  },

  report_player: {
    label: "รายงานผู้เล่น • Report a Player",
    menuLabel: "รายงานผู้เล่น | Report a Player",
    description: "รายงานผู้เล่นที่อาจทำผิดกฎเซิร์ฟเวอร์",
    emoji: "⚔️",
    category: "⚔️・REPORT A PLAYER",
    color: 0xd8782f,
    questions: [
      question(
        "steam",
        "Steam ID64 ของคุณ • Your Steam ID64",
        "กรอก Steam ID64 จำนวน 17 หลัก"
      ),
      question(
        "ingame",
        "ชื่อในเกม • In-game name",
        "กรอกชื่อที่คุณใช้ภายในเกม"
      ),
      question(
        "reported_player",
        "ผู้เล่นที่รายงาน • Reported player",
        "ชื่อในเกมหรือ Steam ID64 ของผู้เล่น"
      ),
      question(
        "violation",
        "กฎที่ทำผิด • Rule violation",
        "ระบุกฎและอธิบายเหตุการณ์",
        TextInputStyle.Paragraph
      ),
      question(
        "evidence",
        "หลักฐาน F2 • F2/video evidence",
        "มี / ไม่มี — Yes / No"
      ),
    ],
  },

  other: {
    label: "เรื่องอื่น ๆ • Other Enquiries",
    menuLabel: "เรื่องอื่น ๆ | Other Enquiries",
    description: "ติดต่อทีมงานเกี่ยวกับเรื่องอื่น ๆ",
    emoji: "📝",
    category: "📝・OTHER ENQUIRIES",
    color: 0x8d7db5,
    questions: [
      question(
        "steam",
        "Steam ID64 ของคุณ • Your Steam ID64",
        "กรอก Steam ID64 จำนวน 17 หลัก"
      ),
      question(
        "ingame",
        "ชื่อในเกม • In-game name",
        "กรอกชื่อที่คุณใช้ภายในเกม"
      ),
      question(
        "subject",
        "หัวข้อ • Subject",
        "ระบุหัวข้อที่ต้องการติดต่อ"
      ),
      question(
        "details",
        "รายละเอียด • Details",
        "อธิบายรายละเอียดเพิ่มเติม",
        TextInputStyle.Paragraph
      ),
    ],
  },
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, async () => {
  console.log(`✅ Bot is online: ${client.user.tag}`);

  const guild = await client.guilds.fetch(SERVER_ID);

  const commands = [
    new SlashCommandBuilder()
      .setName("ticket-panel")
      .setDescription("ส่งหน้าเปิด Ticket • Send the ticket panel")
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  ];

  await guild.commands.set(commands.map((command) => command.toJSON()));
  console.log("✅ /ticket-panel command is ready");
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (
      interaction.isChatInputCommand() &&
      interaction.commandName === "ticket-panel"
    ) {
      const panelChannel =
        await interaction.guild.channels.fetch(PANEL_CHANNEL_ID);

      const panelEmbed = new EmbedBuilder()
        .setColor(GOLD)
        .setAuthor({
          name: "[TH] Kingdoms Isle",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTitle("👑 KINGDOMS ISLE • SUPPORT CENTER")
        .setDescription(
          [
            "ยินดีต้อนรับสู่ศูนย์ช่วยเหลือของ **Kingdoms Isle**",
            "Welcome to the official **Kingdoms Isle Support Center**.",
            "",
            "> กรุณาเลือกประเภท Ticket ที่ตรงกับปัญหาของคุณ",
            "> Please select the category that best matches your enquiry.",
            "",
            "ห้องส่วนตัวจะถูกสร้างขึ้นสำหรับคุณและทีมงาน",
            "A private channel will be created for you and our staff team.",
          ].join("\n")
        )
        .addFields(
          {
            name: "🚨 ร้องเรียนทีมงาน • REPORT STAFF",
            value:
              "ร้องเรียนพฤติกรรมของทีมงานหรือแอดมิน\nReport a staff member or administrator.",
          },
          {
            name: "🛠️ ช่วยเหลือในเกม • IN-GAME SUPPORT",
            value:
              "ขอความช่วยเหลือเกี่ยวกับบั๊ก ไดโนเสาร์ หรือปัญหาในเกม\nRequest help with bugs, dinosaurs or gameplay issues.",
          },
          {
            name: "⚔️ รายงานผู้เล่น • REPORT A PLAYER",
            value:
              "รายงานผู้เล่นที่อาจฝ่าฝืนกฎของเซิร์ฟเวอร์\nReport a player who may have violated server rules.",
          },
          {
            name: "📝 เรื่องอื่น ๆ • OTHER ENQUIRIES",
            value:
              "ติดต่อทีมงานเกี่ยวกับเรื่องอื่น ๆ\nContact the team regarding another matter.",
          }
        )
        .setThumbnail(client.user.displayAvatarURL({ size: 512 }))
        .setFooter({
          text: "Kingdoms Isle • Support & Ticket Services",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      const menu = new StringSelectMenuBuilder()
        .setCustomId("ticket_type_menu")
        .setPlaceholder("🎫 เลือกประเภท Ticket • Select a category")
        .addOptions(
          Object.entries(ticketTypes).map(([value, type]) => ({
            label: type.menuLabel,
            description: type.description,
            value,
            emoji: type.emoji,
          }))
        );

      await panelChannel.send({
        embeds: [panelEmbed],
        components: [new ActionRowBuilder().addComponents(menu)],
      });

      return interaction.reply({
        content: `✅ ส่งหน้า Ticket แล้ว • Ticket panel sent to ${panelChannel}`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (
      interaction.isStringSelectMenu() &&
      interaction.customId === "ticket_type_menu"
    ) {
      const typeKey = interaction.values[0];
      const type = ticketTypes[typeKey];

      const existing = interaction.guild.channels.cache.find(
        (channel) =>
          channel.type === ChannelType.GuildText &&
          channel.topic?.startsWith(
            `ticket-owner:${interaction.user.id}`
          )
      );

      if (existing) {
        return interaction.reply({
          content:
            `❌ คุณมี Ticket เปิดอยู่แล้ว • ` +
            `You already have an open ticket: ${existing}`,
          flags: MessageFlags.Ephemeral,
        });
      }

      const modal = new ModalBuilder()
        .setCustomId(`ticket_modal_${typeKey}`)
        .setTitle(`${type.emoji} ${type.label}`);

      const rows = type.questions.map((item) => {
        const input = new TextInputBuilder()
          .setCustomId(item.id)
          .setLabel(item.label)
          .setPlaceholder(item.placeholder)
          .setStyle(item.style)
          .setRequired(true)
          .setMaxLength(
            item.style === TextInputStyle.Paragraph ? 1000 : 100
          );

        return new ActionRowBuilder().addComponents(input);
      });

      modal.addComponents(...rows);
      return interaction.showModal(modal);
    }

    if (
      interaction.isModalSubmit() &&
      interaction.customId.startsWith("ticket_modal_")
    ) {
      const typeKey = interaction.customId.replace(
        "ticket_modal_",
        ""
      );
      const type = ticketTypes[typeKey];

      await interaction.deferReply({
        flags: MessageFlags.Ephemeral,
      });

      const existing = interaction.guild.channels.cache.find(
        (channel) =>
          channel.type === ChannelType.GuildText &&
          channel.topic?.startsWith(
            `ticket-owner:${interaction.user.id}`
          )
      );

      if (existing) {
        return interaction.editReply(
          `❌ คุณมี Ticket เปิดอยู่แล้ว • ` +
          `You already have an open ticket: ${existing}`
        );
      }

      let category = interaction.guild.channels.cache.find(
        (channel) =>
          channel.type === ChannelType.GuildCategory &&
          channel.name === type.category
      );

      if (!category) {
        category = await interaction.guild.channels.create({
          name: type.category,
          type: ChannelType.GuildCategory,
        });
      }

      const ticketNumber = nextTicketNumber();

      const ticketChannel =
        await interaction.guild.channels.create({
          name: `ticket-${ticketNumber}`,
          type: ChannelType.GuildText,
          parent: category.id,
          topic:
            `ticket-owner:${interaction.user.id}` +
            ` | number:${ticketNumber} | type:${typeKey}`,
          permissionOverwrites: [
            {
              id: interaction.guild.roles.everyone.id,
              deny: [PermissionFlagsBits.ViewChannel],
            },
            {
              id: interaction.user.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.AttachFiles,
              ],
            },
            {
              id: ADMIN_ROLE_ID,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.ManageMessages,
              ],
            },
            {
              id: STAFF_ROLE_ID,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.ManageMessages,
              ],
            },
            {
              id: client.user.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.ManageChannels,
              ],
            },
          ],
        });

      const answers = type.questions.map((item) => ({
        name: `▸ ${item.label}`,
        value:
          interaction.fields
            .getTextInputValue(item.id)
            .slice(0, 1024) || "ไม่ได้ระบุ • Not provided",
      }));

      const ticketEmbed = new EmbedBuilder()
        .setColor(type.color)
        .setAuthor({
          name: "Kingdoms Isle • Ticket Services",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTitle(`${type.emoji} ${type.label.toUpperCase()}`)
        .setDescription(
          [
            `ยินดีต้อนรับ ${interaction.user} ห้อง Ticket ของคุณถูกสร้างแล้ว`,
            `Welcome ${interaction.user}. Your ticket has been created.`,
            "",
            "> ทีมงานจะเข้ามาตอบกลับโดยเร็วที่สุด",
            "> A member of our team will respond as soon as possible.",
            "",
            "กรุณาส่งรูปภาพหรือวิดีโอหลักฐานเพิ่มเติมด้านล่าง",
            "Please upload any relevant evidence below.",
          ].join("\n")
        )
        .addFields(answers)
        .setThumbnail(
          interaction.user.displayAvatarURL({ size: 256 })
        )
        .setFooter({
          text:
            `Ticket #${ticketNumber} • ` +
            "กรุณาอย่าแท็กทีมงานซ้ำ • Please do not ping repeatedly",
        })
        .setTimestamp();

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("claim_ticket")
          .setLabel("รับเคส • Claim")
          .setEmoji("🙋")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("close_ticket")
          .setLabel("ปิด Ticket • Close")
          .setEmoji("🔒")
          .setStyle(ButtonStyle.Danger)
      );

      await ticketChannel.send({
        content:
          `${interaction.user}  •  ` +
          `<@&${ADMIN_ROLE_ID}> <@&${STAFF_ROLE_ID}>`,
        embeds: [ticketEmbed],
        components: [buttons],
      });

      return interaction.editReply(
        `✅ สร้าง Ticket แล้ว • Ticket created: ${ticketChannel}`
      );
    }

    if (
      interaction.isButton() &&
      interaction.customId === "claim_ticket"
    ) {
      await interaction.reply({
        content:
          `### 🙋 รับเคสแล้ว • TICKET CLAIMED\n` +
          `${interaction.user} กำลังดูแล Ticket นี้`,
      });

      return interaction.message.edit({
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId("claim_ticket")
              .setLabel(`รับโดย ${interaction.user.username}`)
              .setEmoji("✅")
              .setStyle(ButtonStyle.Success)
              .setDisabled(true),
            new ButtonBuilder()
              .setCustomId("close_ticket")
              .setLabel("ปิด Ticket • Close")
              .setEmoji("🔒")
              .setStyle(ButtonStyle.Danger)
          ),
        ],
      });
    }

    if (
      interaction.isButton() &&
      interaction.customId === "close_ticket"
    ) {
      await interaction.deferReply();

      const messages = await interaction.channel.messages.fetch({
        limit: 100,
      });

      const transcript = [...messages.values()]
        .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
        .map((message) => {
          const time = new Date(
            message.createdTimestamp
          ).toLocaleString("en-GB");

          const files = [...message.attachments.values()]
            .map((file) => file.url)
            .join(" ");

          return (
            `[${time}] ${message.author.tag}: ` +
            `${message.content || "[Embed/Bot message]"} ${files}`
          );
        })
        .join("\n");

      const transcriptFile = new AttachmentBuilder(
        Buffer.from(transcript || "No messages recorded.", "utf8"),
        {
          name: `${interaction.channel.name}-transcript.txt`,
        }
      );

      const logChannel =
        await interaction.guild.channels.fetch(LOG_CHANNEL_ID);

      const logEmbed = new EmbedBuilder()
        .setColor(0xb83232)
        .setAuthor({
          name: "Kingdoms Isle • Ticket Logs",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTitle("🔒 ปิด TICKET แล้ว • TICKET CLOSED")
        .addFields(
          {
            name: "Ticket",
            value: `\`${interaction.channel.name}\``,
            inline: true,
          },
          {
            name: "ปิดโดย • Closed by",
            value: `${interaction.user}`,
            inline: true,
          },
          {
            name: "Transcript",
            value:
              "แนบประวัติ 100 ข้อความล่าสุดไว้ด้านล่าง\n" +
              "The latest 100 messages are attached below.",
          }
        )
        .setFooter({
          text: "Kingdoms Isle • Confidential Staff Record",
        })
        .setTimestamp();

      await logChannel.send({
        embeds: [logEmbed],
        files: [transcriptFile],
      });

      await interaction.editReply(
        "🔒 ปิด Ticket แล้ว ห้องจะถูกลบใน 5 วินาที\n" +
        "Ticket closed. This channel will be deleted in 5 seconds."
      );

      setTimeout(() => {
        interaction.channel.delete().catch(console.error);
      }, 5000);
    }
  } catch (error) {
    console.error("❌ Ticket system error:", error);

    const errorMessage =
      "❌ ระบบเกิดข้อผิดพลาด • Something went wrong.";

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(errorMessage).catch(() => {});
    } else {
      await interaction
        .reply({
          content: errorMessage,
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  }
});

client.login(process.env.DISCORD_TOKEN);