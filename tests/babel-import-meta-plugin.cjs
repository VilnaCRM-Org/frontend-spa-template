const { template } = require('@babel/core');

const importMetaUrl = template.expression(
  "({ url: require('node:url').pathToFileURL(__filename).href })"
);

module.exports = () => ({
  visitor: {
    MetaProperty(path) {
      if (path.node.meta.name === 'import') {
        path.replaceWith(importMetaUrl());
      }
    },
  },
});
