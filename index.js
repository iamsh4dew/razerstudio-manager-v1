require('dotenv').config();
const { Client, GatewayIntentBits, Collection, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelType, PermissionFlagsBits, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
const { STORE_NAME } = require('./utils/store');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildBans
    ]
});

client.commands = new Collection();
const awaitingImage = new Map();
const embedBuilder = new Map();

if (fs.existsSync('./commands')) {
    const commandFiles = fs.readdirSync('./commands').filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const command = require(`./commands/${file}`);
        client.commands.set(command.name, command);
        console.log(`✅ Comando ${command.name} carregado!`);
    }
}

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client));
    } else {
        client.on(event.name, (...args) => event.execute(...args, client));
    }
    
    console.log(`📌 Evento ${event.name} carregado!`);
}

client.on('messageCreate', async message => {
    if (message.author.bot) return;

    // 🔒 Sistema Anti-Link
    if (fs.existsSync('./antilink.json')) {
        const linkData = JSON.parse(fs.readFileSync('./antilink.json', 'utf8'));
        const configServer = linkData[message.guild?.id];

        if (configServer && configServer.ativo) {
            const linkRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9]+\.(com|net|org|io|gg|br|xyz|me|co|app|dev|link|site|online|store|shop|tk|ml|ga|cf|gq)[^\s]*)/gi;
            
            if (linkRegex.test(message.content)) {
                if (configServer.cargo && message.member.roles.cache.has(configServer.cargo)) {
                   
                } else if (message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                  
                } else {
                    try {
                        await message.delete();

                        const warnEmbed = new EmbedBuilder()
                            .setColor('#5d5d5d')
                            .setAuthor({ 
                                name: `${message.guild.name}`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setTitle('__Link Bloqueado__')
                            .setDescription(
                                `> **${message.author}**\n` +
                                `> Você não tem permissão para enviar links neste servidor.\n\n` +
                                `-# Entre em contato com a administração para mais informações.`
                            )
                            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                            .setFooter({ 
                                text: `${STORE_NAME} • Anti-Link System`,
                                iconURL: message.guild.iconURL({ dynamic: true })
                            })
                            .setTimestamp();

                        const reply = await message.channel.send({ embeds: [warnEmbed] });
                        
                        setTimeout(() => {
                            reply.delete().catch(() => {});
                        }, 5000);

                    } catch (error) {
                        console.error('Erro ao deletar link:', error);
                    }

                    return;
                }
            }
        }
    }

    // 🖼️ Sistema de imagem (avatar/banner)
    if (awaitingImage.has(message.author.id)) {
        const imageData = awaitingImage.get(message.author.id);
        
        if (message.channel.id !== imageData.channelId) return;
        
        if (message.attachments.size === 0) {
            return message.reply('❌ Por favor, envie uma imagem válida.');
        }

        const attachment = message.attachments.first();
        
        if (!attachment.contentType || !attachment.contentType.startsWith('image/')) {
            return message.reply('❌ O arquivo precisa ser uma imagem.');
        }

        try {
            if (imageData.type === 'avatar') {
                await client.user.setAvatar(attachment.url);

                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTitle('__Foto de Perfil Alterada__')
                    .setDescription(
                        `> **Nova Foto**\n` +
                        `> A foto de perfil foi alterada com sucesso.\n\n` +
                        `-# Esta alteração é global e pode levar alguns minutos para aparecer.`
                    )
                    .setThumbnail(attachment.url)
                    .setFooter({ 
                        text: `${STORE_NAME} • Bot Manager`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await message.reply({ embeds: [successEmbed] });

            } else if (imageData.type === 'banner') {
                await client.user.setBanner(attachment.url);

                const successEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${message.guild.name}`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTitle('__Banner Alterado__')
                    .setDescription(
                        `> **Novo Banner**\n` +
                        `> O banner foi alterado com sucesso.\n\n` +
                        `-# Esta alteração é global e pode levar alguns minutos para aparecer.`
                    )
                    .setImage(attachment.url)
                    .setFooter({ 
                        text: `${STORE_NAME} • Bot Manager`,
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                await message.reply({ embeds: [successEmbed] });
            }

            awaitingImage.delete(message.author.id);

        } catch (error) {
            console.error(error);
            message.reply('❌ Erro ao alterar imagem. Verifique as permissões do bot.');
            awaitingImage.delete(message.author.id);
        }

        return;
    }

    // ⚙️ Sistema de licença
    if (!message.content.startsWith(config.prefix)) return;

    const args = message.content.slice(config.prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    if (commandName !== 'key') {
        let licenseData = {};
        if (fs.existsSync('./license.json')) {
            licenseData = JSON.parse(fs.readFileSync('./license.json', 'utf8'));
        }

        if (!licenseData[message.guild.id]?.ativa) {
            const embed = new EmbedBuilder()
                .setColor('#5d5d5d')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Licença Não Ativada__')
                .setDescription(
                    `> **Erro**\n` +
                    `> Este servidor não possui licença ativa.\n\n` +
                    `> **Para ativar**\n` +
                    `> Use \`.key <sua_chave>\`\n\n` +
                    `-# Entre em contato com o suporte para obter uma chave.`
                )
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Sistema de Licenças`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }
    }

    // ▶️ Execução de comandos
    const command = client.commands.get(commandName);
    if (!command) return;

    try {
        await command.execute(message, args);
    } catch (error) {
        console.error(error);
        message.reply('Ocorreu um erro ao executar o comando.');
    }
});


client.on('interactionCreate', async interaction => {
    if (interaction.isButton() && interaction.customId === 'criar_ticket') {
        const modal = new ModalBuilder()
            .setCustomId('ticket_modal')
            .setTitle(`Criar Ticket - ${STORE_NAME}`);

        const assuntoInput = new TextInputBuilder()
            .setCustomId('ticket_assunto')
            .setLabel('Assunto do Atendimento')
            .setPlaceholder('Descreva brevemente o motivo do seu ticket...')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMinLength(10)
            .setMaxLength(500);

        const row = new ActionRowBuilder().addComponents(assuntoInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId === 'ticket_modal') {
        await interaction.reply({ 
            content: `🤖 **${STORE_NAME}** | Criando ticket, aguarde...`, 
            flags: 64 
        });

        const assunto = interaction.fields.getTextInputValue('ticket_assunto');
        const usuario = interaction.user;
        const guild = interaction.guild;

        try {
            const ticketChannel = await guild.channels.create({
                name: `📃⠂ticket-${usuario.username}`,
                type: ChannelType.GuildText,
                parent: config.categoriaTicket,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: usuario.id,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.AttachFiles,
                            PermissionFlagsBits.ReadMessageHistory
                        ]
                    },
                    {
                        id: config.cargoAdmin,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.AttachFiles,
                            PermissionFlagsBits.ReadMessageHistory,
                            PermissionFlagsBits.ManageChannels
                        ]
                    },
                    {
                        id: client.user.id,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.ManageChannels
                        ]
                    }
                ]
            });

            const ticketEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${guild.name}`,
                    iconURL: guild.iconURL({ dynamic: true })
                })
                .setTitle('__Ticket Criado__')
                .setDescription(
                    `> **Usuário**\n` +
                    `> ${usuario.tag} (${usuario})\n\n` +
                    `> **Assunto**\n` +
                    `> ${assunto}\n\n` +
                    `-# Foi iniciado seu atendimento! Agora para adiantar, favor diga brevemente do que você precisa. Assim que possível, alguém da equipe virá te atender.`
                )
                .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Ticket System`,
                    iconURL: guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('fechar_ticket')
                        .setLabel('Fechar Ticket')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('adicionar_usuario')
                        .setLabel('Adicionar Usuário')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('remover_usuario')
                        .setLabel('Remover Usuário')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('notificar_usuario')
                        .setLabel('Notificar Usuário')
                        .setStyle(ButtonStyle.Secondary)
                );

            await ticketChannel.send({
                content: `${usuario} <@&${config.cargoAdmin}>`,
                embeds: [ticketEmbed],
                components: [buttons]
            });

            const canalLogsCriado = guild.channels.cache.get(config.canalLogsTicketCriado);
            if (canalLogsCriado) {
                const logEmbed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ 
                        name: `${guild.name}`,
                        iconURL: guild.iconURL({ dynamic: true })
                    })
                    .setTitle('__Ticket Criado__')
                    .setDescription(
                        `> **Canal**\n` +
                        `> ${ticketChannel} (\`${ticketChannel.name}\`)\n\n` +
                        `> **Usuário**\n` +
                        `> ${usuario.tag} (\`${usuario.id}\`)\n\n` +
                        `> **Assunto**\n` +
                        `> ${assunto}\n\n` +
                        `> **Criado em**\n` +
                        `> <t:${Math.floor(Date.now() / 1000)}:F>`
                    )
                    .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
                    .setFooter({ 
                        text: `${STORE_NAME} • Logs de Tickets`,
                        iconURL: guild.iconURL({ dynamic: true })
                    })
                    .setTimestamp();

                canalLogsCriado.send({ embeds: [logEmbed] });
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${guild.name}`,
                    iconURL: guild.iconURL({ dynamic: true })
                })
                .setTitle('__Ticket Criado com Sucesso__')
                .setDescription(
                    `> **Canal do Ticket**\n` +
                    `> ${ticketChannel}\n\n` +
                    `Seu atendimento foi iniciado. Acesse o canal acima para continuar.`
                )
                .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Ticket System`,
                    iconURL: guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await interaction.editReply({ embeds: [successEmbed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: '❌ Ocorreu um erro ao criar o ticket. Tente novamente.'
            });
        }
    }

    if (interaction.isButton() && interaction.customId === 'adicionar_usuario') {
        const modal = new ModalBuilder()
            .setCustomId('adicionar_usuario_modal')
            .setTitle('Adicionar Usuário ao Ticket');

        const userIdInput = new TextInputBuilder()
            .setCustomId('user_id_add')
            .setLabel('ID do Usuário')
            .setPlaceholder('Cole o ID do usuário aqui...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(userIdInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId === 'adicionar_usuario_modal') {
        await interaction.deferReply({ flags: 64 });

        const userId = interaction.fields.getTextInputValue('user_id_add');

        try {
            const user = await interaction.guild.members.fetch(userId);
            
            await interaction.channel.permissionOverwrites.create(user, {
                ViewChannel: true,
                SendMessages: true,
                AttachFiles: true,
                ReadMessageHistory: true
            });

            await interaction.editReply({
                content: `✅ ${user.user.tag} foi adicionado ao ticket!`
            });

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setDescription(`${user} foi adicionado ao ticket por ${interaction.user}`)
                .setTimestamp();

            await interaction.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: '❌ Usuário não encontrado ou erro ao adicionar.'
            });
        }
    }

    if (interaction.isButton() && interaction.customId === 'remover_usuario') {
        const modal = new ModalBuilder()
            .setCustomId('remover_usuario_modal')
            .setTitle('Remover Usuário do Ticket');

        const userIdInput = new TextInputBuilder()
            .setCustomId('user_id_remove')
            .setLabel('ID do Usuário')
            .setPlaceholder('Cole o ID do usuário aqui...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(userIdInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId === 'remover_usuario_modal') {
        await interaction.deferReply({ flags: 64 });

        const userId = interaction.fields.getTextInputValue('user_id_remove');

        try {
            const user = await interaction.guild.members.fetch(userId);
            
            await interaction.channel.permissionOverwrites.delete(user);

            await interaction.editReply({
                content: `✅ ${user.user.tag} foi removido do ticket!`
            });

            const embed = new EmbedBuilder()
                .setColor('#5d5d5d')
                .setDescription(`${user} foi removido do ticket por ${interaction.user}`)
                .setTimestamp();

            await interaction.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: '❌ Usuário não encontrado ou erro ao remover.'
            });
        }
    }

    if (interaction.isButton() && interaction.customId === 'notificar_usuario') {
        await interaction.deferReply({ flags: 64 });

        const messages = await interaction.channel.messages.fetch({ limit: 1 });
        const firstMessage = messages.first();
        const ticketOwner = firstMessage.mentions.users.first();

        if (!ticketOwner) {
            return interaction.editReply({
                content: '❌ Não foi possível identificar o dono do ticket.'
            });
        }

        try {
            const dmEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('Aguardando Resposta')
                .setDescription(
                    `Olá ${ticketOwner}!\n\n` +
                    `A equipe da **${STORE_NAME}** aguarda sua resposta no ticket.\n\n` +
                    `Acesse: ${interaction.channel}`
                )
                .setFooter({ 
                    text: `${STORE_NAME} • Ticket System`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await ticketOwner.send({ embeds: [dmEmbed] });

            await interaction.editReply({
                content: `✅ ${ticketOwner.tag} foi notificado via DM!`
            });

            const logEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setDescription(`${ticketOwner} foi notificado por ${interaction.user}`)
                .setTimestamp();

            await interaction.channel.send({ embeds: [logEmbed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: '❌ Não foi possível enviar DM para o usuário. Ele pode ter DMs desativadas.'
            });
        }
    }

    if (interaction.isButton() && interaction.customId === 'fechar_ticket') {
        const confirmEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Confirmação de Fechamento__')
            .setDescription(
                `Deseja fechar este ticket?\n\n` +
                `> **Salvar Transcrição?**\n` +
                `> Escolha se deseja salvar uma cópia das mensagens antes de fechar.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Ticket System`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const confirmButtons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('confirmar_fechar_com_transcricao')
                    .setLabel('Fechar com Transcrição')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('confirmar_fechar_sem_transcricao')
                    .setLabel('Fechar sem Transcrição')
                    .setStyle(ButtonStyle.Secondary)
            );

        await interaction.reply({ embeds: [confirmEmbed], components: [confirmButtons] });
    }

    if (interaction.isButton() && interaction.customId === 'confirmar_fechar_com_transcricao') {
        await interaction.deferUpdate();

        const channelName = interaction.channel.name;
        const channelId = interaction.channel.id;
        const allMessages = await interaction.channel.messages.fetch({ limit: 100 });
        const firstMessage = allMessages.last();
        const ticketOwner = firstMessage.mentions.users.first();

        let transcript = `📃 Transcrição do Ticket: ${channelName}\n`;
        transcript += `Canal ID: ${channelId}\n`;
        transcript += `Criado por: ${ticketOwner ? ticketOwner.tag : 'Desconhecido'}\n`;
        transcript += `Fechado por: ${interaction.user.tag}\n`;
        transcript += `Data: ${new Date().toLocaleString('pt-BR')}\n`;
        transcript += `${'='.repeat(50)}\n\n`;

        const sortedMessages = Array.from(allMessages.values()).reverse();
        for (const msg of sortedMessages) {
            const timestamp = msg.createdAt.toLocaleString('pt-BR');
            transcript += `[${timestamp}] ${msg.author.tag}: ${msg.content}\n`;
            if (msg.attachments.size > 0) {
                msg.attachments.forEach(att => {
                    transcript += `  📎 Anexo: ${att.url}\n`;
                });
            }
            transcript += '\n';
        }

        const fileName = `transcript-${channelName}-${Date.now()}.txt`;
        fs.writeFileSync(fileName, transcript);

        try {
            await interaction.user.send({
                content: `📃 **Transcrição do Ticket ${channelName}**`,
                files: [fileName]
            });
            fs.unlinkSync(fileName);
        } catch (error) {
            console.error('Erro ao enviar transcrição:', error);
        }

        const closeEmbed = new EmbedBuilder()
            .setColor('#5d5d5d')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setDescription(
                `Ticket fechado por ${interaction.user}\n\n` +
                `Transcrição enviada via DM.\n\n` +
                `O canal será deletado em 5 segundos...`
            )
            .setFooter({ 
                text: `${STORE_NAME}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [closeEmbed], components: [] });

        const canalLogsFechado = interaction.guild.channels.cache.get(config.canalLogsTicketFechado);
        if (canalLogsFechado) {
            const logEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Ticket Fechado__')
                .setDescription(
                    `> **Canal**\n` +
                    `> \`${channelName}\` (\`${channelId}\`)\n\n` +
                    `> **Criador do Ticket**\n` +
                    `> ${ticketOwner ? `${ticketOwner.tag} (\`${ticketOwner.id}\`)` : 'Desconhecido'}\n\n` +
                    `> **Fechado por**\n` +
                    `> ${interaction.user.tag} (\`${interaction.user.id}\`)\n\n` +
                    `> **Transcrição**\n` +
                    `> Salva e enviada via DM\n\n` +
                    `> **Fechado em**\n` +
                    `> <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Logs de Tickets`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            canalLogsFechado.send({ embeds: [logEmbed] });
        }

        setTimeout(() => {
            interaction.channel.delete().catch(console.error);
        }, 5000);
    }

    if (interaction.isButton() && interaction.customId === 'confirmar_fechar_sem_transcricao') {
        await interaction.deferUpdate();

        const channelName = interaction.channel.name;
        const channelId = interaction.channel.id;
        const messages = await interaction.channel.messages.fetch({ limit: 1 });
        const firstMessage = messages.first();
        const ticketOwner = firstMessage.mentions.users.first();

        const closeEmbed = new EmbedBuilder()
            .setColor('#5d5d5d')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setDescription(
                `Ticket fechado por ${interaction.user}\n\n` +
                `O canal será deletado em 5 segundos...`
            )
            .setFooter({ 
                text: `${STORE_NAME}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [closeEmbed], components: [] });

        const canalLogsFechado = interaction.guild.channels.cache.get(config.canalLogsTicketFechado);
        if (canalLogsFechado) {
            const logEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Ticket Fechado__')
                .setDescription(
                    `> **Canal**\n` +
                    `> \`${channelName}\` (\`${channelId}\`)\n\n` +
                    `> **Criador do Ticket**\n` +
                    `> ${ticketOwner ? `${ticketOwner.tag} (\`${ticketOwner.id}\`)` : 'Desconhecido'}\n\n` +
                    `> **Fechado por**\n` +
                    `> ${interaction.user.tag} (\`${interaction.user.id}\`)\n\n` +
                    `> **Transcrição**\n` +
                    `> Não salva\n\n` +
                    `> **Fechado em**\n` +
                    `> <t:${Math.floor(Date.now() / 1000)}:F>`
                )
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Logs de Tickets`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            canalLogsFechado.send({ embeds: [logEmbed] });
        }

        setTimeout(() => {
            interaction.channel.delete().catch(console.error);
        }, 5000);
    }

    if (interaction.isButton() && interaction.customId === 'mudar_nome_bot') {
        const modal = new ModalBuilder()
            .setCustomId('modal_mudar_nome')
            .setTitle('Mudar Nome do Bot');

        const nomeInput = new TextInputBuilder()
            .setCustomId('novo_nome')
            .setLabel('Novo Nome do Bot')
            .setPlaceholder('Digite o novo nome do bot...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMinLength(2)
            .setMaxLength(32);

        const row = new ActionRowBuilder().addComponents(nomeInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId === 'modal_mudar_nome') {
        await interaction.deferReply({ flags: 64 });

        const novoNome = interaction.fields.getTextInputValue('novo_nome');

        try {
            const member = interaction.guild.members.cache.get(client.user.id);
            await member.setNickname(novoNome);

            const successEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Nome Alterado__')
                .setDescription(
                    `> **Novo Nome**\n` +
                    `> ${novoNome}\n\n` +
                    `O nome do bot foi alterado com sucesso neste servidor.`
                )
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Bot Manager`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await interaction.editReply({ embeds: [successEmbed] });
        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: '❌ Erro ao alterar nome. Verifique se tenho permissão.'
            });
        }
    }

    if (interaction.isButton() && interaction.customId === 'mudar_avatar_bot') {
        const waitEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Aguardando Imagem__')
            .setDescription(
                `> **Envie a nova foto de perfil**\n` +
                `> Envie uma imagem neste canal nos próximos 60 segundos.\n\n` +
                `-# A foto será aplicada globalmente em todos os servidores.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Bot Manager`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.reply({ embeds: [waitEmbed], flags: 64 });
        awaitingImage.set(interaction.user.id, { type: 'avatar', channelId: interaction.channel.id });

        setTimeout(() => {
            if (awaitingImage.has(interaction.user.id)) {
                awaitingImage.delete(interaction.user.id);
            }
        }, 60000);
    }

    if (interaction.isButton() && interaction.customId === 'mudar_banner_bot') {
        const waitEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Aguardando Imagem__')
            .setDescription(
                `> **Envie o novo banner**\n` +
                `> Envie uma imagem neste canal nos próximos 60 segundos.\n\n` +
                `-# O banner será aplicado globalmente. Requer bot Nitro.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Bot Manager`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.reply({ embeds: [waitEmbed], flags: 64 });
        awaitingImage.set(interaction.user.id, { type: 'banner', channelId: interaction.channel.id });

        setTimeout(() => {
            if (awaitingImage.has(interaction.user.id)) {
                awaitingImage.delete(interaction.user.id);
            }
        }, 60000);
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_titulo_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_titulo_${userId}`)
            .setTitle('Definir Título');

        const tituloInput = new TextInputBuilder()
            .setCustomId('embed_titulo_input')
            .setLabel('Título')
            .setPlaceholder('Digite o título...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(256);

        const row = new ActionRowBuilder().addComponents(tituloInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_titulo_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const titulo = interaction.fields.getTextInputValue('embed_titulo_input');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).titulo = titulo;

        await interaction.editReply({ content: `✅ Título definido!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_descricao_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_descricao_${userId}`)
            .setTitle('Definir Descrição');

        const descricaoInput = new TextInputBuilder()
            .setCustomId('embed_descricao_input')
            .setLabel('Descrição')
            .setPlaceholder('Digite a descrição...')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMaxLength(4000);

        const row = new ActionRowBuilder().addComponents(descricaoInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_descricao_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        let descricao = interaction.fields.getTextInputValue('embed_descricao_input');

        descricao = descricao.split('\n').map(line => line.trim() ? `> ${line}` : '').join('\n');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).descricao = descricao;

        await interaction.editReply({ content: `✅ Descrição definida!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_cor_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_cor_${userId}`)
            .setTitle('Definir Cor');

        const corInput = new TextInputBuilder()
            .setCustomId('embed_cor_input')
            .setLabel('Cor (HEX)')
            .setPlaceholder('#FF5733')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(7);

        const row = new ActionRowBuilder().addComponents(corInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_cor_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const cor = interaction.fields.getTextInputValue('embed_cor_input');

        if (!/^#[0-9A-F]{6}$/i.test(cor)) {
            return interaction.editReply({ content: '❌ Cor inválida. Use formato HEX: `#FF5733`' });
        }

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).cor = cor;

        await interaction.editReply({ content: `✅ Cor definida!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_author_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_author_${userId}`)
            .setTitle('Definir Author');

        const authorInput = new TextInputBuilder()
            .setCustomId('embed_author_nome')
            .setLabel('Nome do Author')
            .setPlaceholder('Digite o nome...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(256);

        const iconInput = new TextInputBuilder()
            .setCustomId('embed_author_icon')
            .setLabel('Icon URL (opcional)')
            .setPlaceholder('https://exemplo.com/icon.png')
            .setStyle(TextInputStyle.Short)
            .setRequired(false);

        const row1 = new ActionRowBuilder().addComponents(authorInput);
        const row2 = new ActionRowBuilder().addComponents(iconInput);
        modal.addComponents(row1, row2);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_author_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const authorNome = interaction.fields.getTextInputValue('embed_author_nome');
        const authorIcon = interaction.fields.getTextInputValue('embed_author_icon');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).authorNome = authorNome;
        if (authorIcon) embedBuilder.get(userId).authorIcon = authorIcon;

        await interaction.editReply({ content: `✅ Author definido!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_footer_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_footer_${userId}`)
            .setTitle('Definir Footer');

        const footerInput = new TextInputBuilder()
            .setCustomId('embed_footer_text')
            .setLabel('Texto do Footer')
            .setPlaceholder('Digite o texto...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(2048);

        const iconInput = new TextInputBuilder()
            .setCustomId('embed_footer_icon')
            .setLabel('Icon URL (opcional)')
            .setPlaceholder('https://exemplo.com/icon.png')
            .setStyle(TextInputStyle.Short)
            .setRequired(false);

        const row1 = new ActionRowBuilder().addComponents(footerInput);
        const row2 = new ActionRowBuilder().addComponents(iconInput);
        modal.addComponents(row1, row2);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_footer_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const footerText = interaction.fields.getTextInputValue('embed_footer_text');
        const footerIcon = interaction.fields.getTextInputValue('embed_footer_icon');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).footerText = footerText;
        if (footerIcon) embedBuilder.get(userId).footerIcon = footerIcon;

        await interaction.editReply({ content: `✅ Footer definido!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_thumbnail_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_thumbnail_${userId}`)
            .setTitle('Definir Thumbnail');

        const thumbnailInput = new TextInputBuilder()
            .setCustomId('embed_thumbnail_input')
            .setLabel('URL da Thumbnail')
            .setPlaceholder('https://exemplo.com/thumbnail.png')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(thumbnailInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_thumbnail_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const thumbnail = interaction.fields.getTextInputValue('embed_thumbnail_input');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).thumbnail = thumbnail;

        await interaction.editReply({ content: `✅ Thumbnail definida!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_banner_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_banner_${userId}`)
            .setTitle('Definir Banner');

        const bannerInput = new TextInputBuilder()
            .setCustomId('embed_banner_input')
            .setLabel('URL do Banner (Imagem Grande)')
            .setPlaceholder('https://exemplo.com/banner.png')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(bannerInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_banner_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const banner = interaction.fields.getTextInputValue('embed_banner_input');

        if (!embedBuilder.has(userId)) embedBuilder.set(userId, {});
        embedBuilder.get(userId).banner = banner;

        await interaction.editReply({ content: `✅ Banner definido!` });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_preview_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const data = embedBuilder.get(userId);

        if (!data || !data.titulo || !data.descricao) {
            return interaction.reply({ content: '❌ Defina pelo menos título e descrição primeiro.', flags: 64 });
        }

        const previewEmbed = new EmbedBuilder()
            .setTitle(data.titulo)
            .setDescription(data.descricao)
            .setColor(data.cor || '#2b2d31');

        if (data.authorNome) {
            const authorObj = { name: data.authorNome };
            if (data.authorIcon) authorObj.iconURL = data.authorIcon;
            previewEmbed.setAuthor(authorObj);
        }

        if (data.footerText) {
            const footerObj = { text: data.footerText };
            if (data.footerIcon) footerObj.iconURL = data.footerIcon;
            previewEmbed.setFooter(footerObj);
        }

        if (data.thumbnail) previewEmbed.setThumbnail(data.thumbnail);
        if (data.banner) previewEmbed.setImage(data.banner);

        await interaction.reply({ embeds: [previewEmbed], flags: 64 });
    }

    if (interaction.isButton() && interaction.customId.startsWith('embed_enviar_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const data = embedBuilder.get(userId);

        if (!data || !data.titulo || !data.descricao) {
            return interaction.reply({ content: '❌ Defina pelo menos título e descrição primeiro.', flags: 64 });
        }

        const modal = new ModalBuilder()
            .setCustomId(`modal_embed_canal_${userId}`)
            .setTitle('Enviar Embed');

        const canalInput = new TextInputBuilder()
            .setCustomId('embed_canal_input')
            .setLabel('ID do Canal')
            .setPlaceholder('Cole o ID do canal aqui...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(canalInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_embed_canal_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const canalId = interaction.fields.getTextInputValue('embed_canal_input');

        const data = embedBuilder.get(userId);
        const canal = interaction.guild.channels.cache.get(canalId);

        if (!canal) {
            return interaction.editReply({ content: '❌ Canal não encontrado.' });
        }

        if (!canal.isTextBased()) {
            return interaction.editReply({ content: '❌ Este canal não é um canal de texto.' });
        }

        try {
            const finalEmbed = new EmbedBuilder()
                .setTitle(data.titulo)
                .setDescription(data.descricao)
                .setColor(data.cor || '#2b2d31');

            if (data.authorNome) {
                const authorObj = { name: data.authorNome };
                if (data.authorIcon) authorObj.iconURL = data.authorIcon;
                finalEmbed.setAuthor(authorObj);
            }

            if (data.footerText) {
                const footerObj = { text: data.footerText };
                if (data.footerIcon) footerObj.iconURL = data.footerIcon;
                finalEmbed.setFooter(footerObj);
            }

            if (data.thumbnail) finalEmbed.setThumbnail(data.thumbnail);
            if (data.banner) finalEmbed.setImage(data.banner);

            await canal.send({ embeds: [finalEmbed] });

            const successEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Embed Enviada__')
                .setDescription(
                    `> **Canal**\n` +
                    `> ${canal}\n\n` +
                    `A embed foi enviada com sucesso!`
                )
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Executado por ${interaction.user.tag}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await interaction.editReply({ embeds: [successEmbed] });
            embedBuilder.delete(userId);

        } catch (error) {
            console.error(error);
            await interaction.editReply({ content: '❌ Erro ao enviar embed.' });
        }
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('pix_tipo_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este menu não é seu.', flags: 64 });

        const tipoSelecionado = interaction.values[0];
        
        let labelChave = '';
        let placeholderChave = '';
        
        switch(tipoSelecionado) {
            case 'email':
                labelChave = 'E-mail PIX';
                placeholderChave = 'exemplo@email.com';
                break;
            case 'telefone':
                labelChave = 'Telefone PIX';
                placeholderChave = '+5511999999999';
                break;
            case 'cpf':
                labelChave = 'CPF/CNPJ PIX';
                placeholderChave = '000.000.000-00';
                break;
            case 'aleatoria':
                labelChave = 'Chave Aleatória PIX';
                placeholderChave = '123e4567-e89b-12d3-a456-426614174000';
                break;
        }

        const modal = new ModalBuilder()
            .setCustomId(`modal_pix_${tipoSelecionado}_${userId}`)
            .setTitle('Configurar Chave PIX');

        const chaveInput = new TextInputBuilder()
            .setCustomId('pix_chave_input')
            .setLabel(labelChave)
            .setPlaceholder(placeholderChave)
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(chaveInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_pix_')) {
        await interaction.deferReply({ flags: 64 });
        
        const parts = interaction.customId.split('_');
        const tipo = parts[2];
        const userId = parts[3];
        
        const chave = interaction.fields.getTextInputValue('pix_chave_input');

        let pixData = {};
        if (fs.existsSync('./pix.json')) {
            pixData = JSON.parse(fs.readFileSync('./pix.json', 'utf8'));
        }

        pixData[interaction.guild.id] = {
            tipo: tipo,
            chave: chave,
            configuradoPor: interaction.user.tag,
            dataConfiguracao: new Date().toISOString()
        };

        fs.writeFileSync('./pix.json', JSON.stringify(pixData, null, 2));

        const tipoLabel = {
            'email': 'E-mail',
            'telefone': 'Telefone',
            'cpf': 'CPF/CNPJ',
            'aleatoria': 'Chave Aleatória'
        };

        const successEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Chave PIX Configurada__')
            .setDescription(
                `> **Tipo de Chave**\n` +
                `> ${tipoLabel[tipo]}\n\n` +
                `> **Chave**\n` +
                `> \`${chave}\`\n\n` +
                `A chave PIX foi configurada com sucesso para este servidor.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [successEmbed] });
    }

if (interaction.isButton() && interaction.customId.startsWith('antilink_ativar_')) {
    const userId = interaction.customId.split('_')[2];
    if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

    let linkData = {};
    if (fs.existsSync('./antilink.json')) {
        linkData = JSON.parse(fs.readFileSync('./antilink.json', 'utf8'));
    }

    if (!linkData[interaction.guild.id]) linkData[interaction.guild.id] = {};
    linkData[interaction.guild.id].ativo = true;

    fs.writeFileSync('./antilink.json', JSON.stringify(linkData, null, 2));

    const successEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('__Sistema Ativado__')
        .setDescription(
            `> **Anti-Link**\n` +
            `> O sistema anti-link foi ativado com sucesso.\n\n` +
            `Links serão bloqueados automaticamente para usuários sem permissão.`
        )
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.reply({ embeds: [successEmbed], flags: 64 });
}

if (interaction.isButton() && interaction.customId.startsWith('antilink_desativar_')) {
    const userId = interaction.customId.split('_')[2];
    if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

    let linkData = {};
    if (fs.existsSync('./antilink.json')) {
        linkData = JSON.parse(fs.readFileSync('./antilink.json', 'utf8'));
    }

    if (!linkData[interaction.guild.id]) linkData[interaction.guild.id] = {};
    linkData[interaction.guild.id].ativo = false;

    fs.writeFileSync('./antilink.json', JSON.stringify(linkData, null, 2));

    const successEmbed = new EmbedBuilder()
        .setColor('#5d5d5d')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('__Sistema Desativado__')
        .setDescription(
            `> **Anti-Link**\n` +
            `> O sistema anti-link foi desativado.\n\n` +
            `Todos os usuários podem enviar links novamente.`
        )
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.reply({ embeds: [successEmbed], flags: 64 });
}

if (interaction.isButton() && interaction.customId.startsWith('antilink_cargo_')) {
    const userId = interaction.customId.split('_')[2];
    if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

    const modal = new ModalBuilder()
        .setCustomId(`modal_antilink_cargo_${userId}`)
        .setTitle('Definir Cargo Permitido');

    const cargoInput = new TextInputBuilder()
        .setCustomId('antilink_cargo_input')
        .setLabel('ID do Cargo')
        .setPlaceholder('Cole o ID do cargo permitido...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const row = new ActionRowBuilder().addComponents(cargoInput);
    modal.addComponents(row);

    await interaction.showModal(modal);
}

if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_antilink_cargo_')) {
    await interaction.deferReply({ flags: 64 });
    const userId = interaction.customId.split('_')[3];
    const cargoId = interaction.fields.getTextInputValue('antilink_cargo_input');

    const cargo = interaction.guild.roles.cache.get(cargoId);

    if (!cargo) {
        return interaction.editReply({ content: '❌ Cargo não encontrado.' });
    }

    let linkData = {};
    if (fs.existsSync('./antilink.json')) {
        linkData = JSON.parse(fs.readFileSync('./antilink.json', 'utf8'));
    }

    if (!linkData[interaction.guild.id]) linkData[interaction.guild.id] = {};
    linkData[interaction.guild.id].cargo = cargoId;

    fs.writeFileSync('./antilink.json', JSON.stringify(linkData, null, 2));

    const successEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('__Cargo Definido__')
        .setDescription(
            `> **Cargo Permitido**\n` +
            `> ${cargo}\n\n` +
            `Usuários com este cargo poderão enviar links livremente.`
        )
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.editReply({ embeds: [successEmbed] });
}

    if (interaction.isButton() && interaction.customId.startsWith('parceria_categoria_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_parceria_categoria_${userId}`)
            .setTitle('Definir Categoria de Parcerias');

        const categoriaInput = new TextInputBuilder()
            .setCustomId('parceria_categoria_input')
            .setLabel('ID da Categoria')
            .setPlaceholder('Cole o ID da categoria aqui...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(categoriaInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_parceria_categoria_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const categoriaId = interaction.fields.getTextInputValue('parceria_categoria_input');

        const categoria = interaction.guild.channels.cache.get(categoriaId);

        if (!categoria || categoria.type !== 4) {
            return interaction.editReply({ content: '❌ Categoria não encontrada ou ID inválido.' });
        }

        let parceriaData = {};
        if (fs.existsSync('./parceria.json')) {
            parceriaData = JSON.parse(fs.readFileSync('./parceria.json', 'utf8'));
        }

        if (!parceriaData[interaction.guild.id]) parceriaData[interaction.guild.id] = {};
        parceriaData[interaction.guild.id].categoria = categoriaId;

        fs.writeFileSync('./parceria.json', JSON.stringify(parceriaData, null, 2));

        const successEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Categoria Definida__')
            .setDescription(
                `> **Categoria**\n` +
                `> ${categoria.name}\n\n` +
                `Os canais de parceria serão criados nesta categoria.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [successEmbed] });
    }

    if (interaction.isButton() && interaction.customId.startsWith('parceria_cargo_')) {
        const userId = interaction.customId.split('_')[2];
        if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

        const modal = new ModalBuilder()
            .setCustomId(`modal_parceria_cargo_${userId}`)
            .setTitle('Definir Cargo de Parceiro');

        const cargoInput = new TextInputBuilder()
            .setCustomId('parceria_cargo_input')
            .setLabel('ID do Cargo')
            .setPlaceholder('Cole o ID do cargo aqui...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row = new ActionRowBuilder().addComponents(cargoInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_parceria_cargo_')) {
        await interaction.deferReply({ flags: 64 });
        const userId = interaction.customId.split('_')[3];
        const cargoId = interaction.fields.getTextInputValue('parceria_cargo_input');

        const cargo = interaction.guild.roles.cache.get(cargoId);

        if (!cargo) {
            return interaction.editReply({ content: '❌ Cargo não encontrado.' });
        }

        let parceriaData = {};
        if (fs.existsSync('./parceria.json')) {
            parceriaData = JSON.parse(fs.readFileSync('./parceria.json', 'utf8'));
        }

        if (!parceriaData[interaction.guild.id]) parceriaData[interaction.guild.id] = {};
        parceriaData[interaction.guild.id].cargo = cargoId;

        fs.writeFileSync('./parceria.json', JSON.stringify(parceriaData, null, 2));

        const successEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Cargo Definido__')
            .setDescription(
                `> **Cargo**\n` +
                `> ${cargo}\n\n` +
                `Este cargo será dado aos parceiros adicionados.`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Configurado por ${interaction.user.tag}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [successEmbed] });
    }

    if (interaction.isButton() && interaction.customId.startsWith('parceria_adicionar_')) {
    const userId = interaction.customId.split('_')[2];
    if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

    if (!fs.existsSync('./parceria.json')) {
        return interaction.reply({ content: '❌ Configure a categoria e o cargo primeiro.', flags: 64 });
    }

    const parceriaData = JSON.parse(fs.readFileSync('./parceria.json', 'utf8'));
    const configParceria = parceriaData[interaction.guild.id];

    if (!configParceria || !configParceria.categoria || !configParceria.cargo) {
        return interaction.reply({ content: '❌ Configure a categoria e o cargo primeiro.', flags: 64 });
    }

    const modal = new ModalBuilder()
        .setCustomId(`modal_parceria_adicionar_${userId}`)
        .setTitle('Adicionar Parceiro');

    const userInput = new TextInputBuilder()
        .setCustomId('parceria_user_input')
        .setLabel('ID do Usuário')
        .setPlaceholder('Cole o ID do usuário parceiro...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const nomeInput = new TextInputBuilder()
        .setCustomId('parceria_nome_input')
        .setLabel('Nome do Canal')
        .setPlaceholder('Digite o nome do canal (sem emoji)...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(50);

    const row1 = new ActionRowBuilder().addComponents(userInput);
    const row2 = new ActionRowBuilder().addComponents(nomeInput);
    modal.addComponents(row1, row2);

    await interaction.showModal(modal);
}

if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_parceria_adicionar_')) {
    await interaction.deferReply({ flags: 64 });
    const userId = interaction.customId.split('_')[3];
    const parceiroId = interaction.fields.getTextInputValue('parceria_user_input');
    const nomeCanal = interaction.fields.getTextInputValue('parceria_nome_input');

    if (!fs.existsSync('./parceria.json')) {
        return interaction.editReply({ content: '❌ Erro ao ler configurações.' });
    }

    const parceriaData = JSON.parse(fs.readFileSync('./parceria.json', 'utf8'));
    const configParceria = parceriaData[interaction.guild.id];

    if (!configParceria) {
        return interaction.editReply({ content: '❌ Erro ao ler configurações.' });
    }

    try {
        const parceiro = await interaction.guild.members.fetch(parceiroId);
        const categoria = interaction.guild.channels.cache.get(configParceria.categoria);
        const cargo = interaction.guild.roles.cache.get(configParceria.cargo);

        if (!categoria) {
            return interaction.editReply({ content: '❌ Categoria não encontrada.' });
        }

        if (!cargo) {
            return interaction.editReply({ content: '❌ Cargo não encontrado.' });
        }

        const canal = await interaction.guild.channels.create({
            name: `⭐᲼┇${nomeCanal}`,
            type: 0,
            parent: categoria.id,
            permissionOverwrites: [
                {
                    id: interaction.guild.id,
                    deny: [PermissionFlagsBits.SendMessages]
                },
                {
                    id: parceiro.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.ManageMessages,
                        PermissionFlagsBits.ManageChannels,
                        PermissionFlagsBits.MentionEveryone
                    ]
                },
                {
                    id: client.user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.ManageMessages,
                        PermissionFlagsBits.ManageChannels,
                        PermissionFlagsBits.MentionEveryone
                    ]
                }
            ]
        });

        await parceiro.roles.add(cargo);

        try {
            const dmEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Bem-vindo à Parceria!__')
                .setDescription(
                    `> **Olá, ${parceiro.user.username}!**\n\n` +
                    `> Seja muito bem-vindo como **Parceiro Oficial** da **${STORE_NAME}**!\n\n` +
                    `> **Seu Canal de Parceria**\n` +
                    `> ${canal}\n\n` +
                    `> **Seu Cargo**\n` +
                    `> ${cargo}\n\n` +
                    `Agradecemos imensamente por fazer parte da nossa equipe de parceiros. Juntos, faremos grandes coisas!\n\n` +
                    `-# Qualquer dúvida, entre em contato com a administração.`
                )
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Sistema de Parcerias`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await parceiro.send({ embeds: [dmEmbed] });
        } catch (dmError) {
            console.error('Erro ao enviar DM:', dmError);
        }

        const successEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${interaction.guild.name}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Parceiro Adicionado__')
            .setDescription(
                `> **Usuário**\n` +
                `> ${parceiro.user.tag} (${parceiro})\n\n` +
                `> **Canal Criado**\n` +
                `> ${canal}\n\n` +
                `> **Cargo Adicionado**\n` +
                `> ${cargo}\n\n` +
                `O parceiro foi configurado com sucesso e recebeu as boas-vindas via DM!`
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Executado por ${interaction.user.tag}`,
                iconURL: interaction.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [successEmbed] });

    } catch (error) {
        console.error('Erro completo ao adicionar parceiro:', error);
        await interaction.editReply({ content: `❌ Erro ao adicionar parceiro: ${error.message}` });
    }
}


if (interaction.isButton() && interaction.customId.startsWith('calc_')) {
    const parts = interaction.customId.split('_');
    const action = parts[1];
    const userId = parts[2];

    if (interaction.user.id !== userId) {
        return interaction.reply({ content: '❌ Esta calculadora não é sua.', flags: 64 });
    }

    const currentEmbed = interaction.message.embeds[0];
    let currentValue = currentEmbed.description.match(/\`([^`]+)\`/)[1];

    if (currentValue === 'Erro') currentValue = '0';

    let newValue = currentValue;

    if (['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(action)) {
        if (currentValue === '0') {
            newValue = action;
        } else {
            newValue = currentValue + action;
        }
    } else if (action === 'dot') {
        if (!currentValue.includes('.')) {
            newValue = currentValue + '.';
        }
    } else if (action === 'add') {
        newValue = currentValue + ' + ';
    } else if (action === 'sub') {
        newValue = currentValue + ' - ';
    } else if (action === 'mult') {
        newValue = currentValue + ' × ';
    } else if (action === 'div') {
        newValue = currentValue + ' ÷ ';
    } else if (action === 'percent') {
        newValue = currentValue + ' % ';
    } else if (action === 'c') {
        newValue = '0';
    } else if (action === 'del') {
        if (currentValue.length > 1) {
            newValue = currentValue.slice(0, -1);
        } else {
            newValue = '0';
        }
    } else if (action === 'equals') {
        try {
            let expression = currentValue
                .replace(/×/g, '*')
                .replace(/÷/g, '/')
                .replace(/%/g, '/100');
            
            const result = eval(expression);
            newValue = result.toString();
        } catch (error) {
            newValue = 'Erro';
        }
    } else if (action === 'close') {
        return interaction.message.delete().catch(() => {});
    }

    const updatedEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('__Calculadora__')
        .setDescription(
            `> **Resultado**\n` +
            `> \`${newValue}\`\n\n` +
            `Use os botões abaixo para fazer cálculos.`
        )
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Calculadora`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.update({ embeds: [updatedEmbed] });
}
if (interaction.isButton() && interaction.customId.startsWith('giveaway_setup_')) {
    const userId = interaction.customId.split('_')[2];
    if (interaction.user.id !== userId) return interaction.reply({ content: '❌ Este painel não é seu.', flags: 64 });

    const modal = new ModalBuilder()
        .setCustomId(`modal_giveaway_${userId}`)
        .setTitle('Configurar Sorteio');

    const premioInput = new TextInputBuilder()
        .setCustomId('giveaway_premio')
        .setLabel('Prêmio')
        .setPlaceholder('Ex: Discord Nitro, R$100, etc...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100);

    const descricaoInput = new TextInputBuilder()
        .setCustomId('giveaway_descricao')
        .setLabel('Descrição (opcional)')
        .setPlaceholder('Digite uma descrição...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(false)
        .setMaxLength(500);

    const tempoGanhadoresInput = new TextInputBuilder()
        .setCustomId('giveaway_tempo_ganhadores')
        .setLabel('Tempo (min) | Ganhadores | Cargo (ID)')
        .setPlaceholder('Ex: 60 | 1 ou 60 | 2 | 123456789')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const canalInput = new TextInputBuilder()
        .setCustomId('giveaway_canal')
        .setLabel('ID do Canal')
        .setPlaceholder('Cole o ID do canal aqui...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const row1 = new ActionRowBuilder().addComponents(premioInput);
    const row2 = new ActionRowBuilder().addComponents(descricaoInput);
    const row3 = new ActionRowBuilder().addComponents(tempoGanhadoresInput);
    const row4 = new ActionRowBuilder().addComponents(canalInput);
    
    modal.addComponents(row1, row2, row3, row4);

    try {
        await interaction.showModal(modal);
    } catch (error) {
        console.error('Erro ao mostrar modal:', error);
    }
}

if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_giveaway_')) {
    await interaction.deferReply({ flags: 64 });

    const premio = interaction.fields.getTextInputValue('giveaway_premio');
    let descricao = interaction.fields.getTextInputValue('giveaway_descricao');
    const tempoInfo = interaction.fields.getTextInputValue('giveaway_tempo_ganhadores').split('|').map(s => s.trim());
    const canalId = interaction.fields.getTextInputValue('giveaway_canal');

    const tempo = parseInt(tempoInfo[0]);
    const ganhadores = parseInt(tempoInfo[1]);
    const cargoId = tempoInfo[2] || null;

    if (descricao) {
        descricao = descricao.split('\n').map(line => line.trim() ? `> ${line}` : '').join('\n');
    }

    if (isNaN(tempo) || tempo <= 0) {
        return interaction.editReply({ content: '❌ Tempo inválido.' });
    }

    if (isNaN(ganhadores) || ganhadores <= 0) {
        return interaction.editReply({ content: '❌ Quantidade de ganhadores inválida.' });
    }

    let cargo = null;
    if (cargoId) {
        cargo = interaction.guild.roles.cache.get(cargoId);
        if (!cargo) {
            return interaction.editReply({ content: '❌ Cargo não encontrado.' });
        }
    }

    const canal = interaction.guild.channels.cache.get(canalId);

    if (!canal || !canal.isTextBased()) {
        return interaction.editReply({ content: '❌ Canal não encontrado ou inválido.' });
    }

    const tempoFim = Date.now() + (tempo * 60 * 1000);

    let embedDescription = `> **Prêmio**\n> ${premio}\n\n`;
    
    if (descricao) {
        embedDescription += `${descricao}\n\n`;
    }

    if (cargo) {
        embedDescription += `> **Cargo Requerido**\n> ${cargo}\n\n`;
    }
    
    embedDescription += `> **Ganhadores**\n` +
        `> ${ganhadores} ${ganhadores === 1 ? 'pessoa' : 'pessoas'}\n\n` +
        `> **Participantes**\n` +
        `> 0 pessoas\n\n` +
        `> **Termina em**\n` +
        `> <t:${Math.floor(tempoFim / 1000)}:R>\n\n` +
        `> **Criado por**\n` +
        `> ${interaction.user}\n\n` +
        `Clique no botão abaixo para participar!`;

    const giveawayEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('🎁 __SORTEIO__')
        .setDescription(embedDescription)
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Sistema de Sorteios`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('giveaway_participar')
                .setLabel('Participar')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎉')
        );

    const giveawayMsg = await canal.send({ 
        content: '@everyone',
        embeds: [giveawayEmbed], 
        components: [button] 
    });

    let giveawayData = {};
    if (fs.existsSync('./giveaways.json')) {
        giveawayData = JSON.parse(fs.readFileSync('./giveaways.json', 'utf8'));
    }

    giveawayData[giveawayMsg.id] = {
        premio: premio,
        descricao: descricao || '',
        ganhadores: ganhadores,
        cargoRequerido: cargoId || null,
        tempoFim: tempoFim,
        canalId: canalId,
        messageId: giveawayMsg.id,
        criadorId: interaction.user.id,
        participantes: []
    };

    fs.writeFileSync('./giveaways.json', JSON.stringify(giveawayData, null, 2));

    setTimeout(async () => {
        await finalizarSorteio(giveawayMsg.id, interaction.guild, client);
    }, tempo * 60 * 1000);

    const successEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('__Sorteio Criado__')
        .setDescription(
            `> **Prêmio**\n` +
            `> ${premio}\n\n` +
            `> **Canal**\n` +
            `> ${canal}\n\n` +
            (cargo ? `> **Cargo Requerido**\n> ${cargo}\n\n` : '') +
            `O sorteio foi criado com sucesso!`
        )
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Executado por ${interaction.user.tag}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.editReply({ embeds: [successEmbed] });
}

if (interaction.isButton() && interaction.customId === 'giveaway_participar') {
    if (!fs.existsSync('./giveaways.json')) {
        return interaction.reply({ content: '❌ Erro ao processar sorteio.', flags: 64 });
    }

    const giveawayData = JSON.parse(fs.readFileSync('./giveaways.json', 'utf8'));
    const sorteio = giveawayData[interaction.message.id];

    if (!sorteio) {
        return interaction.reply({ content: '❌ Sorteio não encontrado.', flags: 64 });
    }

    if (sorteio.cargoRequerido) {
        const member = await interaction.guild.members.fetch(interaction.user.id);
        if (!member.roles.cache.has(sorteio.cargoRequerido)) {
            return interaction.reply({ 
                content: `❌ Você precisa ter o cargo <@&${sorteio.cargoRequerido}> para participar deste sorteio!`, 
                flags: 64 
            });
        }
    }

    if (sorteio.participantes.includes(interaction.user.id)) {
        return interaction.reply({ content: '❌ Você já está participando deste sorteio!', flags: 64 });
    }

    sorteio.participantes.push(interaction.user.id);
    fs.writeFileSync('./giveaways.json', JSON.stringify(giveawayData, null, 2));

    let embedDescription = `> **Prêmio**\n> ${sorteio.premio}\n\n`;
    
    if (sorteio.descricao) {
        embedDescription += `${sorteio.descricao}\n\n`;
    }

    if (sorteio.cargoRequerido) {
        embedDescription += `> **Cargo Requerido**\n> <@&${sorteio.cargoRequerido}>\n\n`;
    }
    
    embedDescription += `> **Ganhadores**\n` +
        `> ${sorteio.ganhadores} ${sorteio.ganhadores === 1 ? 'pessoa' : 'pessoas'}\n\n` +
        `> **Participantes**\n` +
        `> ${sorteio.participantes.length} ${sorteio.participantes.length === 1 ? 'pessoa' : 'pessoas'}\n\n` +
        `> **Termina em**\n` +
        `> <t:${Math.floor(sorteio.tempoFim / 1000)}:R>\n\n` +
        `> **Criado por**\n` +
        `> <@${sorteio.criadorId}>\n\n` +
        `Clique no botão abaixo para participar!`;

    const updatedEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${interaction.guild.name}`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTitle('🎁 __SORTEIO__')
        .setDescription(embedDescription)
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Sistema de Sorteios`,
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await interaction.message.edit({ embeds: [updatedEmbed] });

    await interaction.reply({ 
        content: `✅ Você entrou no sorteio! Boa sorte! 🍀`, 
        flags: 64 
    });
}

async function finalizarSorteio(messageId, guild, client) {
    if (!fs.existsSync('./giveaways.json')) return;

    const giveawayData = JSON.parse(fs.readFileSync('./giveaways.json', 'utf8'));
    const sorteio = giveawayData[messageId];

    if (!sorteio) return;

    const canal = guild.channels.cache.get(sorteio.canalId);
    if (!canal) return;

    const mensagem = await canal.messages.fetch(messageId).catch(() => null);
    if (!mensagem) return;

    if (sorteio.participantes.length === 0) {
        const emptyEmbed = new EmbedBuilder()
            .setColor('#5d5d5d')
            .setAuthor({ 
                name: `${guild.name}`,
                iconURL: guild.iconURL({ dynamic: true })
            })
            .setTitle('🎁 __SORTEIO ENCERRADO__')
            .setDescription(
                `> **Prêmio**\n` +
                `> ${sorteio.premio}\n\n` +
                `> **Ganhadores**\n` +
                `> Nenhum participante!`
            )
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Sistema de Sorteios`,
                iconURL: guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await mensagem.edit({ embeds: [emptyEmbed], components: [] });
        delete giveawayData[messageId];
        fs.writeFileSync('./giveaways.json', JSON.stringify(giveawayData, null, 2));
        return;
    }

    const ganhadores = [];
    const participantesCopia = [...sorteio.participantes];

    for (let i = 0; i < Math.min(sorteio.ganhadores, participantesCopia.length); i++) {
        const indexAleatorio = Math.floor(Math.random() * participantesCopia.length);
        ganhadores.push(participantesCopia[indexAleatorio]);
        participantesCopia.splice(indexAleatorio, 1);
    }

    const ganhadoresTexto = ganhadores.map(id => `<@${id}>`).join(', ');

    const winEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ 
            name: `${guild.name}`,
            iconURL: guild.iconURL({ dynamic: true })
        })
        .setTitle('🎉 __SORTEIO ENCERRADO__')
        .setDescription(
            `> **Prêmio**\n` +
            `> ${sorteio.premio}\n\n` +
            `> **Ganhadores**\n` +
            `> ${ganhadoresTexto}\n\n` +
            `Parabéns aos vencedores! 🎊`
        )
        .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
        .setFooter({ 
            text: `${STORE_NAME} • Sistema de Sorteios`,
            iconURL: guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    await mensagem.edit({ embeds: [winEmbed], components: [] });
    await canal.send({ content: `🎉 Parabéns ${ganhadoresTexto}! Você ganhou: **${sorteio.premio}**!` });

    delete giveawayData[messageId];
    fs.writeFileSync('./giveaways.json', JSON.stringify(giveawayData, null, 2));
}


});

client.login(process.env.TOKEN);

