const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');

module.exports = {
    name: 'guildMemberAdd',
    async execute(member, client) {
       
        try {
            if (config.autoRole) {
                const role = member.guild.roles.cache.get(config.autoRole);
                if (role) {
                    await member.roles.add(role);
                    console.log(`✅ Cargo ${role.name} dado para ${member.user.tag}`);
                } else {
                    console.log('❌ Cargo de AutoRole não encontrado!');
                }
            }
        } catch (error) {
            console.error('❌ Erro ao dar cargo:', error);
        }

       
        const canalEntrada = client.channels.cache.get(config.canalEntrada);
        if (!canalEntrada) return;

        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${member.guild.name}`,
                iconURL: member.guild.iconURL({ dynamic: true })
            })
            .setDescription(
                `Seja muito bem-vindo à **Razer Studio**, ${member}!\n\n` +
                `Encomende nossos serviços agora mesmo e deixe sua empresa com um toque mais profissional.`
            )
            .setThumbnail(member.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `Razer Studio • ${member.guild.memberCount} membros`,
                iconURL: member.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        canalEntrada.send({ embeds: [embed] });
    }
};

