const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'cargoc',
    description: 'Criar um cargo no servidor',
    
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

        if (args.length < 2) {
            return message.reply('Uso correto: `.cargoc <nome> <cor>`\nExemplo: `.cargoc Moderador #FF5733`');
        }

        const cor = args.pop();
        const nomeCargo = args.join(' ');

        if (!/^#[0-9A-F]{6}$/i.test(cor)) {
            return message.reply('❌ Cor inválida. Use formato HEX: `#FF5733`');
        }

        try {
            const novoCargo = await message.guild.roles.create({
                name: nomeCargo,
                color: cor,
                reason: `Criado por ${message.author.tag}`
            });

            const successEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ 
                    name: `${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTitle('__Cargo Criado__')
                .setDescription(
                    `> **Nome do Cargo**\n` +
                    `> ${novoCargo}\n\n` +
                    `> **Cor**\n` +
                    `> ${cor}\n\n` +
                    `> **ID**\n` +
                    `> \`${novoCargo.id}\`\n\n` +
                    `O cargo foi criado com sucesso.`
                )
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ 
                    text: `${STORE_NAME} • Executado por ${message.author.tag}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            message.reply({ embeds: [successEmbed] });

        } catch (error) {
            console.error(error);
            message.reply('❌ Erro ao criar cargo. Verifique minhas permissões.');
        }
    }
};

