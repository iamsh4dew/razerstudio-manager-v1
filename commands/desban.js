const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'desban',
    description: 'Desbanir um usuário do servidor',
    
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

       
        let bans;
        try {
            bans = await message.guild.bans.fetch();
        } catch (error) {
            return message.reply('Erro ao buscar banimentos.');
        }

        if (bans.size === 0) {
            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setDescription('Não há usuários banidos neste servidor.')
                .setFooter({ 
                    text: `${STORE_NAME}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }

       
        const options = [];
        let count = 0;
        
        for (const ban of bans.values()) {
            if (count >= 25) break;
            
            options.push({
                label: ban.user.tag,
                description: `ID: ${ban.user.id}`,
                value: ban.user.id
            });
            count++;
        }

       
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('unban_select')
            .setPlaceholder('Selecione um usuário para desbanir')
            .addOptions(options);

        const row = new ActionRowBuilder().addComponents(selectMenu);

       
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('Painel de Desbanimento')
            .setDescription(
                `Total de usuários banidos: **${bans.size}**\n\n` +
                `Selecione um usuário no menu abaixo para desbanir.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const panelMessage = await message.reply({ embeds: [embed], components: [row] });

       
        const filter = (i) => i.user.id === message.author.id;
        const collector = panelMessage.createMessageComponentCollector({ 
            filter, 
            time: 120000
        });

        collector.on('collect', async (interaction) => {
            if (interaction.customId === 'unban_select') {
                const userId = interaction.values[0];
                const bannedUser = bans.get(userId);

               
                const confirmEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTitle('Confirmação de Desbanimento')
                    .setDescription(
                        `**Usuário:** ${bannedUser.user.tag}\n` +
                        `**ID:** ${bannedUser.user.id}\n` +
                        `**Motivo do Ban:** ${bannedUser.reason || 'Nenhum motivo especificado'}\n\n` +
                        `Deseja desbanir este usuário?`
                    )
                    .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                    .setFooter({ 
                        text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                
                const confirmButton = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('confirm_unban')
                            .setLabel('Desbanir')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await interaction.update({ embeds: [confirmEmbed], components: [confirmButton] });

              
                const buttonFilter = (i) => i.user.id === message.author.id && i.customId === 'confirm_unban';
                const buttonCollector = panelMessage.createMessageComponentCollector({ 
                    filter: buttonFilter, 
                    time: 60000 
                });

                buttonCollector.on('collect', async (buttonInteraction) => {
                    await buttonInteraction.deferUpdate();

                    try {
                       
                        await message.guild.bans.remove(userId, `Desbanido por ${message.author.tag}`);

                      
                        const canalLogs = message.guild.channels.cache.get(config.canalLogsPunicao);
                        if (canalLogs) {
                            const logEmbed = new EmbedBuilder()
                                .setColor('#2b2d31')
                                .setAuthor({ 
                                    name: `${message.guild.name}`,
                                    iconURL: message.guild.iconURL({ dynamic: true })
                                })
                                .setTitle('__Desbanimento Registrado__')
                                .setDescription(
                                    `> **Usuário Desbanido**\n` +
                                    `> ${bannedUser.user.tag}\n` +
                                    `> ID: \`${bannedUser.user.id}\`\n\n` +
                                    `> **Administrador**\n` +
                                    `> ${message.author.tag}\n` +
                                    `> ID: \`${message.author.id}\`\n\n` +
                                    `> **Motivo Original do Ban**\n` +
                                    `> ${bannedUser.reason || 'Nenhum motivo especificado'}`
                                )
                                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                                .setFooter({ 
                                    text: `${STORE_NAME} • Logs de Punição`,
                                    iconURL: message.guild.iconURL({ dynamic: true })
                                })
                                .setTimestamp();

                            canalLogs.send({ embeds: [logEmbed] });
                        }

                      
                        const successEmbed = new EmbedBuilder()
                            .setColor('#2b2d31')
                            .setAuthor({ 
                                name: `${message.guild.name}`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setDescription(
                                `**${bannedUser.user.tag}** foi desbanido com sucesso.`
                            )
                            .setFooter({ 
                                text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setTimestamp();

                        await panelMessage.edit({ embeds: [successEmbed], components: [] });
                        collector.stop();
                        buttonCollector.stop();

                    } catch (error) {
                        console.error(error);
                        await buttonInteraction.followUp({ content: 'Erro ao desbanir usuário.', ephemeral: true });
                    }
                });

                buttonCollector.on('end', (collected, reason) => {
                    if (reason === 'time' && collected.size === 0) {
                        const timeoutEmbed = new EmbedBuilder()
                            .setColor('#5d5d5d')
                            .setAuthor({ 
                                name: `${message.guild.name}`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setDescription('Tempo esgotado. Desbanimento cancelado.')
                            .setFooter({ 
                                text: `${STORE_NAME}`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setTimestamp();

                        panelMessage.edit({ embeds: [timeoutEmbed], components: [] });
                    }
                });
            }
        });

        collector.on('end', (collected, reason) => {
            if (reason === 'time' && collected.size === 0) {
                const timeoutEmbed = new EmbedBuilder()
                    .setColor('#5d5d5d')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setDescription('Tempo esgotado. Painel fechado.')
                    .setFooter({ 
                        text: `${STORE_NAME}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                panelMessage.edit({ embeds: [timeoutEmbed], components: [] });
            }
        });
    }
};

