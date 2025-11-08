const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'cargod',
    description: 'Deletar um cargo do servidor',
    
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

        if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return message.reply('❌ Não tenho permissão para gerenciar cargos.');
        }

        const cargo = message.mentions.roles.first();

        if (!cargo) {
            return message.reply('Uso correto: `.cargod @cargo`');
        }

        if (cargo.managed) {
            return message.reply('❌ Este cargo é gerenciado por uma integração e não pode ser deletado.');
        }

        if (cargo.position >= message.guild.members.me.roles.highest.position) {
            return message.reply('❌ Este cargo está acima da minha hierarquia.');
        }

        const confirmEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Confirmação de Exclusão__')
            .setDescription(
                `> **Cargo**\n` +
                `> ${cargo}\n\n` +
                `> **Nome**\n` +
                `> ${cargo.name}\n\n` +
                `> **Membros**\n` +
                `> ${cargo.members.size} membros com este cargo\n\n` +
                `Deseja realmente deletar este cargo?`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Solicitado por ${message.author.tag}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`confirmar_deletar_cargo_${cargo.id}`)
                    .setLabel('Confirmar Exclusão')
                    .setStyle(ButtonStyle.Danger)
            );

        const confirmMessage = await message.reply({ embeds: [confirmEmbed], components: [buttons] });

        const filter = (i) => i.user.id === message.author.id && i.customId === `confirmar_deletar_cargo_${cargo.id}`;
        const collector = confirmMessage.createMessageComponentCollector({ 
            filter, 
            time: 60000 
        });

        collector.on('collect', async (interaction) => {
            await interaction.deferUpdate();

            try {
                const cargoNome = cargo.name;
                await cargo.delete(`Deletado por ${message.author.tag}`);

                const successEmbed = new EmbedBuilder()
                    .setColor('#5d5d5d')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTitle('__Cargo Deletado__')
                    .setDescription(
                        `> **Cargo**\n` +
                        `> ${cargoNome}\n\n` +
                        `O cargo foi deletado com sucesso.`
                    )
                    .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                    .setFooter({ 
                        text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await confirmMessage.edit({ embeds: [successEmbed], components: [] });
                collector.stop();

            } catch (error) {
                console.error(error);
                await interaction.followUp({ 
                    content: '❌ Erro ao deletar cargo. Verifique minhas permissões.', 
                    ephemeral: true 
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
                    .setDescription('Tempo esgotado. Exclusão cancelada.')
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

