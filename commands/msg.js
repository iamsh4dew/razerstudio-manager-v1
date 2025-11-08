const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'msg',
    description: 'Enviar mensagem como o bot',
    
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

        if (args.length < 2) {
            return message.reply('Uso correto: `.msg <ID do canal> <mensagem>`\nExemplo: `.msg 123456789 Olá pessoal!`');
        }

        const canalId = args[0];
        const mensagem = args.slice(1).join(' ');

        const canal = message.guild.channels.cache.get(canalId);

        if (!canal) {
            return message.reply('❌ Canal não encontrado. Verifique o ID.');
        }

        if (!canal.isTextBased()) {
            return message.reply('❌ Este canal não é um canal de texto.');
        }

        try {
            await canal.send(mensagem);

            const successEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Mensagem Enviada__')
                .setDescription(
                    `> **Canal**\n` +
                    `> ${canal}\n\n` +
                    `> **Mensagem**\n` +
                    `> ${mensagem}\n\n` +
                    `A mensagem foi enviada com sucesso.`
                )
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            message.reply({ embeds: [successEmbed] });
            message.delete().catch(() => {});

        } catch (error) {
            console.error(error);
            message.reply('❌ Erro ao enviar mensagem. Verifique se tenho permissão nesse canal.');
        }
    }
};

