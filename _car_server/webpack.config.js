const path = require('path');
const nodeExternals = require('webpack-node-externals');

module.exports = {
    mode: 'development',
    target: 'node',
    externals: [
        nodeExternals({
            modulesFromFile: {
                exclude: ['dependencies'],
                include: ['devDependencies'],
            },
        }),
    ],
    entry: {
        'home': path.resolve(__dirname, './index.ts')
    },
    output: {
        // [name]にはentry直下のキーが入る。
        filename: '[name]/index.js',
        path: path.resolve(__dirname, 'build'),
    },
    module: {
        rules: [
        {
            test: /\.ts$/,
            use: [
            {
                loader: 'ts-loader',
                options: {
                    //presets: ['es2016', 'react']
                }
            },
            ],
        },
        ],
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js'],
        modules: ["node_modules"]
    },
};