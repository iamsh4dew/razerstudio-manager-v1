const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'parceria',
    description: 'Gerenciar sistema de parcerias',
    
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
            .setTitle('__Gerenciador de Parcerias__')
            .setDescription(
                `> **Configure o sistema de parcerias**\n` +
                `> Escolha uma das opções abaixo para gerenciar.\n\n` +
                `-# Configure a categoria e o cargo antes de adicionar parceiros.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Sistema de Parcerias`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`parceria_adicionar_${message.author.id}`)
                    .setLabel('Adicionar Parceiro')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`parceria_categoria_${message.author.id}`)
                    .setLabel('Definir Categoria')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`parceria_cargo_${message.author.id}`)
                    .setLabel('Definir Cargo')
                    .setStyle(ButtonStyle.Secondary)
            );

        await message.channel.send({ embeds: [embed], components: [buttons] });
        message.delete().catch(() => {});
    }
};

