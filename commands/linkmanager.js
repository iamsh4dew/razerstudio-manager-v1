const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const fs = require('fs');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'linkmanager',
    description: 'Gerenciar sistema anti-link',
    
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

        let linkData = {};
        if (fs.existsSync('./antilink.json')) {
            linkData = JSON.parse(fs.readFileSync('./antilink.json', 'utf8'));
        }

        const configServer = linkData[message.guild.id];
        const statusAtual = configServer?.ativo ? '🟢 Ativo' : '🔴 Desativado';
        const cargoAtual = configServer?.cargo ? `<@&${configServer.cargo}>` : 'Nenhum configurado';

        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Gerenciador Anti-Link__')
            .setDescription(
                `> **Configure o sistema de proteção contra links**\n` +
                `> Usuários sem permissão não poderão enviar links.\n\n` +
                `**Status Atual:** ${statusAtual}\n` +
                `**Cargo Permitido:** ${cargoAtual}`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Anti-Link System`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`antilink_ativar_${message.author.id}`)
                    .setLabel('Ativar Sistema')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`antilink_desativar_${message.author.id}`)
                    .setLabel('Desativar Sistema')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId(`antilink_cargo_${message.author.id}`)
                    .setLabel('Definir Cargo')
                    .setStyle(ButtonStyle.Secondary)
            );

        await message.channel.send({ embeds: [embed], components: [buttons] });
        message.delete().catch(() => {});
    }
};

