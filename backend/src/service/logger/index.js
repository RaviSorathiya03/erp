const winston = require('winston');
const config = require('./config');
const { loggerOptions } = require('../../config/var');

const { format, transports } = winston;
const { combine, timestamp, printf, colorize, uncolorize } = format;

// Add custom levels and colors
winston.addColors(config.customLevels.colors);

// Time Stamp formate for logs
const TS = timestamp({ format: 'YYYY-MM-DD HH:mm:ss' });

// Log formate for console (different for dev and prod)
const consoleFormat = {
  dev: printf((info) => `[${info.timestamp}] ${info.level} : ${info.message} ${info.stack ? `\n ${info.stack}` : ''}`),
  prod: printf((info) => `[${info.timestamp}]  {"level": "${info.level}", "service":"${info.service}", "message":"${info.stack ? info.stack : info.message.trim()}"}`),
};

// Build concrete format objects and guarantee fallback
const consoleFormatForEnv = (() => {
  const env = loggerOptions && loggerOptions.env ? loggerOptions.env : 'prod';
  // choose the printf formatter; if missing, fallback to prod
  const printfFormatter = consoleFormat[env] || consoleFormat.prod;
  // colorize only in dev, otherwise uncolorize so file logs remain plain
  if (env === 'dev') {
    return combine(TS, colorize(), printfFormatter);
  }
  return combine(TS, uncolorize(), printfFormatter);
})();

// Log options for console
const consoleLogOptions = {
  level: loggerOptions.consoleLogLevel,
  handleExceptions: true,
  format: consoleFormatForEnv,
};

// Log options for file
const fileLogOptions = {
  level: loggerOptions.fileLogLevel,
  filename: 'logs/combine.log',
  maxSize: '1m',
  format: combine(TS, consoleFormat.prod),
};

const logger = winston.createLogger({
  levels: config.customLevels.levels,
  defaultMeta: { service: loggerOptions.appName },
  transports: [
    new transports.Console(consoleLogOptions),
    new transports.File(fileLogOptions),
  ],
});

module.exports = logger;
