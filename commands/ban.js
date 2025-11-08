const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'ban',
    description: 'Banir um usuário do servidor',
    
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
                    text: STORE_NAME,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }

        
        const userId = args[0];
        if (!userId) {
            return message.reply('Uso correto: `.ban <ID> <motivo>`');
        }

        
        const motivo = args.slice(1).join(' ') || 'Nenhum motivo especificado';

       
        let userToBan;
        try {
            userToBan = await message.guild.members.fetch(userId);
        } catch (error) {
            return message.reply('Usuário não encontrado no servidor.');
        }

        
        if (userToBan.id === message.author.id) {
            return message.reply('Você não pode banir a si mesmo.');
        }

        if (userToBan.id === message.guild.ownerId) {
            return message.reply('Você não pode banir o dono do servidor.');
        }

        if (!userToBan.bannable) {
            return message.reply('Não consigo banir este usuário. Verifique a hierarquia de cargos.');
        }

        
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('Confirmação de Banimento')
            .setDescription(
                `**Usuário:** ${userToBan.user.tag}\n` +
                `**ID:** ${userToBan.id}\n` +
                `**Motivo:** ${motivo}\n\n` +
                `Selecione uma opção abaixo:`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

       
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ban_normal')
                    .setLabel('Banir')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('ban_silencioso')
                    .setLabel('Banir Silenciosamente')
                    .setStyle(ButtonStyle.Secondary)
            );

        const confirmMessage = await message.reply({ embeds: [embed], components: [row] });

       
        const filter = (i) => i.user.id === message.author.id;
        const collector = confirmMessage.createMessageComponentCollector({ 
            filter, 
            time: 60000
        });

        collector.on('collect', async (interaction) => {
            await interaction.deferUpdate();

            let tipoBan = '';

            if (interaction.customId === 'ban_normal') {
                tipoBan = 'normal';
               
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#5d5d5d')
                        .setAuthor({ 
                            name: `${message.guild.name}`,
                            iconURL: message.guild.iconURL({ dynamic: true })
                        })
                        .setTitle('Você foi banido')
                        .setDescription(
                            `Você foi banido do servidor **${message.guild.name}**.\n\n` +
                            `**Motivo:** ${motivo}`
                        )
                        .setFooter({ 
                            text: `Zyex Cloud`,
                            iconURL: message.guild.iconURL({ dynamic: true })
                        })
                        .setTimestamp();

                    await userToBan.send({ embeds: [dmEmbed] }).catch(() => {});
                } catch (error) {
                    console.log('Não foi possível enviar DM para o usuário.');
                }

               
                await userToBan.ban({ reason: `${message.author.tag}: ${motivo}` });

                
                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription(
                        `**${userToBan.user.tag}** foi banido com sucesso.\n` +
                        `**Motivo:** ${motivo}`
                    )
                    .setFooter({ 
                        text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await confirmMessage.edit({ embeds: [successEmbed], components: [] });

            } else if (interaction.customId === 'ban_silencioso') {
                tipoBan = 'silencioso';
                
                await userToBan.ban({ reason: `${message.author.tag}: ${motivo}` });

              
                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription(
                        `**${userToBan.user.tag}** foi banido silenciosamente.\n` +
                        `**Motivo:** ${motivo}`
                    )
                    .setFooter({ 
                        text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await confirmMessage.edit({ embeds: [successEmbed], components: [] });
            }

          
            const canalLogs = message.guild.channels.cache.get(config.canalLogsPunicao);
            if (canalLogs) {
                const logEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTitle('__Banimento Registrado__')
                    .setDescription(
                        `> **Usuário Banido**\n` +
                        `> ${userToBan.user.tag}\n` +
                        `> ID: \`${userToBan.id}\`\n\n` +
                        `> **Administrador**\n` +
                        `> ${message.author.tag}\n` +
                        `> ID: \`${message.author.id}\`\n\n` +
                        `> **Motivo**\n` +
                        `> ${motivo}\n\n` +
                        `> **Tipo**\n` +
                        `> ${tipoBan === 'normal' ? 'Banimento Normal' : 'Banimento Silencioso'}`
                    )
                    .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                    .setFooter({ 
                        text: `${STORE_NAME} • Logs de Punição`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                canalLogs.send({ embeds: [logEmbed] });
            }

            collector.stop();
        });

        collector.on('end', (collected, reason) => {
            if (reason === 'time') {
                const timeoutEmbed = new EmbedBuilder()
                    .setColor('#5d5d5d')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription('Tempo esgotado. Banimento cancelado.')
                    .setFooter({ 
                        text: `Zyex Cloud`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                confirmMessage.edit({ embeds: [timeoutEmbed], components: [] });
            }
        });
    }
};

