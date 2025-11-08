const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'servericon',
    description: 'Mostra informações do servidor',
    
    async execute(message, args) {
        const guild = message.guild;

        
        const owner = await guild.fetchOwner();

       
        const banner = guild.bannerURL({ size: 1024 });

       
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${guild.name}`,
                iconURL: guild.iconURL({ dynamic: true })
            })
            .setTitle('Informações do Servidor')
            .setDescription(
                `> **Nome**\n` +
                `> ${guild.name}\n\n` +
                `> **Dono**\n` +
                `> ${owner.user.tag} (\`${owner.id}\`)\n\n` +
                `> **Criado em**\n` +
                `> <t:${Math.floor(guild.createdTimestamp / 1000)}:F>\n` +
                `> <t:${Math.floor(guild.createdTimestamp / 1000)}:R>\n\n` +
                `> **Membros**\n` +
                `> ${guild.memberCount} membros\n\n` +
                `> **ID do Servidor**\n` +
                `> \`${guild.id}\``
            )
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

      
        if (banner) {
            embed.setImage(banner);
        }

        message.reply({ embeds: [embed] });
    }
};

