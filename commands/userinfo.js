const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'userinfo',
    description: 'Mostra informações de um usuário',
    
    async execute(message, args) {
       
        let user;
        let member;

        if (message.mentions.users.first()) {
            user = message.mentions.users.first();
            member = message.mentions.members.first();
        } else {
            user = message.author;
            member = message.member;
        }

       
        const roles = member.roles.cache
            .filter(role => role.name !== '@everyone')
            .map(role => role)
            .sort((a, b) => b.position - a.position)
            .slice(0, 10); 

        const rolesText = roles.length > 0 
            ? roles.map(r => r.toString()).join(', ') 
            : 'Nenhum cargo';

      
        const statusMap = {
            'online': 'Online',
            'idle': 'Ausente',
            'dnd': 'Não Perturbe',
            'offline': 'Offline'
        };
        const status = statusMap[member.presence?.status || 'offline'];

        
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('Informações do Usuário')
            .setDescription(
                `> **Usuário**\n` +
                `> ${user.tag} (${user})\n\n` +
                `> **ID**\n` +
                `> \`${user.id}\`\n\n` +
                `> **Status**\n` +
                `> ${status}\n\n` +
                `> **Apelido no Servidor**\n` +
                `> ${member.nickname || 'Nenhum'}\n\n` +
                `> **Conta Criada**\n` +
                `> <t:${Math.floor(user.createdTimestamp / 1000)}:F>\n` +
                `> <t:${Math.floor(user.createdTimestamp / 1000)}:R>\n\n` +
                `> **Entrou no Servidor**\n` +
                `> <t:${Math.floor(member.joinedTimestamp / 1000)}:F>\n` +
                `> <t:${Math.floor(member.joinedTimestamp / 1000)}:R>\n\n` +
                `> **Cargos (${roles.length})**\n` +
                `> ${rolesText}`
            )
            .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        
        const userFetch = await user.fetch();
        if (userFetch.banner) {
            embed.setImage(userFetch.bannerURL({ size: 1024 }));
        }

        message.reply({ embeds: [embed] });
    }
};

