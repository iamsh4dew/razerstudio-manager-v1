const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'kick',
    description: 'Expulsar um usuário do servidor',
    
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

        
        const userId = args[0];
        if (!userId) {
            return message.reply('Uso correto: `.kick <ID> <motivo>`');
        }

     
        const motivo = args.slice(1).join(' ') || 'Nenhum motivo especificado';

      
        let userToKick;
        try {
            userToKick = await message.guild.members.fetch(userId);
        } catch (error) {
            return message.reply('Usuário não encontrado no servidor.');
        }

       
        if (userToKick.id === message.author.id) {
            return message.reply('Você não pode expulsar a si mesmo.');
        }

        if (userToKick.id === message.guild.ownerId) {
            return message.reply('Você não pode expulsar o dono do servidor.');
        }

        if (!userToKick.kickable) {
            return message.reply('Não consigo expulsar este usuário. Verifique a hierarquia de cargos.');
        }

      
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('Confirmação de Expulsão')
            .setDescription(
                `**Usuário:** ${userToKick.user.tag}\n` +
                `**ID:** ${userToKick.id}\n` +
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
                    .setCustomId('kick_normal')
                    .setLabel('Expulsar')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('kick_silencioso')
                    .setLabel('Expulsar Silenciosamente')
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

            let tipoKick = '';

            if (interaction.customId === 'kick_normal') {
                tipoKick = 'normal';
                
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#5d5d5d')
                        .setAuthor({ 
                            name: `${message.guild.name}`,
                            iconURL: message.guild.iconURL({ dynamic: true })
                        })
                        .setTitle('Você foi expulso')
                        .setDescription(
                            `Você foi expulso do servidor **${message.guild.name}**.\n\n` +
                            `**Motivo:** ${motivo}`
                        )
                        .setFooter({ 
                            text: `${STORE_NAME}`,
                            iconURL: message.guild.iconURL({ dynamic: true })
                        })
                        .setTimestamp();

                    await userToKick.send({ embeds: [dmEmbed] }).catch(() => {});
                } catch (error) {
                    console.log('Não foi possível enviar DM para o usuário.');
                }

               
                await userToKick.kick(`${message.author.tag}: ${motivo}`);

                
                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription(
                        `**${userToKick.user.tag}** foi expulso com sucesso.\n` +
                        `**Motivo:** ${motivo}`
                    )
                    .setFooter({ 
                        text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await confirmMessage.edit({ embeds: [successEmbed], components: [] });

            } else if (interaction.customId === 'kick_silencioso') {
                tipoKick = 'silencioso';
               
                await userToKick.kick(`${message.author.tag}: ${motivo}`);

                
                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription(
                        `**${userToKick.user.tag}** foi expulso silenciosamente.\n` +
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
                    .setTitle('__Expulsão Registrada__')
                    .setDescription(
                        `> **Usuário Expulso**\n` +
                        `> ${userToKick.user.tag}\n` +
                        `> ID: \`${userToKick.id}\`\n\n` +
                        `> **Administrador**\n` +
                        `> ${message.author.tag}\n` +
                        `> ID: \`${message.author.id}\`\n\n` +
                        `> **Motivo**\n` +
                        `> ${motivo}\n\n` +
                        `> **Tipo**\n` +
                        `> ${tipoKick === 'normal' ? 'Expulsão Normal' : 'Expulsão Silenciosa'}`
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
                    .setDescription('Tempo esgotado. Expulsão cancelada.')
                    .setFooter({ 
                        text: `${STORE_NAME}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                confirmMessage.edit({ embeds: [timeoutEmbed], components: [] });
            }
        });
    }
};

