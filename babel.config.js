module.exports = function (api) {
  api.cache(true);
  return {
    presets: [require.resolve("babel-preset-expo")],
    plugins: [
      [
        require.resolve("babel-plugin-module-resolver"),
        {
          root: ["./src"],
          alias: {
            "@api": "./src/api",
            "@components": "./src/components",
            "@screens": "./src/screens",
            "@navigation": "./src/navigation",
            "@types": "./src/types",
            "@hooks": "./src/hooks",
            "@theme": "./src/theme",
            "@config": "./src/config",
            "@constants": "./src/constants",
            "@services": "./src/services",
            "@utils": "./src/utils"
          }
        }
      ]
    ]
  };
};
