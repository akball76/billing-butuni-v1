const settings = require('../config/settingsManager');
module.exports = require('./fupService').createFup({
  db: require('../config/database'),
  mikrotik: require('./mikrotikService'),
  now: settings.getCurrentDateInTimezone,
  setting: settings.getSetting,
  resolveRouter: require('./customerService').getEffectiveRouterId,
  logger: require('../config/logger').logger
});
