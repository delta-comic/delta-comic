export default {
  meta: { name: 'delta' },
  rules: {
    'no-double-assertion': {
      meta: {
        type: 'problem',
        messages: { unsafe: 'Validate the value or constrain its type before converting it.' },
      },
      create(context) {
        const assertion = ':matches(TSAsExpression, TSTypeAssertion)'
        return {
          [`${assertion} > ${assertion}.expression`](node) {
            if (['TSAnyKeyword', 'TSUnknownKeyword'].includes(node.typeAnnotation.type)) {
              context.report({ node, messageId: 'unsafe' })
            }
          },
        }
      },
    },
  },
}