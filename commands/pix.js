const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const fs = require('fs');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'pix',
    description: 'Gerar informações de pagamento PIX',
    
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

        if (!fs.existsSync('./pix.json')) {
            return message.reply('❌ Nenhuma chave PIX configurada. Use `.pixmanager` primeiro.');
        }

        const pixData = JSON.parse(fs.readFileSync('./pix.json', 'utf8'));
        const chavePix = pixData[message.guild.id];

        if (!chavePix) {
            return message.reply('❌ Nenhuma chave PIX configurada para este servidor. Use `.pixmanager` primeiro.');
        }

        if (args.length === 0) {
            return message.reply('Uso correto: `.pix <valor>`\nExemplo: `.pix 50.00`');
        }

        const valor = args[0].replace(',', '.');
        
        if (isNaN(valor) || parseFloat(valor) <= 0) {
            return message.reply('❌ Valor inválido. Use apenas números.\nExemplo: `.pix 50.00`');
        }

        const valorFormatado = parseFloat(valor).toFixed(2).replace('.', ',');

        const tipoLabel = {
            'email': 'E-mail',
            'telefone': 'Telefone',
            'cpf': 'CPF/CNPJ',
            'aleatoria': 'Chave Aleatória'
        };

        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Pagamento PIX__')
            .setDescription(
                `> **Valor a Pagar**\n` +
                `> R$ ${valorFormatado}\n\n` +
                `> **Tipo de Chave**\n` +
                `> ${tipoLabel[chavePix.tipo]}\n\n` +
                `> **Chave PIX**\n` +
                `> \`${chavePix.chave}\`\n\n` +
                `-# Após realizar o pagamento, envie o comprovante para confirmação.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Pagamentos`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        await message.channel.send({ embeds: [embed] });
        message.delete().catch(() => {});
    }
};

