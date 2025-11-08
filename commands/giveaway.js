const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'giveaway',
    description: 'Sistema de sorteios',
    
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
            .setTitle('__Criar Sorteio__')
            .setDescription(
                `> **Configure seu sorteio**\n` +
                `> Clique no botão abaixo para começar.\n\n` +
                `-# Preencha todas as informações necessárias.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Sistema de Sorteios`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const button = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`giveaway_setup_${message.author.id}`)
                    .setLabel('Configurar Sorteio')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🎁')
            );

        await message.channel.send({ embeds: [embed], components: [button] });
        message.delete().catch(() => {});
    }
};

