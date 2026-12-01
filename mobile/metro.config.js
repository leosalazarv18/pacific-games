// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);

// The app bundles one file from the API, server/src/rules.ts (plain constants), so both sides
// enforce the same stake, selection and bonus limits. Watch only that folder.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../server/src')];

module.exports = config;
