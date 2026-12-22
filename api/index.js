const mod = require('../dist/server/handler.js');

module.exports = mod.default || mod.handler || mod;
