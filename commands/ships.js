const { EmbedBuilder } = require('discord.js');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'ships',
    description: 'Medidor de amor entre duas pessoas',
    
    async execute(message, args) {
        const mentions = Array.from(message.mentions.users.values());
        const user1 = mentions[0];
        const user2 = mentions[1];

        if (!user1 || !user2) {
            return message.reply('Uso correto: `.ships @user1 @user2`\nExemplo: `.ships @João @Maria`');
        }

        if (user1.id === user2.id) {
            return message.reply('❌ Você não pode shippar alguém com ele mesmo!');
        }

        const shipName = user1.username.slice(0, Math.ceil(user1.username.length / 2)) + 
                        user2.username.slice(Math.floor(user2.username.length / 2));

        const compatibilidade = Math.floor(Math.random() * 101);

        let barraCheia = '█';
        let barraVazia = '░';
        let barra = barraCheia.repeat(Math.floor(compatibilidade / 10)) + 
                    barraVazia.repeat(10 - Math.floor(compatibilidade / 10));

        let emoji = '';
        let mensagem = '';
        let cor = '';

        if (compatibilidade <= 20) {
            emoji = '💔';
            mensagem = 'Melhor nem tentar...';
            cor = '#5d5d5d';
        } else if (compatibilidade <= 40) {
            emoji = '😐';
            mensagem = 'Talvez como amigos?';
            cor = '#95a5a6';
        } else if (compatibilidade <= 60) {
            emoji = '😊';
            mensagem = 'Tem chances!';
            cor = '#f39c12';
        } else if (compatibilidade <= 80) {
            emoji = '💕';
            mensagem = 'Combinação perfeita!';
            cor = '#e91e63';
        } else {
            emoji = '💖';
            mensagem = 'Casamento à vista!';
            cor = '#ff1744';
        }

        const embed = new EmbedBuilder()
            .setColor(cor)
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle(`__${emoji} Medidor de Amor ${emoji}__`)
            .setDescription(
                `> **${user1.username}** ${emoji} **${user2.username}**\n\n` +
                `> **Nome do Ship**\n` +
                `> ${shipName}\n\n` +
                `> **Compatibilidade**\n` +
                `> ${barra} **${compatibilidade}%**\n\n` +
                `**${mensagem}**`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await message.channel.send({ embeds: [embed] });
        message.delete().catch(() => {});
    }
};

