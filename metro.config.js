const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Windows Metro watchers often time out when native trees / .git are scanned.
// Scope to THIS app root only — a bare `/dist/` pattern also matches
// node_modules/*/dist (memoize-one, axios, react-hook-form) and breaks bundling.
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Turn an absolute path into a regex fragment that accepts / or \ separators. */
function pathToRegex(value) {
  return escapeRegExp(path.resolve(value)).replace(/\\\\/g, "[/\\\\]");
}

const appRoot = pathToRegex(__dirname);
const blockPatterns = [
  `${appRoot}[/\\\\]android[/\\\\].*`,
  `${appRoot}[/\\\\]ios[/\\\\].*`,
  `${appRoot}[/\\\\]\\.git[/\\\\].*`,
  `${appRoot}[/\\\\]dist[/\\\\].*`,
  `${appRoot}[/\\\\]\\.expo[/\\\\].*`
];

config.resolver.blockList = new RegExp(`(${blockPatterns.join("|")})`);

config.watchFolders = [path.resolve(__dirname)];

module.exports = config;
