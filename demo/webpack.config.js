const path = require("path");
const webpack = require("webpack");
const CopyPlugin = require("copy-webpack-plugin");

module.exports = {
  context: path.resolve(__dirname),

  entry: "./index.js",

  output: {
    path: path.resolve(__dirname, "./"),
    filename: "./bundle.js",
    // Cesium needs this for loading workers
    sourcePrefix: "",
  },

  amd: {
    // Cesium uses AMD-style require for some modules
    toUrlUndefined: true,
  },

  module: {
    rules: [
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },
      {
        test: /\.js$/,
        use: "babel-loader",
        exclude: /node_modules/,
      },
    ],
  },

  plugins: [
    new webpack.NoEmitOnErrorsPlugin(),
    // Cesium requires CESIUM_BASE_URL to find its static assets
    new webpack.DefinePlugin({
      CESIUM_BASE_URL: JSON.stringify("/cesium/"),
    }),
    new CopyPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, "../node_modules/cesium/Build/Cesium/Workers"),
          to: "cesium/Workers",
        },
        {
          from: path.resolve(__dirname, "../node_modules/cesium/Build/Cesium/ThirdParty"),
          to: "cesium/ThirdParty",
        },
        {
          from: path.resolve(__dirname, "../node_modules/cesium/Build/Cesium/Assets"),
          to: "cesium/Assets",
        },
        {
          from: path.resolve(__dirname, "../node_modules/cesium/Build/Cesium/Widgets"),
          to: "cesium/Widgets",
        },
      ],
    }),
  ],

  resolve: {
    fallback: {
      fs: false,
      Buffer: false,
      http: false,
      https: false,
      zlib: false,
      url: false,
    },
  },

  devServer: {
    host: "127.0.0.1",
    port: 8091,
    historyApiFallback: false,
    hot: true,
    static: path.join(__dirname),
  },
};
