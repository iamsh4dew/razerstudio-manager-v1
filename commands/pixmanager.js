const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../config.json');
const fs = require('fs');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'pixmanager',
    description: 'Gerenciar chave PIX da loja',
    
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

        let pixData = {};
        if (fs.existsSync('./pix.json')) {
            pixData = JSON.parse(fs.readFileSync('./pix.json', 'utf8'));
        }

        const chaveSalva = pixData[message.guild.id];

        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Gerenciador de PIX__')
            .setDescription(
                `> **Configure a chave PIX da sua loja**\n` +
                `> Selecione o tipo de chave no menu abaixo.\n\n` +
                (chaveSalva ? `**Chave Atual:**\n> Tipo: ${chaveSalva.tipo}\n> Chave: \`${chaveSalva.chave}\`` : `Nenhuma chave configurada ainda.`)
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • PIX Manager`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(`pix_tipo_${message.author.id}`)
            .setPlaceholder('Selecione o tipo de chave PIX')
            .addOptions(
                new StringSelectMenuOptionBuilder()
                    .setLabel('E-mail')
                    .setDescription('Chave PIX cadastrada com e-mail')
                    .setValue('email')
                    .setEmoji('📧'),
                new StringSelectMenuOptionBuilder()
                    .setLabel('Telefone')
                    .setDescription('Chave PIX cadastrada com telefone')
                    .setValue('telefone')
                    .setEmoji('📱'),
                new StringSelectMenuOptionBuilder()
                    .setLabel('CPF/CNPJ')
                    .setDescription('Chave PIX cadastrada com CPF ou CNPJ')
                    .setValue('cpf')
                    .setEmoji('🆔'),
                new StringSelectMenuOptionBuilder()
                    .setLabel('Chave Aleatória')
                    .setDescription('Chave PIX aleatória gerada pelo banco')
                    .setValue('aleatoria')
                    .setEmoji('🔑')
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await message.channel.send({ embeds: [embed], components: [row] });
        message.delete().catch(() => {});
    }
};

