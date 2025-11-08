module.exports = {
    name: 'ready',
    once: true,
    execute(client) {
        console.log(`🤖 Bot ${client.user.tag} está online!`);
        console.log(`📊 Servindo ${client.guilds.cache.size} servidores`);
    }
};

