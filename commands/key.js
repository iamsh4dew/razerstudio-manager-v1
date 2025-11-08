const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const fs = require('fs');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'key',
    description: 'Ativar licença do bot',
    
    async execute(message, args) {
        if (!message.member.permissions.has('Administrator')) {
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

        if (args.length === 0) {
            return message.reply('Uso correto: `.key <sua_chave>`\nExemplo: `.key ABC123XYZ`');
        }

        const keyInserida = args[0];
        const keyCorreta = config.licenseKey;

        if (!keyCorreta) {
            return message.reply('❌ Nenhuma chave configurada no config.json. Configure primeiro!');
        }

        let licenseData = {};
        if (fs.existsSync('./license.json')) {
            licenseData = JSON.parse(fs.readFileSync('./license.json', 'utf8'));
        }

        if (licenseData[message.guild.id]?.ativa) {
            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Licença Já Ativa__')
                .setDescription(
                    `> **Status**\n` +
                    `> ✅ Licença ativa\n\n` +
                    `> **Ativada em**\n` +
                    `> <t:${Math.floor(licenseData[message.guild.id].dataAtivacao / 1000)}:F>\n\n` +
                    `> **Ativada por**\n` +
                    `> ${licenseData[message.guild.id].ativadoPor}`
                )
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Sistema de Licenças`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }

        if (keyInserida !== keyCorreta) {
            const embed = new EmbedBuilder()
                .setColor('#5d5d5d')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Chave Inválida__')
                .setDescription(
                    `> **Erro**\n` +
                    `> A chave inserida está incorreta.\n\n` +
                    `-# Entre em contato com o suporte para obter uma chave válida.`
                )
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Sistema de Licenças`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await message.reply({ embeds: [embed] });
            message.delete().catch(() => {});
            return;
        }

        licenseData[message.guild.id] = {
            ativa: true,
            dataAtivacao: Date.now(),
            ativadoPor: message.author.tag,
            guildName: message.guild.name
        };

        fs.writeFileSync('./license.json', JSON.stringify(licenseData, null, 2));

        const successEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Licença Ativada com Sucesso!__')
            .setDescription(
                `> **Status**\n` +
                `> ✅ Licença ativa\n\n` +
                `> **Servidor**\n` +
                `> ${message.guild.name}\n\n` +
                `> **Ativada por**\n` +
                `> ${message.author}\n\n` +
                `Todos os comandos estão liberados!`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Sistema de Licenças`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await message.reply({ embeds: [successEmbed] });
        message.delete().catch(() => {});
    }
};

