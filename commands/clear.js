const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'clear',
    description: 'Limpa mensagens do canal',
    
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

            return message.reply({ embeds: [embed], ephemeral: true });
        }

        // Verifica se bot tem permissão
        if (!message.guild.members.me.permissions.has('ManageMessages')) {
            return message.reply('Eu não tenho permissão para deletar mensagens.');
        }

        // Pega quantidade
        const amount = parseInt(args[0]);

        if (!amount) {
            return message.reply('Especifique a quantidade de mensagens para deletar.');
        }

        if (isNaN(amount) || amount < 1 || amount > 100) {
            return message.reply('Forneça um número válido entre 1 e 100.');
        }

        try {
            // Deleta as mensagens
            const deleted = await message.channel.bulkDelete(amount + 1, true);

            // Embed de confirmação
            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setDescription(
                    `**${deleted.size - 1}** mensagens foram deletadas com sucesso.`
                )
                .setFooter({ 
                    text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            // Envia confirmação e deleta depois de 5 segundos
            const confirmMsg = await message.channel.send({ embeds: [embed] });
            setTimeout(() => confirmMsg.delete().catch(() => {}), 5000);

        } catch (error) {
            console.error(error);
            message.reply('Ocorreu um erro ao deletar as mensagens. Elas podem ter mais de 14 dias.');
        }
    }
};

