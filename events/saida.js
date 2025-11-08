const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member, client) {
        const canalSaida = client.channels.cache.get(config.canalSaida);
        if (!canalSaida) return;

        const embed = new EmbedBuilder()
            .setColor('#5d5d5d')
            .setAuthor({ 
                name: `${member.guild.name}`,
                iconURL: member.guild.iconURL({ dynamic: true })
            })
            .setDescription(
                `**${member.user.tag}** saiu do servidor.\n\n` +
                `Esperamos que tenha tido uma boa experiência na Razer Studio.`
            )
            .setThumbnail(member.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `Razer Studio • ${member.guild.memberCount} membros`,
                iconURL: member.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        canalSaida.send({ embeds: [embed] });
    }
};

