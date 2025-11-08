const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'embed',
    description: 'Criar embed personalizado',
    
    async execute(message, args) {
        if (!message.member.roles.cache.has(config.cargoAdmin)) {
            const embed = new EmbedBuilder()
                .setColor('#5d5d5d')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setDescription('Você não tem permissão para usar este comando.')
                .setFooter({ 
                    text: `${STORE_NAME}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }

        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Construtor de Embed__')
            .setDescription(
                `> **Crie seu anúncio personalizado**\n` +
                `> Clique nos botões abaixo para configurar cada parte da embed.\n\n` +
                `-# Configure todos os campos desejados antes de enviar.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Construtor de Anúncios`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const buttons1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`embed_titulo_${message.author.id}`)
                    .setLabel('Título')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`embed_descricao_${message.author.id}`)
                    .setLabel('Descrição')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`embed_cor_${message.author.id}`)
                    .setLabel('Cor')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`embed_author_${message.author.id}`)
                    .setLabel('Author')
                    .setStyle(ButtonStyle.Secondary)
            );

        const buttons2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`embed_footer_${message.author.id}`)
                    .setLabel('Footer')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`embed_thumbnail_${message.author.id}`)
                    .setLabel('Thumbnail')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`embed_banner_${message.author.id}`)
                    .setLabel('Banner')
                    .setStyle(ButtonStyle.Secondary)
            );

        const buttons3 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`embed_preview_${message.author.id}`)
                    .setLabel('Visualizar')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId(`embed_enviar_${message.author.id}`)
                    .setLabel('Enviar')
                    .setStyle(ButtonStyle.Success)
            );

        await message.channel.send({ embeds: [embed], components: [buttons1, buttons2, buttons3] });
        message.delete().catch(() => {});
    }
};

