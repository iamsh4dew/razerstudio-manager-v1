const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.json');
const { STORE_NAME } = require('../utils/store');

module.exports = {
    name: 'calc',
    description: 'Calculadora funcional',
    
    async execute(message, args) {
        const embed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ 
                name: `${message.guild.name}`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTitle('__Calculadora__')
            .setDescription(
                `> **Resultado**\n` +
                `> \`0\`\n\n` +
                `Use os botões abaixo para fazer cálculos.`
            )
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .setFooter({ 
                text: `${STORE_NAME} • Calculadora`,
                iconURL: message.guild.iconURL({ dynamic: true })
            })
            .setTimestamp();

        const row1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`calc_c_${message.author.id}`)
                    .setLabel('C')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId(`calc_del_${message.author.id}`)
                    .setLabel('⌫')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId(`calc_div_${message.author.id}`)
                    .setLabel('÷')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId(`calc_mult_${message.author.id}`)
                    .setLabel('×')
                    .setStyle(ButtonStyle.Primary)
            );

        const row2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`calc_7_${message.author.id}`)
                    .setLabel('7')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_8_${message.author.id}`)
                    .setLabel('8')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_9_${message.author.id}`)
                    .setLabel('9')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_sub_${message.author.id}`)
                    .setLabel('-')
                    .setStyle(ButtonStyle.Primary)
            );

        const row3 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`calc_4_${message.author.id}`)
                    .setLabel('4')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_5_${message.author.id}`)
                    .setLabel('5')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_6_${message.author.id}`)
                    .setLabel('6')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_add_${message.author.id}`)
                    .setLabel('+')
                    .setStyle(ButtonStyle.Primary)
            );

        const row4 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`calc_1_${message.author.id}`)
                    .setLabel('1')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_2_${message.author.id}`)
                    .setLabel('2')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_3_${message.author.id}`)
                    .setLabel('3')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_equals_${message.author.id}`)
                    .setLabel('=')
                    .setStyle(ButtonStyle.Success)
            );

        const row5 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`calc_0_${message.author.id}`)
                    .setLabel('0')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_dot_${message.author.id}`)
                    .setLabel('.')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`calc_percent_${message.author.id}`)
                    .setLabel('%')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId(`calc_close_${message.author.id}`)
                    .setLabel('❌')
                    .setStyle(ButtonStyle.Danger)
            );

        await message.channel.send({ 
            embeds: [embed], 
            components: [row1, row2, row3, row4, row5] 
        });
        
        message.delete().catch(() => {});
    }
};

